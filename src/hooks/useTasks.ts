import { useCallback, useEffect, useState } from 'react';
import type { Task, TaskDraft } from '../types';
import {
  clearCompleted as dbClearCompleted,
  deleteTask as dbDeleteTask,
  insertTask,
  listTasks,
  setTaskCompleted as dbSetCompleted,
  updateTask as dbUpdateTask,
} from '../db';
import { cancelTaskNotification, reconcile } from '../services/notifications';

function draftToRow(d: TaskDraft) {
  return {
    title: d.title.trim(),
    notes: d.notes?.trim() || null,
    completed: false,
    completedAt: null,
    priority: d.priority,
    tags: d.tags,
    remindEnabled: d.remindEnabled,
    remindTime: d.remindEnabled ? d.remindTime : null,
    remindDate: d.remindEnabled ? d.remindDate : null,
    repeatRule: d.remindEnabled ? d.repeatRule : 'none',
    sound: d.sound,
    nextFireAt: null,
  };
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const fresh = await listTasks();
    setTasks(fresh);
    setLoaded(true);
    await reconcile(fresh);
    // reconcile may reopen completed repeating tasks — reflect that in state.
    const after = await listTasks();
    setTasks(after);
    return after;
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addTask = useCallback(
    async (draft: TaskDraft) => {
      await insertTask(draftToRow(draft));
      await reload();
    },
    [reload]
  );

  const updateTask = useCallback(
    async (id: string, draft: TaskDraft) => {
      const existing = tasks.find((t) => t.id === id);
      if (!existing) return;
      await dbUpdateTask(id, {
        title: draft.title.trim(),
        notes: draft.notes?.trim() || null,
        priority: draft.priority,
        tags: draft.tags,
        remindEnabled: draft.remindEnabled,
        remindTime: draft.remindEnabled ? draft.remindTime : null,
        remindDate: draft.remindEnabled ? draft.remindDate : null,
        repeatRule: draft.remindEnabled ? draft.repeatRule : 'none',
        sound: draft.sound,
        nextFireAt: null, // force reschedule
      });
      await reload();
    },
    [reload, tasks]
  );

  const toggleComplete = useCallback(
    async (id: string) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      await dbSetCompleted(id, !t.completed);
      await reload();
    },
    [reload, tasks]
  );

  const removeTask = useCallback(
    async (id: string) => {
      await cancelTaskNotification(id);
      await dbDeleteTask(id);
      await reload();
    },
    [reload]
  );

  const clearCompleted = useCallback(async () => {
    const done = tasks.filter((t) => t.completed);
    await dbClearCompleted();
    await Promise.all(done.map((t) => cancelTaskNotification(t.id)));
    await reload();
  }, [reload, tasks]);

  return { tasks, loaded, reload, addTask, updateTask, toggleComplete, removeTask, clearCompleted };
}

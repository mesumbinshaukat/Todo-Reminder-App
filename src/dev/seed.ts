import type { TaskDraft } from '../types';
import { insertTask, listTasks } from '../db';
import { dateKey } from '../services/notifications';

function at(dayOffset: number, hhmm: string) {
  const d = new Date(Date.now() + dayOffset * 86400000);
  return { date: dateKey(d), time: hhmm };
}

const SAMPLES: TaskDraft[] = [
  {
    title: 'Team standup',
    notes: 'Share progress and blockers.',
    priority: 'high',
    tags: ['work'],
    remindEnabled: true,
    ...(() => { const t = at(0, '09:30'); return { remindTime: t.time, remindDate: t.date }; })(),
    repeatRule: 'weekdays',
    sound: 'chime',
  },
  {
    title: 'Water the plants',
    priority: 'low',
    tags: ['home'],
    remindEnabled: true,
    ...(() => { const t = at(0, '18:00'); return { remindTime: t.time, remindDate: t.date }; })(),
    repeatRule: 'daily',
    sound: 'default',
  },
  {
    title: 'Plan weekend trip',
    notes: 'Compare stays near the lake.',
    priority: 'medium',
    tags: ['personal', 'ideas'],
    remindEnabled: true,
    ...(() => { const t = at(1, '20:00'); return { remindTime: t.time, remindDate: t.date }; })(),
    repeatRule: 'none',
    sound: 'marimba',
  },
  {
    title: 'Buy groceries',
    priority: 'none',
    tags: ['home'],
    remindEnabled: false,
    remindTime: null,
    remindDate: null,
    repeatRule: 'none',
    sound: 'default',
  },
];

/** Seeds demo tasks for store screenshots (?demo=1 on web). No-op if tasks exist. */
export async function seedDemoTasks() {
  if ((await listTasks()).length > 0) return;
  for (const draft of SAMPLES) await insertTask(draftToRow(draft));
}

function draftToRow(d: TaskDraft) {
  return {
    title: d.title,
    notes: d.notes ?? null,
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

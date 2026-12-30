import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import type { Task } from '../types';
import { customSoundUri, isPresetSound } from './sounds';
import { getTask, setTaskCompleted, updateTask } from '../db';

// ---------- date helpers (all local wall-clock) ----------

function parseHM(hhmm: string): { h: number; m: number } {
  const [h, m] = hhmm.split(':').map(Number);
  return { h: h || 0, m: m || 0 };
}

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const mo = `${d.getMonth() + 1}`.padStart(2, '0');
  const da = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

function combine(dateStr: string, hhmm: string): Date {
  const { h, m } = parseHM(hhmm);
  const [y, mo, da] = dateStr.split('-').map(Number);
  return new Date(y, mo - 1, da, h, m, 0, 0);
}

function addDays(dateStr: string, n: number): string {
  const d = combine(dateStr, '00:00');
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

function weekdayOf(dateStr: string): number {
  return combine(dateStr, '00:00').getDay(); // 0=Sun
}

function ruleMatches(rule: Task['repeatRule'], dayStr: string, anchorStr: string): boolean {
  switch (rule) {
    case 'daily':
      return true;
    case 'weekdays': {
      const wd = weekdayOf(dayStr);
      return wd !== 0 && wd !== 6;
    }
    case 'weekly':
      return weekdayOf(dayStr) === weekdayOf(anchorStr);
    default:
      return false;
  }
}

/** Next fire time strictly after `from`, or null if none / already past (one-shot). */
export function nextFire(task: Task, from: Date = new Date()): Date | null {
  if (!task.remindEnabled || !task.remindTime || !task.remindDate) return null;
  if (task.repeatRule === 'none') {
    const dt = combine(task.remindDate, task.remindTime);
    return dt.getTime() > from.getTime() ? dt : null;
  }
  const anchor = task.remindDate;
  let day = dateKey(from);
  for (let i = 0; i < 400; i++) {
    const candidate = combine(day, task.remindTime);
    if (candidate.getTime() > from.getTime() && ruleMatches(task.repeatRule, day, anchor)) {
      return candidate;
    }
    day = addDays(day, 1);
  }
  return null;
}

/** Most recent scheduled fire at-or-before `now` for repeating tasks (null otherwise). */
export function prevFire(task: Task, now: Date = new Date()): Date | null {
  if (!task.remindEnabled || !task.remindTime || !task.remindDate || task.repeatRule === 'none') {
    return null;
  }
  let day = dateKey(now);
  for (let i = 0; i < 400; i++) {
    const candidate = combine(day, task.remindTime);
    if (candidate.getTime() <= now.getTime() && ruleMatches(task.repeatRule, day, task.remindDate)) {
      return candidate;
    }
    day = addDays(day, -1);
  }
  return null;
}

// ---------- channels ----------

const DEFAULT_CHANNEL = 'remindo-default';

function channelForSound(sound: string): string {
  if (sound === 'default' || sound.startsWith('custom:')) return DEFAULT_CHANNEL;
  return `remindo-${sound}`;
}

let channelsReady = false;

export async function ensureChannels() {
  if (channelsReady || Platform.OS === 'web') return;
  channelsReady = true;
  const importance = Notifications.AndroidImportance.HIGH;
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL, {
    name: 'Reminders',
    importance,
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
  for (const id of ['chime', 'bell', 'pop', 'marimba']) {
    await Notifications.setNotificationChannelAsync(`remindo-${id}`, {
      name: `Reminder · ${id[0].toUpperCase() + id.slice(1)}`,
      importance,
      sound: `${id}.wav`,
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  }
}

export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function getPermissionStatus(): Promise<string> {
  if (Platform.OS === 'web') return 'unknown';
  try {
    return (await Notifications.getPermissionsAsync()).status;
  } catch {
    return 'unknown';
  }
}

// ---------- scheduling ----------

function notificationId(taskId: string) {
  return `task-${taskId}`;
}

export async function cancelTaskNotification(taskId: string) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(notificationId(taskId)).catch(() => {});
}

async function scheduleTaskNotification(task: Task, fire: Date) {
  if (Platform.OS === 'web') return;
  const id = notificationId(task.id);
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  const preset = isPresetSound(task.sound) && task.sound !== 'default' ? task.sound : null;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: task.title,
      body: task.notes?.trim() ? task.notes.trim().slice(0, 140) : 'Reminder',
      sound: preset ? `${preset}.wav` : true,
      data: { taskId: task.id },
      categoryIdentifier: 'remindo-task',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fire,
      channelId: channelForSound(task.sound),
    },
  });
}

/**
 * Recomputes every task's next fire time, reopens repeating tasks whose latest
 * occurrence passed while completed, and reschedules system notifications.
 * Call on app start, on app foreground, and after any task mutation.
 */
export async function reconcile(tasks: Task[]) {
  await ensureChannels();
  const now = new Date();

  for (const task of tasks) {
    // Reopen repeating tasks when a new occurrence has fired since completion.
    if (task.completed && task.completedAt && task.repeatRule !== 'none') {
      const last = prevFire(task, now);
      if (last && task.completedAt < last.getTime()) {
        await setTaskCompleted(task.id, false);
        task.completed = false;
        task.completedAt = null;
      }
    }

    const fire = nextFire(task);
    const fireMs = fire ? fire.getTime() : null;
    if (task.nextFireAt !== fireMs) {
      await updateTask(task.id, { nextFireAt: fireMs });
      task.nextFireAt = fireMs;
    }
    if (fire) {
      await scheduleTaskNotification(task, fire);
    } else if (Platform.OS !== 'web') {
      await cancelTaskNotification(task.id);
    }
  }
}

// ---------- foreground custom-sound playback ----------

let activePlayer: AudioPlayer | null = null;

/** Plays a task's custom-picked sound file (foreground only — see sounds.ts note). */
export async function playCustomSoundForTask(taskId: string) {
  if (Platform.OS === 'web') return;
  const task = await getTask(taskId);
  const uri = task ? customSoundUri(task.sound) : null;
  if (!uri) return;
  try {
    activePlayer?.remove();
    const player = createAudioPlayer({ uri });
    activePlayer = player;
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        sub.remove();
        player.remove();
        if (activePlayer === player) activePlayer = null;
      }
    });
    player.play();
  } catch {
    // Custom file unreadable — system notification already used default sound.
  }
}

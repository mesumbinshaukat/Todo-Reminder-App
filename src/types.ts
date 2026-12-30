export type Priority = 'none' | 'low' | 'medium' | 'high';
export type RepeatRule = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  completed: boolean;
  completedAt: number | null;
  priority: Priority;
  tags: string[];
  remindEnabled: boolean;
  /** Local wall-clock time 'HH:MM' for the reminder. */
  remindTime: string | null;
  /** 'YYYY-MM-DD' anchor — the day for one-shot reminders, the weekday anchor for weekly repeats. */
  remindDate: string | null;
  repeatRule: RepeatRule;
  /** 'default' | preset id ('chime'|'bell'|'pop'|'marimba') | 'custom:<file-uri>' */
  sound: string;
  /** Cached next fire epoch ms, maintained by reconcile(). */
  nextFireAt: number | null;
  createdAt: number;
}

export interface TaskDraft {
  title: string;
  notes?: string;
  priority: Priority;
  tags: string[];
  remindEnabled: boolean;
  remindTime: string | null;
  remindDate: string | null;
  repeatRule: RepeatRule;
  sound: string;
}

export interface Settings {
  lockEnabled: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  biometricEnabled: boolean;
}

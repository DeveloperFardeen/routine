// Core data models for the time tracker.

export interface Activity {
  id: string;
  name: string;
  color: string;
  icon: string; // an Ionicons glyph name
  dailyGoalMinutes: number; // 0 = no goal
  // Optional time-of-day threshold: minutes from midnight by which this
  // activity should be "done" for the day. null = no threshold.
  deadlineMinutes: number | null;
  order: number; // priority order (lower = higher priority)
  archived: boolean;
  createdAt: number;
}

export interface TimeEntry {
  id: string;
  activityId: string;
  start: number; // epoch ms
  end: number; // epoch ms
  note: string;
}

/** A timer that is currently running (persisted so it survives app restarts). */
export interface RunningTimer {
  activityId: string;
  start: number; // epoch ms
  note: string;
}

/** A completed sleep session (sign-off → sign-in). */
export interface SleepSession {
  id: string;
  start: number; // signed off (bedtime), epoch ms
  end: number; // signed in (wake), epoch ms
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Settings {
  themeMode: ThemeMode;
  accent: string; // hex
  weekStartsMonday: boolean;
  keepAwake: boolean;
}

export interface AppData {
  activities: Activity[];
  entries: TimeEntry[];
  running: RunningTimer | null;
  sleeps: SleepSession[];
  asleepSince: number | null; // epoch ms when signed off, or null if awake
  settings: Settings;
}

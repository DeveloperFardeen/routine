import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, AppData, Settings } from '../types';
import { uid } from '../utils/time';

const KEY = 'timetracker:v1';

export const DEFAULT_SETTINGS: Settings = {
  themeMode: 'system',
  accent: '#6366f1',
  weekStartsMonday: true,
  keepAwake: true,
};

function seedActivities(): Activity[] {
  const now = Date.now();
  const base = [
    { name: 'Work', color: '#3b82f6', icon: 'briefcase', goal: 480, deadline: null },
    { name: 'Exercise', color: '#f97316', icon: 'barbell', goal: 45, deadline: 7 * 60 },
    { name: 'Study', color: '#10b981', icon: 'book', goal: 120, deadline: null },
    { name: 'Reading', color: '#8b5cf6', icon: 'book', goal: 30, deadline: null },
  ];
  return base.map((b, i) => ({
    id: uid(),
    name: b.name,
    color: b.color,
    icon: b.icon,
    dailyGoalMinutes: b.goal,
    deadlineMinutes: b.deadline,
    order: i,
    archived: false,
    createdAt: now + i,
  }));
}

export function defaultData(): AppData {
  return {
    activities: seedActivities(),
    entries: [],
    running: null,
    sleeps: [],
    asleepSince: null,
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** Fill in fields added in later versions so older saves keep working. */
function migrateActivity(a: any, index: number): Activity {
  return {
    id: a.id,
    name: a.name,
    color: a.color,
    icon: a.icon,
    dailyGoalMinutes: a.dailyGoalMinutes ?? 0,
    deadlineMinutes: a.deadlineMinutes ?? null,
    order: a.order ?? index,
    archived: a.archived ?? false,
    createdAt: a.createdAt ?? Date.now() + index,
  };
}

export async function loadData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      activities: (parsed.activities ?? []).map(migrateActivity),
      entries: parsed.entries ?? [],
      running: parsed.running ?? null,
      sleeps: parsed.sleeps ?? [],
      asleepSince: parsed.asleepSince ?? null,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch (e) {
    console.warn('Failed to load data, using defaults', e);
    return defaultData();
  }
}

export async function saveData(data: AppData): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save data', e);
  }
}

export async function clearData(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

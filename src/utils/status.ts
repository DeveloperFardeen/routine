import { Activity } from '../types';
import { minutesOfDay } from './time';

export type DeadlineStatus = 'none' | 'pending' | 'overdue' | 'done';

/** Has the activity met its target for today? */
export function isDoneToday(activity: Activity, trackedTodayMs: number): boolean {
  const goalMs = activity.dailyGoalMinutes * 60000;
  return goalMs > 0 ? trackedTodayMs >= goalMs : trackedTodayMs > 0;
}

/** Deadline state for an activity given how much was tracked today. */
export function deadlineStatus(
  activity: Activity,
  trackedTodayMs: number,
  now: number
): DeadlineStatus {
  if (activity.deadlineMinutes === null) return 'none';
  if (isDoneToday(activity, trackedTodayMs)) return 'done';
  return minutesOfDay(now) > activity.deadlineMinutes ? 'overdue' : 'pending';
}

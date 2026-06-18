// Time + date helpers. All durations are handled in milliseconds.

export function uid(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
  );
}

/** Format a duration (ms) as H:MM:SS, e.g. 1:04:09. */
export function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${h}:${pad(m)}:${pad(s)}`;
}

/** Format a duration (ms) compactly, e.g. "2h 5m" or "45m" or "30s". */
export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export function formatTimeOfDay(epoch: number): string {
  const d = new Date(epoch);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Local YYYY-MM-DD key for a timestamp. */
export function dayKey(epoch: number): string {
  const d = new Date(epoch);
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d
    .getDate()
    .toString()
    .padStart(2, '0')}`;
}

export function startOfDay(epoch: number): number {
  const d = new Date(epoch);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfWeek(epoch: number, weekStartsMonday: boolean): number {
  const d = new Date(startOfDay(epoch));
  const day = d.getDay(); // 0 = Sun
  const offset = weekStartsMonday ? (day === 0 ? 6 : day - 1) : day;
  d.setDate(d.getDate() - offset);
  return d.getTime();
}

export function friendlyDate(epoch: number): string {
  const today = startOfDay(Date.now());
  const target = startOfDay(epoch);
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  const d = new Date(epoch);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function shortWeekday(epoch: number): string {
  return DAYS[new Date(epoch).getDay()];
}

export const DAY_MS = 86400000;
export const DAY_MINUTES = 1440;

/** Milliseconds of overlap between interval [aStart,aEnd] and [bStart,bEnd]. */
export function overlapMs(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

/** Minutes elapsed since local midnight for a timestamp (0–1439). */
export function minutesOfDay(epoch: number): number {
  const d = new Date(epoch);
  return d.getHours() * 60 + d.getMinutes();
}

/** Format minutes-from-midnight as a time of day, e.g. 420 -> "7:00 AM". */
export function formatMinutesOfDay(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  let h = h24 % 12;
  if (h === 0) h = 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
}

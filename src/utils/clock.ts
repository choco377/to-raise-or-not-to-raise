/** Small helpers for 12-hour clock times like "10:30 PM". */

const MINUTES_PER_DAY = 24 * 60;

/** "10:30 PM" → minutes after midnight (1350). */
export function parseClock(label: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim());
  if (!match) throw new Error(`Not a clock time: "${label}"`);
  const hour12 = Number(match[1]) % 12;
  const isPm = match[3].toUpperCase() === 'PM';
  return (hour12 + (isPm ? 12 : 0)) * 60 + Number(match[2]);
}

/** Minutes (may run past midnight, e.g. 1500) → "1:00 AM". */
export function formatClock(minutes: number): string {
  const m = ((Math.floor(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hour24 = Math.floor(m / 60);
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(m % 60).padStart(2, '0')} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

/** Minutes from `from` to `to`, going forward through midnight if needed. */
export function minutesBetween(from: string, to: string): number {
  const diff = parseClock(to) - parseClock(from);
  return diff > 0 ? diff : diff + MINUTES_PER_DAY;
}

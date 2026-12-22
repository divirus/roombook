export type Booking = {
  id: string;
  date: string;
  start: string;
  end: string;
  title?: string;
};

export type BookingInput = Omit<Booking, 'id'>;
export type Interval = { start: string; end: string; booking?: Booking };

export const OPEN = 9 * 60;
export const CLOSE = 18 * 60;

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return dateKey(date) === value ? date : null;
}

export function shiftDate(value: string, days: number): string {
  const date = parseDate(value);
  if (!date) return value;
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export function minutes(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, mins] = value.split(':').map(Number);
  return hours < 24 && mins < 60 ? hours * 60 + mins : null;
}

export function timeKey(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function earliestMinute(date: string, now: Date): number {
  const today = dateKey(now);
  if (date < today) return CLOSE;
  if (date > today) return OPEN;
  const elapsed = now.getHours() * 60 + now.getMinutes() +
    (now.getSeconds() || now.getMilliseconds() ? 1 : 0);
  return Math.max(OPEN, Math.min(CLOSE, elapsed));
}

export function validateBooking(
  input: BookingInput, bookings: Booking[], now: Date, excludeId?: string,
): string | null {
  if (!parseDate(input.date)) return 'Choose a valid date.';
  if (input.title !== undefined && (typeof input.title !== 'string' || input.title.trim().length > 80)) {
    return 'Meeting name must be 80 characters or fewer.';
  }
  const start = minutes(input.start);
  const end = minutes(input.end);
  if (start === null || end === null || start < OPEN || end > CLOSE || start >= end) {
    return 'Choose a start and end between 09:00 and 18:00, with the end after the start.';
  }
  if (end - start < 30 || end - start > 120) return 'Bookings must last between 30 and 120 minutes.';
  if (input.date < dateKey(now) || start < earliestMinute(input.date, now)) {
    return 'Bookings cannot start in the past.';
  }
  if (bookings.some(b => b.id !== excludeId && b.date === input.date &&
    start < (minutes(b.end) ?? 0) && (minutes(b.start) ?? 0) < end)) {
    return 'This time overlaps an existing booking.';
  }
  return null;
}

export function getSchedule(bookings: Booking[]): Interval[] {
  const result: Interval[] = [];
  let cursor = OPEN;
  for (const booking of [...bookings].sort((a, b) => a.start.localeCompare(b.start))) {
    const start = minutes(booking.start)!;
    const end = minutes(booking.end)!;
    if (cursor < start) result.push({ start: timeKey(cursor), end: booking.start });
    result.push({ start: booking.start, end: booking.end, booking });
    cursor = end;
  }
  if (cursor < CLOSE) result.push({ start: timeKey(cursor), end: timeKey(CLOSE) });
  return result;
}

export function firstAvailable(bookings: Booking[], date: string, now: Date): BookingInput | null {
  for (const interval of getSchedule(bookings)) {
    if (interval.booking) continue;
    const start = Math.max(minutes(interval.start)!, earliestMinute(date, now));
    const end = Math.min(start + 60, minutes(interval.end)!);
    if (end - start >= 30) return { date, start: timeKey(start), end: timeKey(end) };
  }
  return null;
}

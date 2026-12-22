import type { Booking, BookingInput, Interval } from '@model/types';
import { OPEN, CLOSE, DEFAULT_DURATION, MIN_DURATION } from '@model/constants';
import { requireMinutes, formatTime } from '@utils/time';
import { earliestMinute } from '@model/validation';

export const getSchedule = (bookings: Booking[], earliest = OPEN): Interval[] => {
  const result: Interval[] = [];
  const addGap = (start: number, end: number) => {
    if (start >= end) return;
    if (start < earliest && earliest < end) {
      result.push({ start: formatTime(start), end: formatTime(earliest) });
      start = earliest;
    }
    result.push({ start: formatTime(start), end: formatTime(end) });
  };
  let cursor = OPEN;
  for (const booking of [...bookings].sort((a, b) => a.start.localeCompare(b.start))) {
    const start = requireMinutes(booking.start);
    const end = requireMinutes(booking.end);
    addGap(cursor, start);
    result.push({ start: booking.start, end: booking.end, booking });
    cursor = Math.max(cursor, end);
  }
  addGap(cursor, CLOSE);
  return result;
};

export const firstAvailable = (
  intervals: Interval[],
  date: string,
  now: Date,
): BookingInput | null => {
  const earliest = earliestMinute(date, now);
  if (earliest + MIN_DURATION > CLOSE) return null;

  for (const interval of intervals) {
    if (interval.booking) continue;
    const end = requireMinutes(interval.end);
    if (end - earliest < MIN_DURATION) continue;

    const start = Math.max(requireMinutes(interval.start), earliest);
    if (end - start < MIN_DURATION) continue;

    return {
      date,
      start: formatTime(start),
      end: formatTime(Math.min(start + DEFAULT_DURATION, end)),
    };
  }
  return null;
};

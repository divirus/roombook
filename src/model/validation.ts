import type { Booking, BookingInput, BookingIssue } from '@model/types';
import { OPEN, CLOSE, MIN_DURATION, MAX_DURATION, MAX_TITLE_LENGTH } from '@model/constants';
import { formatDate, toMinutes, parseDate, formatTime } from '@utils/time';

export const earliestMinute = (date: string, now: Date): number => {
  const today = formatDate(now);
  if (date < today) return CLOSE;
  if (date > today) return OPEN;
  const elapsed =
    now.getHours() * 60 + now.getMinutes() + (now.getSeconds() || now.getMilliseconds() ? 1 : 0);
  return Math.max(OPEN, Math.min(CLOSE, elapsed));
};

export const canEditBooking = (booking: Booking, now: Date): boolean => {
  const start = toMinutes(booking.start);
  return (
    start !== null && booking.date >= formatDate(now) && start >= earliestMinute(booking.date, now)
  );
};

const invalidTime: BookingIssue = {
  kind: 'time',
  message: `Choose a start and end between ${formatTime(OPEN)} and ${formatTime(CLOSE)}, with the end after the start.`,
};

export const validateBooking = (
  input: BookingInput,
  bookings: Booking[],
  now: Date,
  excludeId?: string,
): BookingIssue | null => {
  if (!parseDate(input.date)) return { kind: 'date', message: 'Choose a valid date.' };
  if ((input.title ?? '').trim().length > MAX_TITLE_LENGTH) {
    return {
      kind: 'title',
      message: `Meeting name must be ${MAX_TITLE_LENGTH} characters or fewer.`,
    };
  }
  const start = toMinutes(input.start);
  const end = toMinutes(input.end);
  if (start === null || end === null) return invalidTime;
  if (start < OPEN || end > CLOSE) return invalidTime;
  if (start >= end) return invalidTime;

  const duration = end - start;
  if (duration < MIN_DURATION || duration > MAX_DURATION)
    return {
      kind: 'time',
      message: `Bookings must last between ${MIN_DURATION} and ${MAX_DURATION} minutes.`,
    };
  const current = excludeId ? bookings.find((booking) => booking.id === excludeId) : undefined;
  if (current && !canEditBooking(current, now))
    return { kind: 'form', message: 'Past bookings cannot be edited.' };
  if (start < earliestMinute(input.date, now)) {
    return { kind: 'time', message: 'Bookings cannot start in the past.' };
  }
  const overlaps = bookings.some((booking) => {
    if (booking.id === excludeId || booking.date !== input.date) return false;
    return input.start < booking.end && booking.start < input.end;
  });
  if (overlaps) {
    return { kind: 'conflict', message: 'This time overlaps an existing booking.' };
  }
  return null;
};

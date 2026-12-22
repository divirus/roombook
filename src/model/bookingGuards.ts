import type { Booking, BookingInput } from '@model/types';
import { parseDate, toMinutes } from '@utils/time';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const isBookingInput = (value: unknown): value is BookingInput => {
  if (!isRecord(value)) return false;
  return (
    typeof value.date === 'string' &&
    typeof value.start === 'string' &&
    typeof value.end === 'string' &&
    (value.title === undefined || typeof value.title === 'string')
  );
};

export const isBooking = (value: unknown): value is Booking =>
  isBookingInput(value) &&
  'id' in value &&
  typeof value.id === 'string' &&
  !!parseDate(value.date) &&
  toMinutes(value.start) !== null &&
  toMinutes(value.end) !== null;

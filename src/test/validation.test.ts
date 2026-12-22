import { describe, expect, it } from 'vitest';
import { formatDate } from '@utils/time';
import { validateBooking } from '@model/validation';
import type { Booking } from '@model/types';

const now = new Date(2026, 11, 22, 10, 0);
const input = { date: '2026-12-22', start: '11:00', end: '12:00' };
const existing: Booking = { id: 'a', ...input };

describe('booking rules', () => {
  it('uses local calendar dates', () => expect(formatDate(now)).toBe('2026-12-22'));
  it.each([
    ['10:00', '10:29', false],
    ['10:00', '10:30', true],
    ['10:00', '12:00', true],
    ['10:00', '12:01', false],
    ['12:00', '12:00', false],
    ['13:00', '12:00', false],
    ['08:59', '09:30', false],
    ['17:30', '18:00', true],
    ['17:30', '18:01', false],
    ['25:00', '26:00', false],
  ])('validates %s–%s', (start, end, valid) => {
    expect(!validateBooking({ ...input, start, end }, [], now)).toBe(valid);
  });
  it('rejects past dates and times', () => {
    expect(validateBooking({ ...input, date: '2026-12-21' }, [], now)).toBeTruthy();
    expect(validateBooking({ ...input, start: '09:30', end: '10:30' }, [], now)).toBeTruthy();
  });
  it('allows touching boundaries and excludes the edited record', () => {
    expect(validateBooking({ ...input, start: '12:00', end: '12:30' }, [existing], now)).toBeNull();
    expect(validateBooking(input, [existing], now)).toBeTruthy();
    expect(validateBooking(input, [existing], now, 'a')).toBeNull();
  });
  it('rejects edits to a past booking, including moving it to the future', () => {
    const past: Booking = { id: 'past', date: '2026-12-21', start: '10:00', end: '11:00' };
    expect(validateBooking({ ...past, title: 'Updated' }, [past], now, past.id)).toBeTruthy();
    expect(validateBooking({ ...past, date: '2026-12-23' }, [past], now, past.id)).toBeTruthy();
  });
  it('enforces the meeting name limit after trimming', () => {
    expect(validateBooking({ ...input, title: `  ${'a'.repeat(80)}  ` }, [], now)).toBeNull();
    expect(validateBooking({ ...input, title: 'a'.repeat(81) }, [], now)?.kind).toBe('title');
  });
  it('rejects invalid dates and times', () => {
    expect(validateBooking({ ...input, date: '2026-02-30' }, [], now)).toBeTruthy();
    expect(validateBooking({ ...input, start: '11:99' }, [], now)).toBeTruthy();
  });
});

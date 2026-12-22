import { it, expect } from 'vitest';
import { firstAvailable, getSchedule } from '@model/schedule';

const existing = { id: 'a', date: '2026-12-22', start: '11:00', end: '12:00' };

it('fills gaps around bookings', () => {
  expect(getSchedule([existing])).toEqual([
    { start: '09:00', end: '11:00' },
    { start: '11:00', end: '12:00', booking: existing },
    { start: '12:00', end: '18:00' },
  ]);
});

it('does not expose occupied time when bookings overlap', () => {
  const longer = { ...existing, start: '10:00', end: '12:00' };
  const shorter = { ...existing, id: 'b', start: '11:00', end: '11:30' };
  const intervals = getSchedule([shorter, longer]);

  expect(intervals.at(-1)).toEqual({ start: '12:00', end: '18:00' });
  expect(firstAvailable(intervals, '2026-12-22', new Date(2026, 11, 22, 11, 30))).toEqual({
    date: '2026-12-22',
    start: '12:00',
    end: '13:00',
  });
});

it('splits free time at the earliest available minute', () => {
  expect(getSchedule([existing], 600)[0]).toEqual({ start: '09:00', end: '10:00' });
  expect(getSchedule([existing], 600)[1]).toEqual({ start: '10:00', end: '11:00' });
});

it('skips expired and short slots when suggesting a booking', () => {
  const intervals = getSchedule([existing]);
  expect(firstAvailable(intervals, '2026-12-22', new Date(2026, 11, 22, 10, 40))).toEqual({
    date: '2026-12-22',
    start: '12:00',
    end: '13:00',
  });
  expect(firstAvailable(intervals, '2026-12-22', new Date(2026, 11, 22, 17, 31))).toBeNull();
});

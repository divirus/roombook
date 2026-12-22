import { expect, it, vi } from 'vitest';
import { formatDate, formatTime, formatTimezoneOffset, toMinutes } from '@utils/time';

it('pads local dates and times with leading zeros', () => {
  expect(formatDate(new Date(2026, 0, 3))).toBe('2026-01-03');
  expect(formatTime(545)).toBe('09:05');
  expect(toMinutes('09:05')).toBe(545);
});

it.each([
  [-345, '+5:45'],
  [210, '-3:30'],
])('formats a browser offset of %i minutes as %s', (offset, expected) => {
  const date = new Date();
  vi.spyOn(date, 'getTimezoneOffset').mockReturnValue(offset);
  expect(formatTimezoneOffset(date)).toBe(expected);
});

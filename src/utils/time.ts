const pad = (value: number) => String(value).padStart(2, '0');

export const formatDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDate = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return formatDate(date) === value ? date : null;
};

export const shiftDate = (value: string, days: number): string => {
  const date = parseDate(value);
  if (!date) return value;
  date.setDate(date.getDate() + days);
  return formatDate(date);
};

export const toMinutes = (value: string): number | null => {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, mins] = value.split(':').map(Number);
  return hours < 24 && mins < 60 ? hours * 60 + mins : null;
};

export const requireMinutes = (value: string): number => {
  const minutes = toMinutes(value);
  if (minutes === null) throw new Error('Invalid time.');
  return minutes;
};

export const formatTime = (value: number): string =>
  `${pad(Math.floor(value / 60))}:${pad(value % 60)}`;

export const formatTimezoneOffset = (date: Date): string => {
  const offset = -date.getTimezoneOffset();
  const sign = offset < 0 ? '-' : '+';
  const absolute = Math.abs(offset);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  const suffix = minutes ? `:${pad(minutes)}` : '';

  return `${sign}${hours}${suffix}`;
};

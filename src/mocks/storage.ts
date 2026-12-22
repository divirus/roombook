import type { Booking } from '@model/types';
import { isBooking } from '@model/bookingGuards';

const STORAGE_KEY = 'roombook.bookings.v1';

export const readBookings = (): Booking[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) return [];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isBooking)) throw new Error('Invalid storage');
  return parsed;
};

export const writeBookings = (bookings: Booking[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
};

export const subscribeToBookings = (refresh: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea !== localStorage) return;
    if (event.key === STORAGE_KEY || event.key === null) refresh();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
};

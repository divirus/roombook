import { isBooking } from '@model/bookingGuards';
import type { Booking, BookingInput } from '@model/types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const request = async (url: string, options?: RequestInit): Promise<unknown> => {
  let response: Response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError(
      0,
      'Connection failed. Refresh the schedule to check the result before retrying.',
    );
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const fallback =
      response.status === 409
        ? 'This time is no longer available. Choose another time and try again.'
        : 'Something went wrong. Please try again.';
    const message =
      typeof body?.message === 'string' && body.message.trim() ? body.message : fallback;
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined;
  try {
    return await response.json();
  } catch {
    throw new ApiError(
      502,
      'The API returned an invalid response. Refresh the schedule before retrying.',
    );
  }
};

const decodeBooking = (value: unknown): Booking => {
  if (!isBooking(value)) throw new ApiError(502, 'The API returned an invalid booking.');
  return value;
};

const bookingsUrl = '/api/bookings';
const bookingUrl = (id: string) => `${bookingsUrl}/${encodeURIComponent(id)}`;

const save = async (url: string, method: 'POST' | 'PATCH', input: BookingInput) =>
  decodeBooking(
    await request(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  );

export const bookingApi = {
  list: async (date: string, signal?: AbortSignal): Promise<Booking[]> => {
    const result = await request(`${bookingsUrl}?date=${encodeURIComponent(date)}`, { signal });
    if (!Array.isArray(result) || !result.every(isBooking)) {
      throw new ApiError(502, 'The API returned an invalid schedule.');
    }
    return result;
  },
  create: (input: BookingInput) => save(bookingsUrl, 'POST', input),
  update: (id: string, input: BookingInput) => save(bookingUrl(id), 'PATCH', input),
  remove: async (id: string): Promise<void> => {
    await request(bookingUrl(id), { method: 'DELETE' });
  },
};

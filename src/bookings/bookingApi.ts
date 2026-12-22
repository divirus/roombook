import { minutes, parseDate, type Booking, type BookingInput } from './model';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request(url: string, options?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Connection failed. Refresh the schedule to check the result before retrying.');
  }
  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
        message = body.message;
      }
    } catch { /* Use the fallback for non-JSON responses. */ }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined;
  try {
    return await response.json();
  } catch {
    throw new ApiError(502, 'The API returned an invalid response. Refresh the schedule before retrying.');
  }
}

function isBooking(value: unknown): value is Booking {
  if (!value || typeof value !== 'object') return false;
  const b = value as Record<string, unknown>;
  return typeof b.id === 'string' && typeof b.date === 'string' && !!parseDate(b.date) &&
    typeof b.start === 'string' && minutes(b.start) !== null &&
    typeof b.end === 'string' && minutes(b.end) !== null &&
    (b.title === undefined || typeof b.title === 'string');
}

function decodeBooking(value: unknown): Booking {
  if (!isBooking(value)) throw new ApiError(502, 'The API returned an invalid booking.');
  return value;
}

function json(method: string, body: BookingInput): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const bookingApi = {
  async list(date: string, signal?: AbortSignal): Promise<Booking[]> {
    const result = await request(`/api/bookings?date=${encodeURIComponent(date)}`, { signal });
    if (!Array.isArray(result) || !result.every(isBooking)) {
      throw new ApiError(502, 'The API returned an invalid schedule.');
    }
    return result;
  },
  async create(input: BookingInput): Promise<Booking> {
    return decodeBooking(await request('/api/bookings', json('POST', input)));
  },
  async update(id: string, input: BookingInput): Promise<Booking> {
    return decodeBooking(await request(`/api/bookings/${encodeURIComponent(id)}`, json('PATCH', input)));
  },
  async remove(id: string): Promise<void> {
    await request(`/api/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

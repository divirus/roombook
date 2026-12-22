import { http, HttpResponse } from 'msw';
import { dateKey, parseDate, shiftDate, validateBooking, type Booking, type BookingInput } from '../bookings/model';

const STORAGE_KEY = 'roombook.bookings.v1';

function seed(): Booking[] {
  const today = dateKey(new Date());
  const tomorrow = shiftDate(today, 1);
  return [
    { id: 'seed-1', date: today, start: '10:00', end: '11:30', title: 'Product planning' },
    { id: 'seed-2', date: today, start: '13:00', end: '14:00', title: 'Design review' },
    { id: 'seed-3', date: tomorrow, start: '11:00', end: '12:00', title: 'Team sync' },
  ];
}

function read(): Booking[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    const initial = seed();
    write(initial);
    return initial;
  }
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed)) throw new Error('Invalid storage');
  return parsed as Booking[];
}

function write(bookings: Booking[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function error(status: number, message: string) {
  return HttpResponse.json({ message }, { status });
}

function isInput(value: unknown): value is BookingInput {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.date === 'string' && typeof item.start === 'string' &&
    typeof item.end === 'string' && (item.title === undefined || typeof item.title === 'string');
}

function normalized(input: BookingInput): BookingInput {
  return { date: input.date, start: input.start, end: input.end, title: input.title?.trim() || undefined };
}

export const handlers = [
  http.get('*/api/bookings', ({ request }) => {
    const date = new URL(request.url).searchParams.get('date');
    if (!date || !parseDate(date)) return error(400, 'Choose a valid date.');
    try {
      return HttpResponse.json(read().filter(b => b.date === date));
    } catch {
      return error(500, 'Schedule storage is unavailable.');
    }
  }),
  http.post('*/api/bookings', async ({ request }) => {
    let body: unknown;
    try { body = await request.json(); } catch { return error(400, 'Invalid request.'); }
    if (!isInput(body)) return error(400, 'Invalid booking.');
    try {
      const bookings = read();
      const problem = validateBooking(body, bookings, new Date());
      if (problem) return error(problem.includes('overlaps') ? 409 : 400, problem);
      const booking = { ...normalized(body), id: crypto.randomUUID() };
      write([...bookings, booking]);
      return HttpResponse.json(booking, { status: 201 });
    } catch {
      return error(500, 'Could not save the booking.');
    }
  }),
  http.patch('*/api/bookings/:id', async ({ request, params }) => {
    let body: unknown;
    try { body = await request.json(); } catch { return error(400, 'Invalid request.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return error(400, 'Invalid booking.');
    try {
      const bookings = read();
      const current = bookings.find(b => b.id === params.id);
      if (!current) return error(404, 'Booking not found.');
      const input = { ...current, ...body };
      if (!isInput(input)) return error(400, 'Invalid booking.');
      const problem = validateBooking(input, bookings, new Date(), current.id);
      if (problem) return error(problem.includes('overlaps') ? 409 : 400, problem);
      const updated = { ...normalized(input), id: current.id };
      write(bookings.map(b => b.id === current.id ? updated : b));
      return HttpResponse.json(updated);
    } catch {
      return error(500, 'Could not save the booking.');
    }
  }),
  http.delete('*/api/bookings/:id', ({ params }) => {
    try {
      const bookings = read();
      if (!bookings.some(b => b.id === params.id)) return error(404, 'Booking not found.');
      write(bookings.filter(b => b.id !== params.id));
      return new HttpResponse(null, { status: 204 });
    } catch {
      return error(500, 'Could not delete the booking.');
    }
  }),
];

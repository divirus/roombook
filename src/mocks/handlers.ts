import { http, HttpResponse } from 'msw';
import { parseDate } from '@utils/time';
import { isBookingInput, isRecord } from '@model/bookingGuards';
import { validateBooking } from '@model/validation';

import { readBookings, writeBookings } from '@mocks/storage';

const error = (status: number, message: string) => HttpResponse.json({ message }, { status });

const saveBooking = async (request: Request, id?: string) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, 'Invalid request.');
  }
  if (!isRecord(body)) return error(400, 'Invalid booking.');

  try {
    const bookings = readBookings();
    const current = id ? bookings.find((booking) => booking.id === id) : undefined;
    if (id && !current) return error(404, 'Booking not found.');

    const input = { ...current, ...body };
    if (!isBookingInput(input)) return error(400, 'Invalid booking.');
    const problem = validateBooking(input, bookings, new Date(), id);
    if (problem) return error(problem.kind === 'conflict' ? 409 : 400, problem.message);

    const booking = {
      id: id ?? crypto.randomUUID(),
      date: input.date,
      start: input.start,
      end: input.end,
      title: input.title?.trim() || undefined,
    };
    const next = current
      ? bookings.map((item) => (item.id === id ? booking : item))
      : [...bookings, booking];
    writeBookings(next);
    return HttpResponse.json(booking, { status: current ? 200 : 201 });
  } catch {
    return error(500, 'Could not save the booking.');
  }
};

export const handlers = [
  http.get('*/api/bookings', ({ request }) => {
    const date = new URL(request.url).searchParams.get('date');
    if (!date || !parseDate(date)) return error(400, 'Choose a valid date.');
    try {
      return HttpResponse.json(readBookings().filter((booking) => booking.date === date));
    } catch {
      return error(500, 'Schedule storage is unavailable.');
    }
  }),
  http.post('*/api/bookings', ({ request }) => saveBooking(request)),
  http.patch<{ id: string }>('*/api/bookings/:id', ({ request, params }) =>
    saveBooking(request, params.id),
  ),
  http.delete('*/api/bookings/:id', ({ params }) => {
    try {
      const bookings = readBookings();
      const index = bookings.findIndex((booking) => booking.id === params.id);
      if (index === -1) return error(404, 'Booking not found.');
      bookings.splice(index, 1);
      writeBookings(bookings);
      return new HttpResponse(null, { status: 204 });
    } catch {
      return error(500, 'Could not delete the booking.');
    }
  }),
];

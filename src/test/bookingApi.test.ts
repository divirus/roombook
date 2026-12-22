import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@mocks/server';
import { bookingApi } from '@api/bookingApi';
import { http, HttpResponse } from 'msw';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 9));
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
});
afterAll(() => server.close());

const input = { date: '2026-12-23', start: '09:00', end: '10:00', title: 'Planning' };

describe('mock booking API', () => {
  it('explains a conflict even when the response has no body', async () => {
    server.use(http.post('*/api/bookings', () => new HttpResponse(null, { status: 409 })));
    await expect(bookingApi.create(input)).rejects.toMatchObject({
      status: 409,
      message: 'This time is no longer available. Choose another time and try again.',
    });
  });

  it('rejects overlaps and accepts adjacent bookings', async () => {
    await bookingApi.create(input);
    await expect(
      bookingApi.create({ ...input, start: '09:30', end: '10:30' }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      bookingApi.create({ ...input, start: '10:00', end: '10:30' }),
    ).resolves.toMatchObject({ start: '10:00' });
  });

  it('validates input on the API and permits editing the same booking', async () => {
    await expect(bookingApi.create({ ...input, start: '08:00' })).rejects.toMatchObject({
      status: 400,
    });
    const created = await bookingApi.create(input);
    await expect(
      bookingApi.update(created.id, { ...input, title: 'Updated' }),
    ).resolves.toMatchObject({ id: created.id, title: 'Updated' });
  });

  it('preserves omitted fields on PATCH and rejects an invalid title', async () => {
    const created = await bookingApi.create(input);
    const patch = (title: unknown) =>
      fetch(`/api/bookings/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
    expect((await patch('Updated')).status).toBe(200);
    expect((await patch(42)).status).toBe(400);
    expect(await bookingApi.list(input.date)).toEqual([{ ...created, title: 'Updated' }]);
  });

  it('rejects malformed requests without changing stored bookings', async () => {
    const created = await bookingApi.create(input);
    const response = await fetch(`/api/bookings/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    });
    expect(response.status).toBe(400);
    expect(await bookingApi.list(input.date)).toEqual([created]);
  });

  it.each(['{', '[{"id":"broken"}]'])('preserves damaged storage %s', async (stored) => {
    const key = 'roombook.bookings.v1';
    localStorage.setItem(key, stored);
    await expect(bookingApi.list(input.date)).rejects.toMatchObject({ status: 500 });
    await expect(bookingApi.create(input)).rejects.toMatchObject({ status: 500 });
    expect(localStorage.getItem(key)).toBe(stored);
  });

  it('preserves legacy bookings moved to another day and leaves storage unchanged', async () => {
    const moved = {
      id: 'seed-1',
      date: input.date,
      start: '10:00',
      end: '11:30',
      title: 'Product planning',
    };
    const edited = {
      id: 'seed-2',
      date: input.date,
      start: '13:00',
      end: '14:00',
      title: 'My review',
    };
    const userBooking = { id: 'user-id', ...input };
    localStorage.setItem('roombook.bookings.v1', JSON.stringify([moved, edited, userBooking]));
    expect(await bookingApi.list(input.date)).toEqual([moved, edited, userBooking]);
    expect(JSON.parse(localStorage.getItem('roombook.bookings.v1') ?? 'null')).toEqual([
      moved,
      edited,
      userBooking,
    ]);
  });

  it('persists deletions without reseeding an empty store', async () => {
    const created = await bookingApi.create(input);
    await bookingApi.remove(created.id);
    expect(await bookingApi.list(input.date)).not.toContainEqual(created);
    localStorage.setItem('roombook.bookings.v1', '[]');
    expect(await bookingApi.list(input.date)).toEqual([]);
  });
});

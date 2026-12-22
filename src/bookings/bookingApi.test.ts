import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '../mocks/server';
import { bookingApi } from './bookingApi';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 9));
});
afterEach(() => { server.resetHandlers(); vi.useRealTimers(); });
afterAll(() => server.close());

const input = { date: '2026-12-23', start: '09:00', end: '10:00', title: 'Planning' };

describe('mock booking API', () => {
  it('rejects overlaps and accepts adjacent bookings', async () => {
    await bookingApi.create(input);
    await expect(bookingApi.create({ ...input, start: '09:30', end: '10:30' }))
      .rejects.toMatchObject({ status: 409 });
    await expect(bookingApi.create({ ...input, start: '10:00', end: '10:30' })).resolves.toMatchObject({ start: '10:00' });
  });

  it('validates input on the API and permits editing the same booking', async () => {
    await expect(bookingApi.create({ ...input, start: '08:00' })).rejects.toMatchObject({ status: 400 });
    const created = await bookingApi.create(input);
    await expect(bookingApi.update(created.id, { ...input, title: 'Updated' }))
      .resolves.toMatchObject({ id: created.id, title: 'Updated' });
  });

  it('persists deletions without reseeding an empty store', async () => {
    const created = await bookingApi.create(input);
    await bookingApi.remove(created.id);
    expect(await bookingApi.list(input.date)).not.toContainEqual(created);
    localStorage.setItem('roombook.bookings.v1', '[]');
    expect(await bookingApi.list(input.date)).toEqual([]);
  });
});

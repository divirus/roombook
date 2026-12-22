import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { App } from './App';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('roombook.bookings.v1', JSON.stringify([
    { id: 'test-1', date: '2026-12-22', start: '10:00', end: '11:30', title: 'Product planning' },
  ]));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 9, 0));
});
afterEach(() => { server.resetHandlers(); vi.useRealTimers(); });
afterAll(() => server.close());

describe('room schedule', () => {
  it('creates, edits and deletes a booking', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    let modal = screen.getByRole('dialog');
    await user.type(within(modal).getByLabelText(/Meeting name/), 'Team workshop');
    await user.click(within(modal).getByRole('button', { name: 'Create booking' }));
    await screen.findByText('Team workshop');
    expect(screen.getByRole('status')).toHaveTextContent('Booking created.');

    await user.click(screen.getByRole('button', { name: /Edit Team workshop/ }));
    modal = screen.getByRole('dialog');
    const title = within(modal).getByLabelText(/Meeting name/);
    await user.clear(title);
    await user.type(title, 'Workshop updated');
    await user.click(within(modal).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Workshop updated');

    await user.click(screen.getByRole('button', { name: /Edit Workshop updated/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete booking' }));
    await waitFor(() => expect(screen.queryByText('Workshop updated')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Booking deleted.');
  });

  it('keeps form values and reloads the schedule after a server conflict', async () => {
    let loads = 0;
    server.use(
      http.get('*/api/bookings', () => { loads++; return HttpResponse.json([]); }),
      http.post('*/api/bookings', () => HttpResponse.json({ message: 'Time was just booked.' }, { status: 409 })),
    );
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('No bookings for this day.');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const modal = screen.getByRole('dialog');
    await user.type(within(modal).getByLabelText(/Meeting name/), 'Planning');
    await user.click(within(modal).getByRole('button', { name: 'Create booking' }));
    await within(modal).findByRole('alert');
    expect(within(modal).getByLabelText(/Meeting name/)).toHaveValue('Planning');
    expect(within(modal).getByLabelText('Start time')).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(loads).toBeGreaterThan(1));
  });

  it('shows load failures and retries', async () => {
    server.use(http.get('*/api/bookings', () => HttpResponse.json({ message: 'Unavailable' }, { status: 500 })));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'New booking' })).toBeDisabled();
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('Product planning');
  });

  it('navigates days and disables booking on past dates', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'Previous day' }));
    await screen.findByText('This date is in the past.');
    expect(screen.getByRole('button', { name: 'New booking' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await screen.findByText('Product planning');
  });
});

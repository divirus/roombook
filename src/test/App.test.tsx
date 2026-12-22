import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@mocks/server';
import { subscribeToBookings } from '@mocks/storage';
import { App } from '@app/App';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    'roombook.bookings.v1',
    JSON.stringify([
      { id: 'test-1', date: '2026-12-22', start: '10:00', end: '11:30', title: 'Product planning' },
    ]),
  );
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 9, 0));
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
});
afterAll(() => server.close());

describe('room schedule', () => {
  it('keeps the draft and frees a slot deleted in another tab', async () => {
    const user = userEvent.setup();
    render(<App subscribe={subscribeToBookings} />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const form = within(screen.getByRole('dialog'));
    await user.type(form.getByLabelText(/Meeting name/), 'Draft');
    fireEvent.change(form.getByLabelText('Start time'), { target: { value: '10:00' } });
    fireEvent.change(form.getByLabelText('End time'), { target: { value: '11:00' } });
    const key = 'roombook.bookings.v1';
    localStorage.setItem(key, '[]');
    fireEvent(
      window,
      new StorageEvent('storage', { key, storageArea: localStorage, newValue: '[]' }),
    );
    await screen.findByText('No bookings for this day.');
    expect(form.getByLabelText(/Meeting name/)).toHaveValue('Draft');
    await user.click(form.getByRole('button', { name: 'Create booking' }));
    await screen.findByRole('button', { name: 'Edit Draft, 10:00' });
  });

  it.each(['New booking', 'Book 09:11 to 10:00'])(
    'checks the clock when clicking %s',
    async (name) => {
      vi.setSystemTime(new Date(2026, 11, 22, 9, 10, 57));
      render(<App />);
      await screen.findByText('Product planning');
      vi.setSystemTime(new Date(2026, 11, 22, 9, 11, 3));
      fireEvent.click(screen.getByRole('button', { name }));
      expect(screen.getByLabelText('Start time')).toHaveValue('09:12');
      expect(screen.getByLabelText('End time')).toHaveValue('10:00');
    },
  );

  it('does not open a draft when the final slot expires', async () => {
    vi.setSystemTime(new Date(2026, 11, 22, 17, 29, 57));
    render(<App />);
    await screen.findByText('Product planning');
    vi.setSystemTime(new Date(2026, 11, 22, 17, 30, 3));
    fireEvent.click(screen.getByRole('button', { name: 'Book 17:30 to 18:00' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'New booking' })).toBeDisabled();
  });

  it.each(['Save changes', 'Delete booking'])(
    'refreshes the displayed day after a 404 on %s',
    async (action) => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: /Edit Product planning/ }));
      const modal = within(screen.getByRole('dialog'));
      if (action === 'Delete booking') {
        await user.click(modal.getByRole('button', { name: 'Delete' }));
      } else {
        fireEvent.change(modal.getByLabelText('Date'), { target: { value: '2026-12-23' } });
      }

      // Another tab removes the booking while the dialog is open.
      localStorage.setItem('roombook.bookings.v1', '[]');
      await user.click(modal.getByRole('button', { name: action }));
      expect(await modal.findByRole('alert')).toHaveTextContent('Booking not found');
      await user.click(modal.getByRole('button', { name: 'Close dialog' }));

      await screen.findByText('No bookings for this day.');
      expect(screen.getByLabelText('Pick date')).toHaveValue('2026-12-22');
      expect(screen.queryByText('Product planning')).not.toBeInTheDocument();
    },
  );

  it('identifies an invalid date and clears the error on correction', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const form = within(screen.getByRole('dialog'));
    const date = form.getByLabelText('Date');
    fireEvent.change(date, { target: { value: '' } });
    await user.click(form.getByRole('button', { name: 'Create booking' }));
    expect(date).toHaveAccessibleDescription('Choose a valid date.');
    expect(date).toHaveFocus();
    expect(form.getByLabelText('Start time')).not.toBeInvalid();
    fireEvent.change(date, { target: { value: '2026-12-23' } });
    expect(form.queryByRole('alert')).toBeNull();
  });

  it('keeps form fields valid on a server failure', async () => {
    server.use(
      http.post('*/api/bookings', () =>
        HttpResponse.json({ message: 'Save failed' }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const form = within(screen.getByRole('dialog'));
    await user.click(form.getByRole('button', { name: 'Create booking' }));
    expect(await form.findByRole('alert')).toHaveTextContent('Save failed');
    expect(form.getByLabelText('Start time')).not.toBeInvalid();
  });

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
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete booking' }),
    );
    await waitFor(() => expect(screen.queryByText('Workshop updated')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Booking deleted.');
  });

  it('offers deletion without editing for past bookings', async () => {
    vi.setSystemTime(new Date(2026, 11, 22, 19, 0));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    expect(screen.queryByRole('button', { name: /Edit Product planning/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /View Product planning/ }));
    const details = within(screen.getByRole('dialog', { name: 'Booking details' }));
    expect(details.getByText('10:00 – 11:30')).toBeInTheDocument();
    expect(details.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    await user.click(details.getByRole('button', { name: /^Close$/ }));
    await user.click(screen.getByRole('button', { name: /Delete Product planning/ }));
    const modal = screen.getByRole('dialog');
    expect(within(modal).queryByLabelText(/Meeting name/)).not.toBeInTheDocument();
    await user.click(within(modal).getByRole('button', { name: 'Keep booking' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Delete Product planning/ }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete booking' }),
    );
    await waitFor(() => expect(screen.queryByText('Product planning')).not.toBeInTheDocument());
  });

  it('keeps form values and reloads the schedule after a server conflict', async () => {
    let loads = 0;
    server.use(
      http.get('*/api/bookings', () => {
        loads++;
        return HttpResponse.json([]);
      }),
      http.post('*/api/bookings', () =>
        HttpResponse.json({ message: 'Time was just booked.' }, { status: 409 }),
      ),
    );
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('No bookings for this day.');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const modal = screen.getByRole('dialog');
    await user.type(within(modal).getByLabelText(/Meeting name/), 'Planning');
    await user.click(within(modal).getByRole('button', { name: 'Create booking' }));
    expect(await within(modal).findByRole('alert')).toHaveTextContent('Time was just booked.');
    expect(within(modal).getByLabelText(/Meeting name/)).toHaveValue('Planning');
    expect(within(modal).getByLabelText('Start time')).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(loads).toBeGreaterThan(1));
  });

  it('shows the conflicting day and keeps the draft after changing dates', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const modal = within(screen.getByRole('dialog'));
    await user.type(modal.getByLabelText(/Meeting name/), 'Draft');
    fireEvent.change(modal.getByLabelText('Date'), { target: { value: '2026-12-23' } });
    localStorage.setItem(
      'roombook.bookings.v1',
      JSON.stringify([
        { id: 'other', date: '2026-12-23', start: '09:00', end: '10:00', title: 'Taken' },
      ]),
    );
    await user.click(modal.getByRole('button', { name: 'Create booking' }));
    expect(await modal.findByRole('alert')).toHaveTextContent(/overlaps/);
    await screen.findByText('Taken');
    expect(modal.getByLabelText('Date')).toHaveValue('2026-12-23');
    expect(modal.getByLabelText(/Meeting name/)).toHaveValue('Draft');
  });

  it('reloads after an invalid save response without discarding the draft', async () => {
    server.use(
      http.post('*/api/bookings', () => {
        const key = 'roombook.bookings.v1';
        const bookings = JSON.parse(localStorage.getItem(key) ?? '[]');
        localStorage.setItem(
          key,
          JSON.stringify([
            ...bookings,
            { id: 'saved', date: '2026-12-22', start: '09:00', end: '10:00', title: 'Draft' },
          ]),
        );
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Product planning');
    await user.click(screen.getByRole('button', { name: 'New booking' }));
    const form = within(screen.getByRole('dialog'));
    await user.type(form.getByLabelText(/Meeting name/), 'Draft');
    await user.click(form.getByRole('button', { name: 'Create booking' }));
    await form.findByRole('alert');
    await screen.findByRole('button', { name: 'Edit Draft, 09:00' });
    expect(form.getByLabelText(/Meeting name/)).toHaveValue('Draft');
  });

  it('shows load failures and retries', async () => {
    server.use(
      http.get('*/api/bookings', () =>
        HttpResponse.json({ message: 'Unavailable' }, { status: 500 }),
      ),
    );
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

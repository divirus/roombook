import { useCallback, useEffect, useState } from 'react';
import { bookingApi } from './bookingApi';
import type { Booking } from './model';

type LoadState =
  | { date: string; status: 'loading' }
  | { date: string; status: 'error'; message: string }
  | { date: string; status: 'ready'; bookings: Booking[] };

export function useBookings(date: string) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<LoadState>({ date, status: 'loading' });
  const refresh = useCallback(() => setRevision(n => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState({ date, status: 'loading' });
    bookingApi.list(date, controller.signal).then(bookings => {
      if (!controller.signal.aborted) setState({ date, status: 'ready', bookings });
    }).catch(error => {
      if (!controller.signal.aborted) {
        setState({ date, status: 'error', message: error instanceof Error ? error.message : 'Could not load the schedule.' });
      }
    });
    return () => controller.abort();
  }, [date, revision]);

  return { state: state.date === date ? state : { date, status: 'loading' } as LoadState, refresh };
}

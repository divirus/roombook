import { LoadStatus } from '@model/types';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, bookingApi } from '@api/bookingApi';
import { formatDate } from '@utils/time';
import type { BookingInput, BookingIssue, LoadState } from '@model/types';

export type SubscribeToBookings = (refresh: () => void) => () => void;

export const useBookings = (subscribe?: SubscribeToBookings) => {
  const [date, setDate] = useState(() => formatDate(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<BookingIssue | null>(null);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<LoadState>({ date, status: LoadStatus.Loading });
  const refresh = useCallback(() => setRevision((n) => n + 1), []);

  useEffect(() => subscribe?.(refresh), [subscribe, refresh]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: revision explicitly triggers a reload.
  useEffect(() => {
    const controller = new AbortController();
    setState({ date, status: LoadStatus.Loading });
    bookingApi
      .list(date, controller.signal)
      .then((bookings) => {
        if (!controller.signal.aborted) setState({ date, status: LoadStatus.Ready, bookings });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({
            date,
            status: LoadStatus.Error,
            message: error instanceof Error ? error.message : 'Could not load the schedule.',
          });
        }
      });
    return () => controller.abort();
  }, [date, revision]);

  const mutate = async (targetDate: string, operation: () => Promise<unknown>) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await operation();
      setDate(targetDate);
      refresh();
      return true;
    } catch (issue) {
      const status = issue instanceof ApiError ? issue.status : undefined;
      const conflict = status === 409;
      setError({
        kind: conflict ? 'conflict' : 'form',
        message: issue instanceof Error ? issue.message : 'Could not update the schedule.',
      });
      const resultUnknown = status === 0 || status === 502;
      if (conflict || resultUnknown) setDate(targetDate);
      if (status === 404 || conflict || resultUnknown) refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = (input: BookingInput, id?: string) =>
    mutate(input.date, () => (id ? bookingApi.update(id, input) : bookingApi.create(input)));

  const remove = (id: string) => mutate(date, () => bookingApi.remove(id));

  const selected: LoadState = state.date === date ? state : { date, status: LoadStatus.Loading };
  return {
    date,
    setDate,
    state: selected,
    refresh,
    save,
    remove,
    busy,
    error,
    clearError: () => setError(null),
  };
};

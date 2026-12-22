import {
  DialogMode,
  LoadStatus,
  type DialogState,
  type BookingInput,
  type Interval,
} from '@model/types';
import { Button } from '@components/Button/Button';
import { NOTICE_DURATION_MS } from '@model/constants';
import { Header } from '@components/Header/Header';
import { SchedulePanel } from '@components/SchedulePanel/SchedulePanel';
import { earliestMinute } from '@model/validation';
import { useEffect, useRef, useState } from 'react';
import { BookingDialog } from '@components/BookingDialog/BookingDialog';
import { Icon } from '@components/Icon/Icon';
import { formatTimezoneOffset, parseDate } from '@utils/time';
import { firstAvailable, getSchedule } from '@model/schedule';
import { useBookings, type SubscribeToBookings } from '@hooks/useBookings';
import { useCurrentTime } from '@hooks/useCurrentTime';

import s from '@app/App.module.scss';

type Props = { subscribe?: SubscribeToBookings };

export const App = ({ subscribe }: Props) => {
  const [now, setNow] = useCurrentTime();

  const [dialog, setDialog] = useState<DialogState | null>(null);

  const [notice, setNotice] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  const { date, setDate, state, refresh, save, remove, busy, error, clearError } =
    useBookings(subscribe);
  const bookings = state.status === LoadStatus.Ready ? state.bookings : [];
  const earliest = earliestMinute(date, now);
  const intervals = state.status === LoadStatus.Ready ? getSchedule(bookings, earliest) : [];
  const available = firstAvailable(intervals, date, now);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), NOTICE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const signedOffset = formatTimezoneOffset(parseDate(date) ?? now);

  const open = (next: DialogState) => {
    returnFocus.current = document.activeElement as HTMLElement;
    clearError();
    setDialog(next);
  };

  const book = (slot?: Interval) => {
    const current = new Date();
    setNow(current);
    const initial = firstAvailable(slot ? [slot] : intervals, date, current);
    if (initial) open({ mode: DialogMode.Create, initial });
  };

  const handleSave = async (input: BookingInput) => {
    const id = dialog?.mode === DialogMode.Edit ? dialog.booking.id : undefined;
    if (await save(input, id)) {
      setNotice(id ? 'Booking updated.' : 'Booking created.');
      setDialog(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (await remove(id)) {
      setNotice('Booking deleted.');
      setDialog(null);
    }
  };

  return (
    <div className="app-shell">
      <Header offset={signedOffset} />
      <main className={s.mainContent}>
        <div className={s.pageHeading}>
          <div>
            <h1 id="schedule-heading" tabIndex={-1}>
              Room schedule
            </h1>
            <p>View and manage meeting room bookings.</p>
          </div>
          <Button
            id="new-booking"
            variant="primary"
            className={s.newButton}
            disabled={!available}
            onClick={() => book()}
          >
            <Icon name="plus" /> New booking
          </Button>
        </div>
        <SchedulePanel
          state={state}
          date={date}
          now={now}
          intervals={intervals}
          earliest={earliest}
          hasAvailability={!!available}
          onDateChange={setDate}
          onRefresh={refresh}
          onOpen={open}
          onBook={book}
        />
        <p className={s.pageFootnote}>
          <Icon name="clock" /> All times are shown in your local time zone.
        </p>
      </main>
      <div className={notice ? s.toast : 'sr-only'} role="status">
        {notice && (
          <>
            <Icon name="check" />
            {notice}
          </>
        )}
      </div>
      {dialog && (
        <BookingDialog
          state={dialog}
          bookings={bookings}
          busy={busy}
          error={error}
          clearError={clearError}
          returnFocus={returnFocus}
          onClose={() => setDialog(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
};

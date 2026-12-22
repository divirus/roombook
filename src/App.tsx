import { useEffect, useRef, useState } from 'react';
import { BookingDialog } from './bookings/BookingDialog';
import { Icon } from './bookings/Icons';
import { Schedule } from './bookings/Schedule';
import { ApiError, bookingApi } from './bookings/bookingApi';
import { dateKey, firstAvailable, parseDate, shiftDate, type Booking, type BookingInput } from './bookings/model';
import { useBookings } from './bookings/useBookings';

type DialogState = { initial: BookingInput; booking?: Booking };

export function App() {
  const [now, setNow] = useState(() => new Date());
  const [date, setDate] = useState(() => dateKey(new Date()));
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  const { state, refresh } = useBookings(date);
  const bookings = state.status === 'ready' ? state.bookings : [];
  const available = state.status === 'ready' ? firstAvailable(bookings, date, now) : null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    const onFocus = () => setNow(new Date());
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function open(input: BookingInput, booking?: Booking) {
    returnFocus.current = document.activeElement as HTMLElement;
    setError(null);
    setDialog({ initial: input, booking });
  }

  async function save(input: BookingInput) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (dialog?.booking) await bookingApi.update(dialog.booking.id, input);
      else await bookingApi.create(input);
      setNotice(dialog?.booking ? 'Booking updated.' : 'Booking created.');
      setDialog(null);
      setDate(input.date);
      refresh();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not save the booking.');
      if (issue instanceof ApiError && (issue.status === 409 || issue.status === 0)) refresh();
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!dialog?.booking || busy) return;
    setBusy(true);
    setError(null);
    try {
      await bookingApi.remove(dialog.booking.id);
      setNotice('Booking deleted.');
      setDialog(null);
      refresh();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not delete the booking.');
      if (issue instanceof ApiError && issue.status === 0) refresh();
    } finally { setBusy(false); }
  }

  const formattedDate = parseDate(date)?.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return <div className="app-shell">
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand"><span className="brand-icon"><Icon name="room" /></span><span>RoomBook</span></div>
        <div className="local-time"><Icon name="clock" /> <span>Local time</span></div>
      </div>
    </header>
    <main className="main-content">
      <div className="page-heading">
        <div><h1 id="schedule-heading" tabIndex={-1}>Room schedule</h1><p>View and manage meeting room bookings.</p></div>
        <button id="new-booking" className="primary new-button" disabled={!available}
          onClick={() => available && open(available)}><Icon name="plus" /> New booking</button>
      </div>
      <section className="schedule-panel" aria-label="Meeting room A schedule">
        <div className="room-header">
          <div className="room-identity">
            <span className="room-icon"><Icon name="room" /></span>
            <div><h2>Meeting room A</h2><p>Daily schedule</p></div>
          </div>
          <div className="hours"><Icon name="clock" /> <span>09:00 – 18:00</span></div>
        </div>
        <div className="date-toolbar">
          <div className="date-navigation">
            <button className="icon-button" aria-label="Previous day" onClick={() => setDate(shiftDate(date, -1))}><Icon name="left" /></button>
            <button className="icon-button" aria-label="Next day" onClick={() => setDate(shiftDate(date, 1))}><Icon name="right" /></button>
          </div>
          <h3>{formattedDate}</h3>
          <div className="date-actions">
            <button onClick={() => { setNow(new Date()); setDate(dateKey(new Date())); }}>Today</button>
            <label className="date-picker">
              <Icon name="calendar" /> Pick date
              <input type="date" aria-label="Pick date" value={date}
                onClick={event => { try { event.currentTarget.showPicker?.(); } catch { /* Native input remains available. */ } }}
                onChange={event => { if (parseDate(event.target.value)) setDate(event.target.value); }} />
            </label>
          </div>
        </div>
        {state.status === 'loading' && <div className="panel-message" role="status">Loading schedule…</div>}
        {state.status === 'error' && <div className="panel-message" role="alert">
          <p>Could not load the schedule. {state.message}</p><button onClick={refresh}>Retry</button>
        </div>}
        {state.status === 'ready' && !available && <div className="availability-note">
          <span>{date < dateKey(now) ? 'This date is in the past.' : 'No bookable time remains for this day.'}</span>
          <button onClick={() => setDate(date < dateKey(now) ? dateKey(now) : shiftDate(date, 1))}>
            {date < dateKey(now) ? 'Go to today' : 'View next day'}
          </button>
        </div>}
        {state.status === 'ready' && <Schedule bookings={bookings} date={date} now={now}
          onBook={input => open(input)} onEdit={booking => open(booking, booking)} />}
      </section>
      <p className="page-footnote"><Icon name="clock" /> All times are shown in your local time zone.</p>
    </main>
    <div className={notice ? 'toast' : 'sr-only'} role="status">{notice && <><Icon name="check" />{notice}</>}</div>
    {dialog && <BookingDialog initial={dialog.initial} booking={dialog.booking} bookings={bookings}
      busy={busy} error={error} returnFocus={returnFocus} onClose={() => setDialog(null)}
      onSave={save} onDelete={remove} />}
  </div>;
}

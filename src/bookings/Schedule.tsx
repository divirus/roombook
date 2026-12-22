import { earliestMinute, getSchedule, minutes, timeKey, type Booking, type BookingInput, type Interval } from './model';
import { Icon } from './Icons';

type Props = {
  bookings: Booking[];
  date: string;
  now: Date;
  onBook: (input: BookingInput) => void;
  onEdit: (booking: Booking) => void;
};

export function Schedule({ bookings, date, now, onBook, onEdit }: Props) {
  const earliest = earliestMinute(date, now);
  const intervals = getSchedule(bookings).flatMap((slot): Interval[] => {
    const start = minutes(slot.start)!;
    const end = minutes(slot.end)!;
    if (!slot.booking && start < earliest && earliest < end) {
      return [{ start: slot.start, end: timeKey(earliest) }, { start: timeKey(earliest), end: slot.end }];
    }
    return [slot];
  });

  return <>
    {bookings.length === 0 && <p className="empty-note">No bookings for this day.</p>}
    <div className="column-head" aria-hidden="true"><span>Time</span><span>Meeting</span><span>Action</span></div>
    <ul className="schedule-list" aria-label="Daily schedule">
      {intervals.map(({ start, end, booking }) => {
        const duration = minutes(end)! - minutes(start)!;
        const past = minutes(start)! < earliest;
        const available = !past && duration >= 30;
        const name = booking ? booking.title || 'Booking' : past ? 'Unavailable' : 'Available';
        return <li className="schedule-row" key={booking?.id ?? `${start}-${end}`}>
          <div className="time-cell">
            <strong>{start} <span className="time-dash">–</span> {end}</strong>
            <span>{duration} min</span>
          </div>
          <div className="meeting-cell">
            <span className={`state-mark ${booking ? 'occupied' : past ? 'past' : 'free'}`} aria-hidden="true" />
            <div><strong>{name}</strong><span>{booking ? 'Booked' : past ? 'Time has passed' : duration < 30 ? 'Less than 30 min' : 'Free time'}</span></div>
          </div>
          <div className="row-action">
            {booking
              ? <button className="small-button" onClick={() => onEdit(booking)} aria-label={`Edit ${name}, ${start}`}><Icon name="edit" /> Edit</button>
              : available
                ? <button className="small-button" onClick={() => onBook({ date, start, end: timeKey(Math.min(minutes(start)! + 60, minutes(end)!)) })} aria-label={`Book ${start} to ${end}`}><Icon name="plus" /> Book</button>
                : <span className="muted-dash" aria-label="No booking available">—</span>}
          </div>
        </li>;
      })}
    </ul>
  </>;
}

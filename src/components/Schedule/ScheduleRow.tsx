import s from './Schedule.module.scss';
import { MIN_DURATION } from '@model/constants';
import type { DialogState, Interval } from '@model/types';
import { ScheduleRowActions } from './ScheduleRowActions';
import { requireMinutes } from '@utils/time';

type RowProps = {
  slot: Interval;
  earliest: number;
  onBook: (slot: Interval) => void;
  onOpen: (state: DialogState) => void;
};

const describeSlot = ({ booking }: Interval, past: boolean, duration: number) => {
  if (booking)
    return {
      mark: 'occupied',
      name: booking.title || 'Booking',
      label: 'Booked',
      available: false,
    };
  if (past)
    return { mark: 'past', name: 'Unavailable', label: 'Time has passed', available: false };
  if (duration < MIN_DURATION)
    return {
      mark: 'free',
      name: 'Unavailable',
      label: `Less than ${MIN_DURATION} min`,
      available: false,
    };
  return { mark: 'free', name: 'Available', label: 'Free time', available: true };
};

export const ScheduleRow = ({ slot, earliest, onOpen, onBook }: RowProps) => {
  const { start, end } = slot;
  const startMinute = requireMinutes(start);
  const duration = requireMinutes(end) - startMinute;
  const past = startMinute < earliest;
  const { mark, name, label, available } = describeSlot(slot, past, duration);
  return (
    <li className={s.scheduleRow}>
      <div className={s.timeCell}>
        <strong>
          {start} <span className={s.timeDash}>–</span> {end}
        </strong>
        <span>{duration} min</span>
      </div>
      <div className={s.meetingCell}>
        <span className={`${s.stateMark} ${s[mark]}`} aria-hidden="true" />
        <div>
          <strong>{name}</strong>
          <span>{label}</span>
        </div>
      </div>
      <div className={s.rowAction}>
        <ScheduleRowActions
          slot={slot}
          available={available}
          past={past}
          onOpen={onOpen}
          onBook={onBook}
        />
      </div>
    </li>
  );
};

import { ScheduleRow } from './ScheduleRow';
import s from '@components/Schedule/Schedule.module.scss';
import { type DialogState, type Interval } from '@model/types';

type Props = {
  intervals: Interval[];
  earliest: number;
  onBook: (slot: Interval) => void;
  onOpen: (state: DialogState) => void;
};

export const Schedule = ({ intervals, earliest, onOpen, onBook }: Props) => {
  return (
    <>
      {!intervals.some((slot) => slot.booking) && (
        <p className={s.emptyNote}>No bookings for this day.</p>
      )}
      <div className={s.columnHead} aria-hidden="true">
        <span>Time</span>
        <span>Meeting</span>
        <span>Action</span>
      </div>
      <ul className={s.scheduleList} aria-label="Daily schedule">
        {intervals.map((slot) => (
          <ScheduleRow
            key={slot.booking?.id ?? `${slot.start}-${slot.end}`}
            slot={slot}
            earliest={earliest}
            onOpen={onOpen}
            onBook={onBook}
          />
        ))}
      </ul>
    </>
  );
};

import { ScheduleHeader } from './ScheduleHeader';
import { Button } from '@components/Button/Button';
import { DateToolbar } from '@components/DateToolbar/DateToolbar';
import { Schedule } from '@components/Schedule/Schedule';
import { MIN_DURATION } from '@model/constants';
import { LoadStatus, type DialogState, type Interval, type LoadState } from '@model/types';
import { formatDate, shiftDate } from '@utils/time';
import s from './SchedulePanel.module.scss';

type Props = {
  state: LoadState;
  date: string;
  now: Date;
  intervals: Interval[];
  earliest: number;
  hasAvailability: boolean;
  onDateChange: (date: string) => void;
  onRefresh: () => void;
  onOpen: (state: DialogState) => void;
  onBook: (slot: Interval) => void;
};

export const SchedulePanel = ({
  state,
  date,
  now,
  intervals,
  earliest,
  hasAvailability,
  onDateChange,
  onRefresh,
  onOpen,
  onBook,
}: Props) => {
  const isPast = date < formatDate(now);

  return (
    <section className={s.schedulePanel} aria-label="Meeting room A schedule">
      <ScheduleHeader />
      <DateToolbar date={date} onChange={onDateChange} />
      {state.status === LoadStatus.Loading && (
        <div className="panel-message" role="status">
          Loading schedule…
        </div>
      )}
      {state.status === LoadStatus.Error && (
        <div className="panel-message" role="alert">
          <p>Could not load the schedule. {state.message}</p>
          <Button onClick={onRefresh}>Retry</Button>
        </div>
      )}
      {state.status === LoadStatus.Ready && (
        <>
          {!hasAvailability && (
            <div className={s.availabilityNote}>
              <span>
                {isPast
                  ? 'This date is in the past.'
                  : `No ${MIN_DURATION}-minute booking slots remain for this day.`}
              </span>
              <Button onClick={() => onDateChange(isPast ? formatDate(now) : shiftDate(date, 1))}>
                {isPast ? 'Go to today' : 'View next day'}
              </Button>
            </div>
          )}
          <Schedule intervals={intervals} earliest={earliest} onOpen={onOpen} onBook={onBook} />
        </>
      )}
    </section>
  );
};

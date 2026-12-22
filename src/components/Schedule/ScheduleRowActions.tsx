import { Button } from '@components/Button/Button';
import { Icon } from '@components/Icon/Icon';
import { DialogMode, type DialogState, type Interval } from '@model/types';
import s from './Schedule.module.scss';

type Props = {
  slot: Interval;
  available: boolean;
  past: boolean;
  onBook: (slot: Interval) => void;
  onOpen: (state: DialogState) => void;
};

export const ScheduleRowActions = ({ slot, available, past, onBook, onOpen }: Props) => {
  const { booking, start, end } = slot;
  if (booking) {
    const label = `${booking.title || 'Booking'}, ${start}`;
    if (!past) {
      return (
        <Button
          className={s.smallButton}
          onClick={() => onOpen({ mode: DialogMode.Edit, booking })}
          aria-label={`Edit ${label}`}
        >
          <Icon name="edit" /> Edit
        </Button>
      );
    }
    return (
      <div className={s.pastActions}>
        <Button
          className={s.smallButton}
          onClick={() => onOpen({ mode: DialogMode.View, booking })}
          aria-label={`View ${label}`}
        >
          View
        </Button>
        <Button
          className={`${s.smallButton} ${s.deleteButton}`}
          onClick={() => onOpen({ mode: DialogMode.Delete, booking })}
          aria-label={`Delete ${label}`}
        >
          Delete
        </Button>
      </div>
    );
  }
  if (!available) {
    return (
      <span className={s.mutedDash} aria-hidden="true">
        —
      </span>
    );
  }
  return (
    <Button
      className={s.smallButton}
      onClick={() => onBook(slot)}
      aria-label={`Book ${start} to ${end}`}
    >
      <Icon name="plus" /> Book
    </Button>
  );
};

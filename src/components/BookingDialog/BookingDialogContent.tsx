import { Button } from '@components/Button/Button';
import type { Booking, BookingIssue } from '@model/types';
import type { RefObject } from 'react';
import { DeleteButton } from '@components/DeleteButton/DeleteButton';
import s from './BookingDialog.module.scss';

type DeleteProps = {
  booking: Booking;
  busy: boolean;
  error: BookingIssue | null;
  keep: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onDelete: (id: string) => void;
};

export const DeleteConfirmation = ({
  booking,
  busy,
  error,
  keep,
  onCancel,
  onDelete,
}: DeleteProps) => (
  <div>
    <p>Delete {booking.title ? `“${booking.title}”` : 'this booking'}? This cannot be undone.</p>
    {error && (
      <p className="field-error" role="alert">
        {error.message}
      </p>
    )}
    <div className="dialog-actions">
      <Button ref={keep} disabled={busy} onClick={onCancel}>
        Keep booking
      </Button>
      <Button className={s.danger} disabled={busy} onClick={() => onDelete(booking.id)}>
        {busy ? 'Deleting…' : 'Delete booking'}
      </Button>
    </div>
  </div>
);

type DetailsProps = {
  booking: Booking;
  busy: boolean;
  onRequestDelete: () => void;
  onClose: () => void;
};

export const BookingDetails = ({ booking, busy, onRequestDelete, onClose }: DetailsProps) => (
  <div>
    <dl className={s.bookingDetails}>
      <dt>Meeting name</dt>
      <dd>{booking.title || 'Booking'}</dd>
      <dt>Date</dt>
      <dd>{booking.date}</dd>
      <dt>Time</dt>
      <dd>
        {booking.start} – {booking.end}
      </dd>
    </dl>
    <p className="form-hint">Past bookings cannot be edited.</p>
    <div className="dialog-actions">
      <DeleteButton disabled={busy} onClick={onRequestDelete} />
      <Button onClick={onClose}>Close</Button>
    </div>
  </div>
);

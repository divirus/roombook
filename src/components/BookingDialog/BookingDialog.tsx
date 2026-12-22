import {
  DialogMode,
  type Booking,
  type BookingInput,
  type BookingIssue,
  type DialogState,
} from '@model/types';
import { BookingDetails, DeleteConfirmation } from '@components/BookingDialog/BookingDialogContent';
import { DeleteButton } from '@components/DeleteButton/DeleteButton';
import { Button } from '@components/Button/Button';
import s from '@components/BookingDialog/BookingDialog.module.scss';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { canEditBooking } from '@model/validation';
import { BookingForm } from '@components/BookingForm/BookingForm';
import { Icon } from '@components/Icon/Icon';

type Props = {
  state: DialogState;
  bookings: Booking[];
  busy: boolean;
  error: BookingIssue | null;
  clearError: () => void;
  onClose: () => void;
  onSave: (input: BookingInput) => void;
  onDelete: (id: string) => void;
  returnFocus: RefObject<HTMLElement | null>;
};

const titles = {
  [DialogMode.Create]: 'New booking',
  [DialogMode.Edit]: 'Edit booking',
  [DialogMode.View]: 'Booking details',
  [DialogMode.Delete]: 'Delete booking?',
};

export const BookingDialog = ({
  state,
  bookings,
  busy,
  error,
  clearError,
  onClose,
  onSave,
  onDelete,
  returnFocus,
}: Props) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const [confirm, setConfirm] = useState(false);
  const booking = state.mode === DialogMode.Create ? undefined : state.booking;
  const [input, setInput] = useState<BookingInput>(
    state.mode === DialogMode.Create ? state.initial : state.booking,
  );
  let mode = state.mode;
  if (confirm) mode = DialogMode.Delete;
  else if (state.mode === DialogMode.Edit && !canEditBooking(state.booking, new Date()))
    mode = DialogMode.View;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = returnFocus.current;
    element.showModal();
    return () => {
      element.close();
      if (trigger?.isConnected && !trigger.matches(':disabled')) trigger.focus();
      else document.getElementById('schedule-heading')?.focus();
    };
  }, [returnFocus]);

  useEffect(() => {
    if (mode === DialogMode.Delete) keep.current?.focus();
    else if (mode === DialogMode.View)
      dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    else dialog.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [mode]);

  const cancel = () => {
    if (busy) return;
    if (!confirm) return onClose();
    clearError();
    setConfirm(false);
  };

  const requestDelete = () => {
    clearError();
    setConfirm(true);
  };
  return (
    <dialog
      ref={dialog}
      className={`${s.bookingDialog} booking-dialog`}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
    >
      <div className={s.dialogHeading}>
        <h2 id="dialog-title">{titles[mode]}</h2>
        <Button className="icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}>
          <Icon name="close" />
        </Button>
      </div>
      {mode === DialogMode.Delete && booking && (
        <DeleteConfirmation
          booking={booking}
          busy={busy}
          error={error}
          keep={keep}
          onCancel={cancel}
          onDelete={onDelete}
        />
      )}
      {mode === DialogMode.View && booking && (
        <BookingDetails
          booking={booking}
          busy={busy}
          onRequestDelete={requestDelete}
          onClose={onClose}
        />
      )}
      {(mode === DialogMode.Edit || mode === DialogMode.Create) && (
        <BookingForm
          input={input}
          bookings={bookings}
          bookingId={booking?.id}
          busy={busy}
          error={error}
          onChange={(next) => {
            clearError();
            setInput(next);
          }}
          onSave={onSave}
          onClose={onClose}
        >
          {booking && <DeleteButton disabled={busy} onClick={requestDelete} />}
        </BookingForm>
      )}
    </dialog>
  );
};

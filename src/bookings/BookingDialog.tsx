import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { dateKey, earliestMinute, minutes, validateBooking, type Booking, type BookingInput } from './model';
import { Icon } from './Icons';

type Props = {
  initial: BookingInput;
  booking?: Booking;
  bookings: Booking[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: BookingInput) => void;
  onDelete: () => void;
  returnFocus: RefObject<HTMLElement | null>;
};

export function BookingDialog({ initial, booking, bookings, busy, error, onClose, onSave, onDelete, returnFocus }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState<BookingInput>(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const now = new Date();
  const pastBooking = !!booking && (booking.date < dateKey(now) ||
    (booking.date === dateKey(now) && (minutes(booking.start) ?? 0) < earliestMinute(booking.date, now)));

  useEffect(() => {
    const element = dialog.current!;
    const trigger = returnFocus.current;
    element.showModal();
    nameInput.current?.focus();
    return () => {
      element.close();
      if (trigger?.isConnected) trigger.focus();
      else document.getElementById('schedule-heading')?.focus();
    };
  }, [returnFocus]);

  useEffect(() => {
    if (confirm) confirmButton.current?.focus();
  }, [confirm]);

  function change(field: keyof BookingInput, value: string) {
    setInput(previous => ({ ...previous, [field]: value }));
    setProblem(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const issue = validateBooking(input, bookings, new Date(), booking?.id);
    setProblem(issue);
    if (!issue) onSave({ ...input, title: input.title?.trim() || undefined });
  }

  const fieldError = problem || error;
  return <dialog ref={dialog} className="booking-dialog" aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) { if (confirm) setConfirm(false); else onClose(); } }}>
    <div className="dialog-heading">
      <h2 id="dialog-title">{confirm ? 'Delete booking?' : booking ? 'Edit booking' : 'New booking'}</h2>
      <button className="icon-button" type="button" aria-label="Close dialog" disabled={busy} onClick={onClose}><Icon name="close" /></button>
    </div>
    {confirm ? <div>
      <p>Delete {booking?.title ? `“${booking.title}”` : 'this booking'}? This cannot be undone.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button disabled={busy} onClick={() => setConfirm(false)}>Keep booking</button>
        <button ref={confirmButton} className="danger" disabled={busy} onClick={onDelete}>{busy ? 'Deleting…' : 'Delete booking'}</button>
      </div>
    </div> : <form onSubmit={submit} noValidate>
      <label><span>Meeting name <span className="optional">(optional)</span></span>
        <input ref={nameInput} value={input.title ?? ''} maxLength={80} onChange={e => change('title', e.target.value)} disabled={busy || pastBooking} />
      </label>
      <label>Date
        <input type="date" value={input.date} onChange={e => change('date', e.target.value)} disabled={busy || pastBooking} />
      </label>
      <div className="time-fields">
        <label>Start time
          <input type="time" value={input.start} min="09:00" max="18:00" onChange={e => change('start', e.target.value)}
            aria-invalid={!!fieldError} aria-describedby={fieldError ? 'booking-error' : undefined} disabled={busy || pastBooking} />
        </label>
        <label>End time
          <input type="time" value={input.end} min="09:00" max="18:00" onChange={e => change('end', e.target.value)}
            aria-invalid={!!fieldError} aria-describedby={fieldError ? 'booking-error' : undefined} disabled={busy || pastBooking} />
        </label>
      </div>
      <p className="form-hint">Working hours 09:00–18:00. Duration 30–120 minutes.</p>
      {pastBooking && <p className="form-hint">Past bookings can be deleted.</p>}
      {fieldError && <p className="field-error" id="booking-error" role="alert">{fieldError}</p>}
      <div className="dialog-actions">
        {booking && <button type="button" className="delete-link" disabled={busy} onClick={() => setConfirm(true)}>Delete</button>}
        <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
        {!pastBooking && <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : booking ? 'Save changes' : 'Create booking'}</button>}
      </div>
    </form>}
  </dialog>;
}

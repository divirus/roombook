import { Button } from '@components/Button/Button';
import { OPEN, CLOSE, MIN_DURATION, MAX_DURATION, MAX_TITLE_LENGTH } from '@model/constants';
import { formatTime } from '@utils/time';
import s from '@components/BookingForm/BookingForm.module.scss';
import { useState, type FormEvent, type ReactNode } from 'react';
import { validateBooking } from '@model/validation';
import type { Booking, BookingInput, BookingIssue } from '@model/types';

type Props = {
  input: BookingInput;
  bookingId?: string;
  bookings: Booking[];
  busy: boolean;
  error: BookingIssue | null;
  onChange: (input: BookingInput) => void;
  onSave: (input: BookingInput) => void;
  onClose: () => void;
  children: ReactNode;
};

export const BookingForm = ({
  input,
  bookingId,
  bookings,
  busy,
  error,
  onChange,
  onSave,
  onClose,
  children,
}: Props) => {
  const [problem, setProblem] = useState<BookingIssue | null>(null);
  const issue = problem ?? error;
  const field = (name: keyof BookingInput) => {
    const time = name === 'start' || name === 'end';
    const invalid =
      issue?.kind === name || (time && (issue?.kind === 'time' || issue?.kind === 'conflict'));
    return {
      name,
      value: input[name] ?? '',
      disabled: busy,
      'aria-invalid': invalid,
      'aria-describedby': invalid ? 'booking-error' : time ? 'time-hint' : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setProblem(null);
        onChange({ ...input, [name]: event.target.value });
      },
    };
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const result = validateBooking(input, bookings, new Date(), bookingId);
    setProblem(result);
    if (result) {
      const name = result.kind === 'date' || result.kind === 'title' ? result.kind : 'start';
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
      return;
    }
    onSave({
      date: input.date,
      start: input.start,
      end: input.end,
      title: input.title?.trim() ?? '',
    });
  };
  return (
    <form onSubmit={submit} noValidate>
      <label>
        <span>
          Meeting name <span className={s.optional}>(optional)</span>
        </span>
        <input {...field('title')} maxLength={MAX_TITLE_LENGTH} />
      </label>
      <label>
        Date
        <input {...field('date')} type="date" required />
      </label>
      <div className={s.timeFields}>
        <label>
          Start time
          <input
            {...field('start')}
            type="time"
            min={formatTime(OPEN)}
            max={formatTime(CLOSE)}
            required
          />
        </label>
        <label>
          End time
          <input
            {...field('end')}
            type="time"
            min={formatTime(OPEN)}
            max={formatTime(CLOSE)}
            required
          />
        </label>
      </div>
      <p className="form-hint" id="time-hint">
        Working hours {formatTime(OPEN)}–{formatTime(CLOSE)}. Duration {MIN_DURATION}–{MAX_DURATION}{' '}
        minutes.
      </p>
      {issue && (
        <p className="field-error" id="booking-error" role="alert">
          {issue.message}
        </p>
      )}
      <div className="dialog-actions">
        {children}
        <Button type="button" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : bookingId ? 'Save changes' : 'Create booking'}
        </Button>
      </div>
    </form>
  );
};

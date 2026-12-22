import { Button } from '@components/Button/Button';
import s from '@components/DateToolbar/DateToolbar.module.scss';
import { formatDate, parseDate, shiftDate } from '@utils/time';
import { Icon } from '@components/Icon/Icon';

type Props = { date: string; onChange: (date: string) => void };

export const DateToolbar = ({ date, onChange }: Props) => {
  const formattedDate = parseDate(date)?.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <div className={s.dateToolbar}>
      <div className={s.dateNavigation}>
        <Button
          className="icon-button"
          aria-label="Previous day"
          onClick={() => onChange(shiftDate(date, -1))}
        >
          <Icon name="left" />
        </Button>
        <Button
          className="icon-button"
          aria-label="Next day"
          onClick={() => onChange(shiftDate(date, 1))}
        >
          <Icon name="right" />
        </Button>
      </div>
      <h3 aria-live="polite">{formattedDate}</h3>
      <div className={s.dateActions}>
        <Button onClick={() => onChange(formatDate(new Date()))}>Today</Button>
        <label className={s.datePicker}>
          <span className="sr-only">Pick date</span>
          <input
            type="date"
            value={date}
            onChange={(event) => {
              if (parseDate(event.target.value)) onChange(event.target.value);
            }}
          />
        </label>
      </div>
    </div>
  );
};

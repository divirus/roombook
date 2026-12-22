import { Icon } from '@components/Icon/Icon';
import { CLOSE, OPEN } from '@model/constants';
import { formatTime } from '@utils/time';
import s from './SchedulePanel.module.scss';

export const ScheduleHeader = () => (
  <div className={s.roomHeader}>
    <div className={s.roomIdentity}>
      <span className={s.roomIcon}>
        <Icon name="room" />
      </span>
      <div>
        <h2>Meeting room A</h2>
        <p>Daily schedule</p>
      </div>
    </div>
    <div className={s.hours}>
      <Icon name="clock" />{' '}
      <span>
        {formatTime(OPEN)} – {formatTime(CLOSE)}
      </span>
    </div>
  </div>
);

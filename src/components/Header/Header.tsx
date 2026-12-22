import { Icon } from '@components/Icon/Icon';
import s from './Header.module.scss';

export const Header = ({ offset }: { offset: string }) => (
  <header className={s.topbar}>
    <div className={s.topbarInner}>
      <div className={s.brand}>
        <span className={s.brandIcon}>
          <Icon name="room" />
        </span>
        <span>RoomBook</span>
      </div>
      <div className={s.localTime}>
        <Icon name="clock" />{' '}
        <span title="Browser time zone offset">
          UTC{offset} / GMT{offset}
        </span>
      </div>
    </div>
  </header>
);

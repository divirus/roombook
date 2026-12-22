import check from '@assets/icons/check.svg';
import clock from '@assets/icons/clock.svg';
import close from '@assets/icons/close.svg';
import edit from '@assets/icons/edit.svg';
import left from '@assets/icons/left.svg';
import plus from '@assets/icons/plus.svg';
import right from '@assets/icons/right.svg';
import room from '@assets/icons/room.svg';
import s from '@components/Icon/Icon.module.scss';

const icons = { check, clock, close, edit, left, plus, right, room };

type IconProps = { name: keyof typeof icons };

export const Icon = ({ name }: IconProps) => (
  <span
    className={s.icon + ' icon'}
    aria-hidden="true"
    style={{ maskImage: `url("${icons[name]}")` }}
  />
);

import { Button } from '@components/Button/Button';
import s from './DeleteButton.module.scss';

type Props = {
  disabled: boolean;
  onClick: () => void;
};

export const DeleteButton = ({ disabled, onClick }: Props) => (
  <Button type="button" className={s.deleteLink} disabled={disabled} onClick={onClick}>
    Delete
  </Button>
);

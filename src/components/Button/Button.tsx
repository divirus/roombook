import type { ComponentPropsWithRef } from 'react';

type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'danger';
};

export const Button = ({ variant, className = '', type = 'button', ...props }: ButtonProps) => (
  <button {...props} type={type} className={[variant, className].filter(Boolean).join(' ')} />
);

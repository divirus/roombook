import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;
export function Icon({ name, ...props }: IconProps & { name: 'room' | 'calendar' | 'clock' | 'left' | 'right' | 'plus' | 'close' | 'check' | 'edit' }) {
  const paths = {
    room: <><path d="M4 20h16M6 20V5l10-2v17M16 6h3v14" /><path d="M12 12h.01" strokeWidth="3" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    left: <path d="m15 18-6-6 6-6" />,
    right: <path d="m9 18 6-6-6-6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <path d="m5 12 4 4L19 6" />,
    edit: <><path d="m14 5 5 5M4 20l5-1 11-11a2 2 0 0 0-5-5L4 14z" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

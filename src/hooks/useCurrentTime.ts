import { useEffect, useState } from 'react';
import { CLOCK_REFRESH_MS } from '@model/constants';

export const useCurrentTime = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, CLOCK_REFRESH_MS);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
    };
  }, []);

  return [now, setNow] as const;
};

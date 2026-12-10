import { useEffect, useState } from 'react';
import type { Orientation } from '../components/tactics/TacticsBoard';

const QUERY = '(min-aspect-ratio: 1/1)';

/** 'landscape' when the window is at least as wide as it is tall. Matches the CSS in OffsideScreens.css. */
export function useOrientation(): Orientation {
  const get = (): Orientation => (window.matchMedia?.(QUERY).matches ? 'landscape' : 'portrait');
  const [o, setO] = useState<Orientation>(get);
  useEffect(() => {
    const mq = window.matchMedia?.(QUERY);
    if (!mq) return;
    const on = () => setO(get());
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return o;
}

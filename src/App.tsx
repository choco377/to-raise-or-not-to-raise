import { useEffect, useRef, useState } from 'react';
import { FIRST_SCREEN, SCREENS, type ScreenId } from './screens';

/**
 * App holds which screen is showing. That is the whole "engine" for now.
 * Story/branching state can live here later and be passed down as props.
 */
export default function App() {
  const [screen, setScreen] = useState<ScreenId>(FIRST_SCREEN);
  const frameRef = useRef<HTMLDivElement>(null);
  const hasNavigated = useRef(false);

  const goTo = (next: ScreenId) => {
    hasNavigated.current = true;
    setScreen(next);
  };

  // After moving between screens, put keyboard / screen-reader focus on the
  // new screen's heading so the user lands at the top of the new content.
  useEffect(() => {
    if (!hasNavigated.current) return;
    window.scrollTo(0, 0);
    frameRef.current?.querySelector<HTMLElement>('[data-screen-heading]')?.focus();
  }, [screen]);

  const Screen = SCREENS[screen];

  return (
    <div className="screen-frame" ref={frameRef} key={screen}>
      <Screen goTo={goTo} />
    </div>
  );
}

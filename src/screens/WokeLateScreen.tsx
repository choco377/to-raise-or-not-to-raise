import { useEffect, useRef, useState, type CSSProperties } from 'react';
import BackToTitle from '../components/BackToTitle';
import SoundToggle from '../components/SoundToggle';
import BedroomBackdrop from '../components/bedroom/BedroomBackdrop';
import LockScreen from '../components/bedroom/LockScreen';
import { useTimers } from '../hooks/useTimers';
import { wokeLate as content } from '../story/scenes/morning';
import { MORNING_TIMING } from '../story/scenes/morning.timing';
import type { ScreenProps } from './types';
import './WokeLateScreen.css';

const T = MORNING_TIMING.wokeLate;

/**
 * Branch 1, a dead end: the same bedroom in daylight, a sleepy blur that clears,
 * the phone's lock screen (9:30 AM, a text, missed calls, missed alarms),
 * then "Just one more video, you said." and "Try again".
 *
 * waking → phone → message → retry
 */
type Phase = 'waking' | 'phone' | 'message' | 'retry';

export default function WokeLateScreen({ goTo, updateGame }: ScreenProps) {
  const schedule = useTimers();
  const [phase, setPhase] = useState<Phase>('waking');
  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const messageAt = T.phoneAt + T.phoneRise + T.readPhone;
    schedule(() => setPhase('phone'), T.phoneAt);
    schedule(() => setPhase('message'), messageAt);
    schedule(() => setPhase('retry'), messageAt + T.tryAgainAfter);
  }, [schedule]);

  useEffect(() => {
    if (phase === 'retry') retryRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // Back to the start of the night: clear the bedtime choice; the night scene
  // starts fresh because App remounts it.
  const tryAgain = () => {
    updateGame({ nightBefore: null });
    goTo('night-before');
  };

  const showPhone = phase !== 'waking';
  const showMessage = phase === 'message' || phase === 'retry';

  const vars = {
    '--fade-in-ms': `${T.fadeIn}ms`,
    '--blur-ms': `${T.blurClear}ms`,
    '--rise-ms': `${T.phoneRise}ms`,
    '--text-fade-ms': `${T.messageFade}ms`,
  } as CSSProperties;

  return (
    <main className="scene scene--light late" data-phase={phase} style={vars}>
      <div className="late__room">
        <BedroomBackdrop time="day" />
      </div>
      <div className="late__scrim" aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="sound-toggle--corner" />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="late__layout">
        <div className="late__phone-slot">
          <div className="late__phone" data-visible={showPhone || undefined} aria-hidden={!showPhone}>
            <LockScreen time={content.lockScreen.time} notifications={content.lockScreen.notifications} />
          </div>
        </div>

        <div className="late__below">
          <p className="scene__text late__message" aria-live="polite" data-visible={showMessage || undefined}>
            {showMessage ? content.message : ''}
          </p>
          <button
            ref={retryRef}
            type="button"
            className="hand-button hand-button--primary scene__reveal late__retry"
            data-visible={phase === 'retry' || undefined}
            onClick={tryAgain}
          >
            {content.tryAgain}
          </button>
        </div>
      </div>

      <div className="scene__fade-in" aria-hidden="true" />
    </main>
  );
}

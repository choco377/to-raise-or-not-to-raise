import { useEffect, useState, type CSSProperties } from 'react';
import BackToTitle from '../components/BackToTitle';
import { useTimers } from '../hooks/useTimers';
import { MORNING_TIMING } from '../story/scenes/morning.timing';
import { nextMorning as content } from '../story/scenes/nextMorning';
import type { ScreenId, ScreenProps } from './types';
import './NextMorningScreen.css';

const T = MORNING_TIMING.card;

/**
 * "The next morning…" on black, then on to the branch the bedtime choice leads to:
 *   'scroll' → waking up late      'sleep' → the soccer field
 */
export default function NextMorningScreen({ goTo, game }: ScreenProps) {
  const schedule = useTimers();
  const [phase, setPhase] = useState<'start' | 'in' | 'out'>('start');
  const next: ScreenId = game.nightBefore === 'scroll' ? 'woke-late' : game.nightBefore === 'sleep' ? 'field' : 'title';

  useEffect(() => {
    schedule(() => setPhase('in'), 30); // next frame, so the fade-in transition runs
    schedule(() => setPhase('out'), T.fadeIn + T.hold);
    schedule(() => goTo(next), T.fadeIn + T.hold + T.fadeOut);
  }, [schedule]); // runs once; `next` and `goTo` are fixed for this visit

  const vars = { '--card-in-ms': `${T.fadeIn}ms`, '--card-out-ms': `${T.fadeOut}ms` } as CSSProperties;

  return (
    <main className="scene scene--dark title-card" data-phase={phase} data-night-before={game.nightBefore ?? 'none'} style={vars}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="title-card__text" data-screen-heading tabIndex={-1}>
        {content.text}
      </h1>
    </main>
  );
}

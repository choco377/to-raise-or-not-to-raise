import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import MatchView from '../components/match/MatchView';
import { cameraAt, lensFor } from '../components/match/camera';
import { offsideAtPass } from '../components/match/world';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { MATCH1_SETTINGS, T, match1 as content } from '../story/scenes/match1';
import type { ScreenProps } from './types';
import './MatchScreen.css';

type Decision = 'raise' | 'down';
interface Choice {
  kind: Decision;
  at: number; // scene time
  timedOut: boolean;
}
type Outcome = { kind: 'stopped' | 'goal'; at: number };

/** How long after the flag goes up the referee whistles (scene ms), and how quickly play then stops (real ms). */
const WHISTLE_AFTER = 300;
const STOP_EASE_MS = 320;

/**
 * The first match decision: a through ball seen from the touchline, in real time.
 * One scene clock drives the players, the ball, the camera and the decision
 * window. It doesn't advance while the tab is hidden.
 */
export default function MatchScreen({ goTo, updateGame }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  const [t, setT] = useState(0);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const call = useMemo(() => offsideAtPass(), []);
  const live = useRef({ t: 0, choice: null as Choice | null, outcome: null as Outcome | null, stopping: 0 });
  const windowMs = MATCH1_SETTINGS.decisionWindowMs;
  const save = useRef(updateGame);
  save.current = updateGame;

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const lens = useMemo(() => lensFor(size.W, size.H, reducedMotion), [size, reducedMotion]);

  const decide = useCallback((kind: Decision, timedOut = false) => {
    const L = live.current;
    if (L.choice || L.t < T.pass) return; // locked after the first choice; nothing before the pass
    L.choice = { kind, at: L.t, timedOut };
    setChoice(L.choice);
  }, []);

  // the scene clock
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const onVisibility = () => {
      last = null; // don't count the time the tab was hidden
    };
    document.addEventListener('visibilitychange', onVisibility);
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (document.hidden) {
        last = null;
        return;
      }
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      const L = live.current;

      // after the whistle, play slows smoothly to a stop
      let rate = 1;
      if (L.outcome?.kind === 'stopped' && L.t >= L.outcome.at + WHISTLE_AFTER) {
        L.stopping += dt;
        rate = Math.exp(-L.stopping / STOP_EASE_MS);
        if (rate < 0.01) rate = 0;
      }
      L.t = Math.min(T.end, L.t + dt * rate);

      // time's up: the flag stays down
      if (!L.choice && L.t >= T.pass + windowMs) {
        L.choice = { kind: 'down', at: L.t, timedOut: true };
        setChoice(L.choice);
      }
      // the result plays out once the receiver has become involved (touched the ball)
      if (L.choice && !L.outcome && L.t >= Math.max(L.choice.at, T.touch)) {
        const raise = L.choice.kind === 'raise';
        L.outcome = { kind: raise ? 'stopped' : 'goal', at: L.t };
        setOutcome(L.outcome);
        save.current({
          match1: {
            decision: L.choice.kind,
            timedOut: L.choice.timedOut,
            correct: raise === call.offside,
            score: raise ? { red: 0, blue: 0 } : { red: 1, blue: 0 },
          },
        });
      }
      setT(L.t);
      if (rate === 0 || (L.t >= T.end && L.outcome)) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [call.offside, windowMs]);

  // keyboard: ↑ / R raises the flag, ↓ / K keeps it down
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'r') {
        e.preventDefault();
        decide('raise');
      } else if (k === 'arrowdown' || k === 'k') {
        e.preventDefault();
        decide('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide]);

  const cam = cameraAt(t, reducedMotion);
  const enabled = t >= T.pass && !choice;
  const remaining = Math.max(0, Math.min(1, (T.pass + windowMs - t) / windowMs));
  const flagUp = outcome?.kind === 'stopped';
  const whistle = flagUp && t >= outcome.at + WHISTLE_AFTER;
  const scored = outcome?.kind === 'goal' && t >= T.goal;
  const score = scored ? { red: 1, blue: 0 } : { red: 0, blue: 0 };
  const phase = t < T.playStart ? 'establish' : t < T.pass ? 'build-up' : !outcome ? 'deciding' : 'outcome';

  return (
    <main
      className="scene match"
      data-phase={phase}
      data-t={Math.round(t)}
      data-enabled={enabled || undefined}
      data-choice={choice?.kind}
      data-timed-out={choice?.timedOut || undefined}
      data-outcome={outcome?.kind}
      data-whistle={whistle || undefined}
      data-score={`${score.red}-${score.blue}`}
      data-correct={outcome ? String((choice?.kind === 'raise') === call.offside) : undefined}
    >
      <div className="match__stage">
        <MatchView lens={lens} cam={cam} t={t} whistle={whistle} scored={scored} />
      </div>

      {/* your own flag, rising into view */}
      <div className="match__flag" data-up={flagUp || undefined} aria-hidden="true">
        <RefereeFlag decorative />
      </div>

      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="match__score" aria-label={`Score: ${content.teams.red} ${score.red}, ${content.teams.blue} ${score.blue}`}>
        <span className="match__team match__team--red">{content.teams.red}</span>
        <span className="match__goals" data-scored={scored || undefined}>
          {score.red} – {score.blue}
        </span>
        <span className="match__team match__team--blue">{content.teams.blue}</span>
      </div>

      <p className="match__instruction" data-visible={t < T.playStart + 400 || undefined}>
        {content.instruction}
      </p>

      <div className="match__decide" data-hidden={outcome ? true : undefined}>
        <div className="match__timer" aria-hidden="true" data-running={enabled || undefined}>
          <span style={{ transform: `scaleX(${enabled ? remaining : t < T.pass ? 1 : 0})` }} />
        </div>
        <div className="match__buttons">
          <button
            type="button"
            className={`hand-button match__call${choice?.kind === 'raise' ? ' match__call--chosen' : ''}`}
            disabled={!enabled}
            aria-pressed={choice ? choice.kind === 'raise' : undefined}
            aria-keyshortcuts="ArrowUp R"
            onClick={() => decide('raise')}
          >
            {content.raise} <kbd>{content.raiseKey}</kbd>
          </button>
          <button
            type="button"
            className={`hand-button match__call${choice?.kind === 'down' ? ' match__call--chosen' : ''}`}
            disabled={!enabled}
            aria-pressed={choice ? choice.kind === 'down' : undefined}
            aria-keyshortcuts="ArrowDown K"
            onClick={() => decide('down')}
          >
            {content.keepDown} <kbd>{content.keepDownKey}</kbd>
          </button>
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {whistle ? content.stopped : scored ? content.goal : ''}
      </p>
    </main>
  );
}

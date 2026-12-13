import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import SoundToggle from '../components/SoundToggle';
import type { Look } from '../components/match/MatchView';
import { SceneSound } from '../audio/sound';
import { nightBefore } from '../story/scenes/nightBefore';
import type { Mover } from '../story/scenes/match1';
import RefereeFlag from '../components/RefereeFlag';
import MatchView from '../components/match/MatchView';
import { cameraAt, lensFor, shotView } from '../components/match/camera';
import { liveBallAt, offsideAtPass, shotBallAt, shotBallHeightAt } from '../components/match/world';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { GOAL_AT, GOAL_SHOT, LIVE_MOVERS, MATCH1_SETTINGS, STOP_SHOT, T, WHISTLE_AT, match1 as content } from '../story/scenes/match1';
import type { ScreenProps } from './types';
import './MatchScreen.css';

type Decision = 'raise' | 'down';
interface Choice {
  kind: Decision;
  at: number; // live scene time
  timedOut: boolean;
}
type Outcome = { kind: 'stopped' | 'goal'; at: number };
/** live: the playable part (and the short beat after it); out: dipping to black; shot: the cutscene. */
type Mode = 'live' | 'out' | 'shot';
const consequenceText = nightBefore.consequence;

/** With the flag down (or time up), the short beat before the cut (real ms). */
const DOWN_BEAT_MS = 350;

/**
 * The first match decision: a through ball seen from the touchline, in real time.
 * One clock drives the live play (players, ball, camera, decision window); once
 * your call is locked in and the receiver has played the ball, the view dips to
 * black and a separate cutscene shows what follows. The clock doesn't advance
 * while the tab is hidden.
 */
export default function MatchScreen({ goTo, updateGame }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  const [frame, setFrame] = useState({ t: 0, s: 0, mode: 'live' as Mode, fade: 0 });
  const [choice, setChoice] = useState<Choice | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const call = useMemo(() => offsideAtPass(), []);
  const live = useRef({ t: 0, s: 0, mode: 'live' as Mode, after: 0, cut: 0, choice: null as Choice | null, outcome: null as Outcome | null });
  const { decisionWindowMs: windowMs, cutFadeMs, flagHoldMs, consequenceAt, consequenceHoldMs, exitFadeMs } = MATCH1_SETTINGS;
  const save = useRef(updateGame);
  save.current = updateGame;
  const next = useRef(goTo);
  next.current = goTo;
  const sound = useRef<SceneSound | null>(null);

  // the crowd in the stands throughout; the whistle and the goal in the cutscene
  useEffect(() => {
    const s = new SceneSound();
    sound.current = s;
    s.startCrowd(0.55);
    return () => {
      s.dispose();
      sound.current = null;
    };
  }, []);

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const lens = useMemo(() => lensFor(size.W, size.H, reducedMotion), [size, reducedMotion]);

  const decide = useCallback((kind: Decision, timedOut = false) => {
    const L = live.current;
    if (L.choice || L.t < T.pass || L.mode !== 'live') return; // locked after the first choice; nothing before the pass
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
      let fade = 0;

      if (L.mode === 'live') {
        L.t = Math.min(T.end, L.t + dt);
        // time's up: the flag stays down
        if (!L.choice && L.t >= T.pass + windowMs) {
          L.choice = { kind: 'down', at: L.t, timedOut: true };
          setChoice(L.choice);
        }
        // the call takes effect once the receiver has become involved (played the ball)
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
        // then, after a beat (your raised flag, or play simply going on), cut away
        if (L.outcome) {
          L.after += dt;
          if (L.after >= (L.outcome.kind === 'stopped' ? flagHoldMs : DOWN_BEAT_MS)) {
            L.mode = 'out';
            L.cut = 0;
          }
        }
      } else if (L.mode === 'out') {
        L.cut += dt;
        fade = Math.min(1, L.cut / cutFadeMs);
        if (L.cut >= cutFadeMs) {
          L.mode = 'shot';
          L.cut = 0;
          L.s = 0;
        }
      } else {
        L.cut += dt;
        fade = Math.max(0, 1 - L.cut / cutFadeMs);
        const goal = L.outcome?.kind === 'goal';
        const prevS = L.s;
        L.s += dt;
        // sound: the whistle stopping play, or the crowd as the ball goes in
        if (!goal && prevS < WHISTLE_AT && L.s >= WHISTLE_AT) sound.current?.whistle('long');
        if (goal && prevS < GOAL_AT && L.s >= GOAL_AT) sound.current?.cheer();
        // "This action will have consequences…" over the cutscene, then on to the touchline
        const leaveAt = consequenceAt[goal ? 'goal' : 'stop'] + consequenceHoldMs;
        if (L.s >= leaveAt) {
          fade = Math.min(1, (L.s - leaveAt) / exitFadeMs);
          if (L.s >= leaveAt + exitFadeMs + 120) {
            cancelAnimationFrame(raf);
            next.current('confrontation');
            return;
          }
        }
      }
      setFrame({ t: L.t, s: L.s, mode: L.mode, fade });
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [call.offside, windowMs, cutFadeMs, flagHoldMs, consequenceAt, consequenceHoldMs, exitFadeMs]);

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

  const { t, s: st, mode, fade } = frame;
  const inShot = mode === 'shot';
  const shot = outcome?.kind === 'goal' ? GOAL_SHOT : STOP_SHOT;
  const enabled = mode === 'live' && t >= T.pass && !choice;
  const remaining = Math.max(0, Math.min(1, (T.pass + windowMs - t) / windowMs));
  const flagUp = outcome?.kind === 'stopped';
  const whistle = inShot && outcome?.kind === 'stopped' && st >= WHISTLE_AT;
  const scored = inShot && outcome?.kind === 'goal' && st >= GOAL_AT;
  const score = scored ? { red: 1, blue: 0 } : { red: 0, blue: 0 };
  const kindKey = outcome?.kind === 'goal' ? 'goal' : 'stop';
  const consequenceShown = inShot && st >= consequenceAt[kindKey];
  const leaving = inShot && st >= consequenceAt[kindKey] + consequenceHoldMs;
  const phase = leaving ? 'exit' : inShot ? 'cutscene' : mode === 'out' ? 'cut' : t < T.playStart ? 'establish' : t < T.pass ? 'build-up' : !outcome ? 'deciding' : 'outcome';
  // the people react a little in the cutscene (no faces yet)
  const cutLooks = (m: Mover, s: number): Look | undefined => {
    if (outcome?.kind === 'goal') {
      if (m.id === 'receiver' && s >= GOAL_AT) return { arms: 'cheer', bob: 0.8 };
      if (m.id === 'defender' && s >= GOAL_AT + 250) return { arms: 'appeal' };
      if (m.id === 'keeper' && s >= GOAL_AT + 450) return { arms: 'headHands' };
    } else if (m.id === 'receiver' && s >= 1700) return { arms: 'palms' };
    return undefined;
  };

  let view;
  if (inShot) {
    const v = shotView(size.W, size.H, shot);
    view = <MatchView lens={v.lens} cam={v.cam} t={st} movers={shot.movers} ball={shotBallAt(shot, st)} ballHeight={shotBallHeightAt(shot, st)} showGoal={shot.showGoal} whistle={whistle} scored={scored} looks={cutLooks} />;
  } else {
    view = <MatchView lens={lens} cam={cameraAt(t, reducedMotion)} t={t} movers={LIVE_MOVERS} ball={liveBallAt(t)} showGoal={false} whistle={false} scored={false} />;
  }

  return (
    <main
      className="scene match"
      data-phase={phase}
      data-mode={inShot ? 'cutscene' : 'live'}
      data-shot={inShot ? (outcome?.kind === 'goal' ? 'goal' : 'stop') : undefined}
      data-t={Math.round(t)}
      data-s={inShot ? Math.round(st) : undefined}
      data-enabled={enabled || undefined}
      data-choice={choice?.kind}
      data-timed-out={choice?.timedOut || undefined}
      data-outcome={outcome?.kind}
      data-whistle={whistle || undefined}
      data-score={`${score.red}-${score.blue}`}
      data-correct={outcome ? String((choice?.kind === 'raise') === call.offside) : undefined}
    >
      <div className="match__stage">{view}</div>

      {/* the dip to black between the live play and the cutscene */}
      <div className="match__cut" style={{ opacity: fade }} aria-hidden="true" />

      {/* over the ongoing cutscene, as in the bedroom */}
      <p className="match__consequence" aria-live="polite" data-visible={consequenceShown || undefined}>
        {consequenceShown ? consequenceText : ''}
      </p>

      {/* your own flag, rising into view (above the dip, so it stays raised through the cut) */}
      <div className="match__flag" data-up={flagUp || undefined} aria-hidden="true">
        <RefereeFlag decorative />
      </div>

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="match__sound" />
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

      <p className="match__instruction" data-visible={(mode === 'live' && t < T.playStart + 400) || undefined}>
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

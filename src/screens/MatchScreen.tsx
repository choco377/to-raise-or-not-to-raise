import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import SoundToggle from '../components/SoundToggle';
import RefereeFlag from '../components/RefereeFlag';
import MatchView, { type Look } from '../components/match/MatchView';
import { cameraAt, lensFor, shotView } from '../components/match/camera';
import { liveBallAt, offsideAtPass, shotBallAt, shotBallHeightAt } from '../components/match/world';
import { SceneSound } from '../audio/sound';
import { playSfx } from '../audio/uiSounds';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { nightBefore } from '../story/scenes/nightBefore';
import { FLAG_UP_AT, GOAL_AT, GOAL_SHOT, LIVE_MOVERS, MATCH1_SETTINGS, STOP_SHOT, T, WHISTLE_AT, match1 as content, type Mover } from '../story/scenes/match1';
import type { ScreenProps } from './types';
import './MatchScreen.css';

type Decision = 'raise' | 'down';
interface Choice {
  kind: Decision;
  at: number; // live scene time
  timedOut: boolean;
}
/**
 * live: the playable part. hold: your call is locked and the frame holds while your
 * decision, then "This action will have consequences…", show. out: dipping to black.
 * shot: the outcome cutscene (and, at its end, the fade to the touchline).
 */
type Mode = 'live' | 'hold' | 'out' | 'shot';
const consequenceText = nightBefore.consequence;

interface Live {
  t: number;
  s: number;
  mode: Mode;
  timer: number; // real ms in the current message / dip
  choice: Choice | null;
}

/**
 * The first match decision: a through ball seen from the touchline, in real time.
 * One clock drives the live play (players, ball, camera, decision window). The moment
 * you decide (or time runs out), the call is locked, the frame holds and "This action
 * will have consequences…" appears; then a separate cutscene shows what follows, and
 * the view fades to the touchline. The clock doesn't advance while the tab is hidden.
 */
export default function MatchScreen({ goTo, updateGame, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  const call = useMemo(() => offsideAtPass(), []);
  const { decisionWindowMs: windowMs, decision: D, cutFadeMs, exitFadeMs } = MATCH1_SETTINGS;
  // the decision sequence, as times from the moment you decide
  const seq = useMemo(() => {
    const confirmOut = D.confirmMs;
    const messageIn = confirmOut + D.confirmFadeMs + D.pauseMs;
    const messageOut = messageIn + D.messageMs;
    return { confirmOut, messageIn, messageOut, end: messageOut + D.messageFadeMs };
  }, [D]);
  // (admin panel) start straight at the decision, or in one of the cutscenes
  const initial = useMemo<Live>(() => {
    if (start === 'stop' || start === 'goal') return { t: T.touch, s: 0, mode: 'shot', timer: cutFadeMs, choice: { kind: start === 'stop' ? 'raise' : 'down', at: T.touch, timedOut: false } };
    if (start === 'message-raise' || start === 'message-down') return { t: T.pass + 900, s: 0, mode: 'live', timer: 0, choice: null };
    return { t: 0, s: 0, mode: 'live', timer: 0, choice: null };
  }, [start, cutFadeMs]);
  const live = useRef<Live>({ ...initial });
  const [frame, setFrame] = useState({ t: initial.t, s: 0, mode: initial.mode, fade: 0, hold: 0 });
  const [choice, setChoice] = useState<Choice | null>(initial.choice);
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

  /** Lock the call: hide the buttons, hold the frame, show the message. */
  const decide = useCallback(
    (kind: Decision, timedOut = false) => {
      const L = live.current;
      if (L.choice || L.t < T.pass || L.mode !== 'live') return; // locked after the first choice; nothing before the pass
      L.choice = { kind, at: L.t, timedOut };
      L.mode = 'hold';
      L.timer = 0;
      setChoice(L.choice);
      playSfx('decision'); // the same weighty sound for either call
      const raise = kind === 'raise';
      save.current({
        match1: { decision: kind, timedOut, correct: raise === call.offside, score: raise ? { red: 0, blue: 0 } : { red: 1, blue: 0 } },
      });
    },
    [call.offside],
  );

  // (admin panel) "Consequences message": make the call on arrival
  useEffect(() => {
    if (start === 'message-raise') decide('raise');
    if (start === 'message-down') decide('down');
  }, [start, decide]);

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
        if (!L.choice && L.t >= T.pass + windowMs) decide('down', true);
      } else if (L.mode === 'hold') {
        // the frame holds while your decision, then the consequences message, show
        const before = L.timer;
        L.timer += dt;
        if (before < seq.messageIn && L.timer >= seq.messageIn) playSfx('consequence');
        if (L.timer >= seq.end) {
          L.mode = 'out';
          L.timer = 0;
        }
      } else if (L.mode === 'out') {
        L.timer += dt;
        fade = Math.min(1, L.timer / cutFadeMs);
        if (L.timer >= cutFadeMs) {
          L.mode = 'shot';
          L.timer = 0;
          L.s = 0;
        }
      } else {
        L.timer += dt;
        fade = Math.max(0, 1 - L.timer / cutFadeMs);
        const goal = L.choice?.kind === 'down';
        const shot = goal ? GOAL_SHOT : STOP_SHOT;
        const prevS = L.s;
        L.s += dt;
        // sound: the whistle stopping play, or the crowd as the ball goes in
        if (!goal && prevS < WHISTLE_AT && L.s >= WHISTLE_AT) sound.current?.whistle('long');
        if (goal && prevS < GOAL_AT && L.s >= GOAL_AT) sound.current?.cheer();
        // then fade to the touchline
        if (L.s >= shot.duration) {
          fade = Math.min(1, (L.s - shot.duration) / exitFadeMs);
          if (L.s >= shot.duration + exitFadeMs + 120) {
            cancelAnimationFrame(raf);
            next.current('confrontation');
            return;
          }
        }
      }
      setFrame({ t: L.t, s: L.s, mode: L.mode, fade, hold: L.mode === 'hold' ? L.timer : 0 });
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [decide, windowMs, seq, cutFadeMs, exitFadeMs]);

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

  const { t, s: st, mode, fade, hold } = frame;
  const inHold = mode === 'hold';
  const confirmShown = inHold && hold < seq.confirmOut;
  const messageShown = inHold && hold >= seq.messageIn && hold < seq.messageOut;
  const veilShown = inHold && hold < seq.messageOut;
  const remainingAtCall = choice ? Math.max(0, Math.min(1, (T.pass + windowMs - choice.at) / windowMs)) : 1;
  const inShot = mode === 'shot';
  const goal = choice?.kind === 'down';
  const shot = goal ? GOAL_SHOT : STOP_SHOT;
  const enabled = mode === 'live' && t >= T.pass && !choice;
  const remaining = Math.max(0, Math.min(1, (T.pass + windowMs - t) / windowMs));
  const outcome = inShot ? (goal ? 'goal' : 'stopped') : undefined;
  const flagUp = inShot && !goal && st >= FLAG_UP_AT;
  const whistle = inShot && !goal && st >= WHISTLE_AT;
  const scored = inShot && goal && st >= GOAL_AT;
  const score = scored ? { red: 1, blue: 0 } : { red: 0, blue: 0 };
  const leaving = inShot && st >= shot.duration;
  const phase = leaving ? 'exit' : inShot ? 'cutscene' : mode === 'out' ? 'cut' : inHold ? (hold < seq.confirmOut + D.confirmFadeMs ? 'confirm' : 'message') : t < T.playStart ? 'establish' : t < T.pass ? 'build-up' : 'deciding';
  // the people react a little in the cutscene (no faces yet)
  const cutLooks = (m: Mover, s: number): Look | undefined => {
    if (goal) {
      if (m.id === 'receiver' && s >= GOAL_AT) return { arms: 'cheer', bob: 0.8 };
      if (m.id === 'defender' && s >= GOAL_AT + 250) return { arms: 'appeal' };
      if (m.id === 'keeper' && s >= GOAL_AT + 450) return { arms: 'headHands' };
    } else if (m.id === 'receiver' && s >= 2200) return { arms: 'palms' };
    return undefined;
  };

  let view;
  if (inShot) {
    const v = shotView(size.W, size.H, shot);
    view = <MatchView lens={v.lens} cam={v.cam} t={st} movers={shot.movers} ball={shotBallAt(shot, st)} ballHeight={shotBallHeightAt(shot, st)} showGoal={shot.showGoal} whistle={whistle} scored={scored} looks={cutLooks} />;
  } else {
    view = <MatchView lens={lens} cam={cameraAt(t, reducedMotion)} t={t} movers={LIVE_MOVERS} ball={liveBallAt(t)} showGoal whistle={false} scored={false} />;
  }

  return (
    <main
      className="scene match"
      data-phase={phase}
      data-mode={inShot ? 'cutscene' : 'live'}
      data-shot={inShot ? (goal ? 'goal' : 'stop') : undefined}
      data-t={Math.round(t)}
      data-s={inShot ? Math.round(st) : undefined}
      data-enabled={enabled || undefined}
      data-choice={choice?.kind}
      data-timed-out={choice?.timedOut || undefined}
      data-outcome={outcome}
      data-flag={flagUp || undefined}
      data-whistle={whistle || undefined}
      data-score={`${score.red}-${score.blue}`}
      data-correct={choice ? String((choice.kind === 'raise') === call.offside) : undefined}
    >
      <div className="match__stage">{view}</div>

      {/* the call is made: the frame holds; your decision, then the consequences message (before any outcome) */}
      <div className="match__veil" data-visible={veilShown || undefined} aria-hidden="true" />
      <div className="match__words match__confirm" data-visible={confirmShown || undefined} aria-live="assertive">
        <p>{choice ? (choice.kind === 'raise' ? content.confirmRaise : content.confirmDown) : ''}</p>
      </div>
      <div className="match__words match__message" data-visible={messageShown || undefined} aria-live="assertive">
        <p>{inHold && hold >= seq.messageIn ? consequenceText : ''}</p>
      </div>

      {/* the dip to black between the held frame and the cutscene */}
      <div className="match__cut" style={{ opacity: fade }} aria-hidden="true" />

      {/* your own flag, rising into view in the cutscene once the receiver is involved */}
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

      {/* the decision: gone the moment it's made (or time runs out) */}
      <div className="match__decide" data-locked={choice ? true : undefined} data-hidden={choice && !(inHold && hold < seq.confirmOut) ? true : undefined}>
        <div className="match__timer" aria-hidden="true" data-running={enabled || undefined}>
          <span style={{ transform: `scaleX(${enabled ? remaining : choice ? remainingAtCall : t < T.pass ? 1 : 0})` }} />
        </div>
        <div className="match__buttons">
          <button
            type="button"
            className={`hand-button match__call${choice?.kind === 'raise' ? ' match__call--chosen' : ''}`}
            disabled={!enabled}
            aria-pressed={choice ? choice.kind === 'raise' : undefined}
            aria-keyshortcuts="ArrowUp R"
            data-sfx="none"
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
            data-sfx="none"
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

import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import SoundToggle from '../components/SoundToggle';
import MatchView, { type Look } from '../components/match/MatchView';
import { standingLens, type CamState } from '../components/match/camera';
import { along } from '../components/match/world';
import { SceneSound } from '../audio/sound';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { FT_AR, FT_BALL, FT_CAST, FULLTIME_T as T, fulltime as content, type FtActor } from '../story/scenes/fulltime';
import type { ScreenProps } from './types';
import './MatchScreen.css';
import './MemoryScreen.css';
import './FulltimeScreen.css';

const EYE = 1.68;
const LOWER_PITCH = (27 * Math.PI) / 180;
const smooth = (x: number) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function poseAt(a: FtActor, m: number): Look {
  let i = 0;
  for (let j = 0; j < a.looks.length; j++) if (m >= a.looks[j][0]) i = j;
  return { ...a.looks[i][1], since: a.looks[i][0], prev: i > 0 ? a.looks[i - 1][1] : undefined };
}

const clockText = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return m >= 90 ? `90+${m - 90}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};

/**
 * The end of the match: the clock runs on, the final whistle, handshakes and benches, the
 * full-time score, the field emptying; then, alone on the touchline, the view lowers to the
 * flag in your hand, holds, and fades to black; then later that night.
 */
export default function FulltimeScreen({ goTo, game, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const score = game.match2?.score ?? game.match1?.score ?? { red: 0, blue: 0 };
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  // (admin panel) begin at the final whistle, or with the field already empty
  const startAt = start === 'whistle' ? T.whistleAt - 1500 : start === 'empty' ? T.emptyFrom + 5000 : 0;
  const [m, setM] = useState(startAt);
  const clock = useRef(startAt);
  const sound = useRef<SceneSound | null>(null);
  const endAt = T.lowerFrom + T.lowerMs + T.holdMs + T.fadeMs;

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const s = new SceneSound();
    sound.current = s;
    s.startCrowd(0.8);
    return () => {
      s.dispose();
      sound.current = null;
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const fired = new Set<string>();
    const onVis = () => {
      last = null;
    };
    document.addEventListener('visibilitychange', onVis);
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (document.hidden) {
        last = null;
        return;
      }
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      const t = (clock.current += dt);
      const s = sound.current;
      if (s) {
        if (t >= T.whistleAt && !fired.has('w1')) {
          fired.add('w1');
          s.whistle('double');
        }
        if (t >= T.longWhistleAt && !fired.has('w2')) {
          fired.add('w2');
          s.whistle('long');
        }
        // the crowd thins out and the voices drift away, until only a quiet ambience is left
        const thin = smooth((t - T.emptyFrom) / (T.quietBy - T.emptyFrom));
        s.setCrowd(0.8 * (1 - 0.9 * thin), 1.2);
        s.setMuffle(0.75 * thin);
      }
      if (t >= endAt) {
        cancelAnimationFrame(raf);
        setM(endAt);
        return;
      }
      setM(t);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [endAt]);

  const looks = useCallback((mv: { id: string }, t: number): Look | undefined => {
    const a = FT_CAST.find((p) => p.id === mv.id);
    return a ? poseAt(a, t) : undefined;
  }, []);

  const { W, H } = size;
  const lowerU = smooth((m - T.lowerFrom) / (reducedMotion ? 1 : T.lowerMs));
  const drift = reducedMotion ? 0 : (0.6 * Math.PI) / 180 * Math.sin(m / 2600) * (1 - lowerU);
  const lens = standingLens(W, H, LOWER_PITCH * lowerU);
  const cam: CamState = { x: FT_AR.x, z: FT_AR.z, h: EYE, yaw: drift };
  const clockSecs = T.clockFrom + (T.clockTo - T.clockFrom) * Math.min(1, Math.max(0, m / T.clockMs));
  const playOn = m < T.whistleAt;
  const boardShown = m >= T.boardFrom && m < T.boardTo;
  const fade = smooth((m - (T.lowerFrom + T.lowerMs + T.holdMs)) / T.fadeMs);
  const phase = m < T.whistleAt ? 'play' : m < T.emptyFrom ? 'whistle' : m < T.lowerFrom ? 'emptying' : m < T.lowerFrom + T.lowerMs + T.holdMs ? 'flag' : m < endAt ? 'fade' : 'end';
  // after the fade to black: later that night
  const ended = phase === 'end';
  useEffect(() => {
    if (ended) goTo('later');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  const drawn = FT_CAST.filter((a) => {
    // gone once they're well off the far side
    const p = along(a.keys, m);
    return p[1] < 75;
  });

  return (
    <main className="scene match fulltime" data-phase={phase} data-m={Math.round(m)} data-score={`${score.red}-${score.blue}`} data-sounds={sound.current?.events ?? 0}>
      <div className="memory__layer">
        <MatchView lens={lens} cam={cam} t={m} movers={drawn} ball={along(FT_BALL, m)} showGoal whistle={m >= T.whistleAt - 100 && m < T.whistleAt + 1600} scored={false} looks={looks} label="The end of the match, seen from the touchline: players shaking hands and walking off, until the field is empty." />
      </div>

      {/* the match clock, running on through stoppage time */}
      <div className="fulltime__clock" data-visible={playOn || undefined} aria-hidden={!playOn || undefined}>
        {clockText(clockSecs)}
      </div>

      {/* the full-time score, on the same scoreboard */}
      <div className="fulltime__board" data-visible={boardShown || undefined} aria-live="polite">
        {boardShown && (
          <>
            <p className="fulltime__label">{content.board}</p>
            <div className="match__score fulltime__score" aria-label={`Red ${score.red}, Blue ${score.blue}`}>
              <span className="match__team match__team--red">Red</span>
              <span className="match__goals">
                {score.red} – {score.blue}
              </span>
              <span className="match__team match__team--blue">Blue</span>
            </div>
          </>
        )}
      </div>

      {/* alone on the touchline: the flag in your hand */}
      {lowerU > 0.001 && (
        <div className="memory__flag" aria-hidden="true" style={{ transform: `translateY(calc(${(1 - lowerU).toFixed(4)} * (110% + 16vh)))` }}>
          <RefereeFlag pose="held" decorative />
        </div>
      )}

      <div className="match__cut" style={{ opacity: fade }} aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="match__sound" />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>
      {!boardShown && m < T.boardFrom && (
        <div className="match__score" aria-label={`Score: Red ${score.red}, Blue ${score.blue}`}>
          <span className="match__team match__team--red">Red</span>
          <span className="match__goals">
            {score.red} – {score.blue}
          </span>
          <span className="match__team match__team--blue">Blue</span>
        </div>
      )}
      <div className="scene__fade-in" style={{ ['--fade-in-ms' as string]: `${T.fadeIn}ms` }} />
    </main>
  );
}

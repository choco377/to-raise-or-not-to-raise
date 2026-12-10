import { useCallback, useEffect, useRef, useState } from 'react';
import { PLAY_TIMES, type P, type Play, type Track } from '../../story/scenes/offside.plays';

/* ---------- where everyone is at time t ---------- */

const KEY_TIMES = [0, PLAY_TIMES.pass, PLAY_TIMES.recv, PLAY_TIMES.end];

/**
 * Smooth path through the four stored positions (cubic Hermite with time-aware
 * tangents). It passes EXACTLY through each stored position at its time, so at
 * t = PLAY_TIMES.pass every player is precisely where the call is judged from.
 */
export function trackAt(track: Track, t: number): P {
  const pts = [track.pre, track.pass, track.recv, track.end];
  const time = Math.min(Math.max(t, 0), PLAY_TIMES.end);
  let i = 0;
  while (i < 2 && time > KEY_TIMES[i + 1]) i++;
  const t0 = KEY_TIMES[i];
  const t1 = KEY_TIMES[i + 1];
  const h = t1 - t0;
  const u = (time - t0) / h;
  const tangent = (k: number): P => {
    if (k === 0 || k === 3) return [0, 0]; // start and end at rest
    const dt = KEY_TIMES[k + 1] - KEY_TIMES[k - 1];
    return [(pts[k + 1][0] - pts[k - 1][0]) / dt, (pts[k + 1][1] - pts[k - 1][1]) / dt];
  };
  const m0 = tangent(i);
  const m1 = tangent(i + 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return [0, 1].map((c) => h00 * pts[i][c] + h10 * h * m0[c] + h01 * pts[i + 1][c] + h11 * h * m1[c]) as P;
}

const add = (p: P, q: P): P => [p[0] + q[0], p[1] + q[1]];
const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1]];
const mix = (p: P, q: P, k: number): P => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

/** The ball: at the passer's feet, then rolling (slowing down) to the receiver, then with the receiver. */
export function ballAt(play: Play, t: number): P {
  const { pass, recv, end } = PLAY_TIMES;
  if (t <= pass) return add(trackAt(play.passer, t), sub(play.ball.pass, play.passer.pass));
  if (t <= recv) {
    const u = (t - pass) / (recv - pass);
    return mix(play.ball.pass, play.ball.recv, 1 - (1 - u) ** 1.8);
  }
  const v = Math.min(1, (t - recv) / (end - recv));
  const offset = mix(sub(play.ball.recv, play.receiver.recv), sub(play.ball.end, play.receiver.end), v);
  return add(trackAt(play.receiver, t), offset);
}

/* ---------- playing a play ---------- */

export type PlaybackPhase = 'ready' | 'playing' | 'paused' | 'done';

interface PlaybackOptions {
  /** Hold at the moment of the pass for this long (ms); 0 = don't stop. */
  pauseAtPass: number;
  /** Still frames instead of movement: the pass, then the reception. */
  reducedMotion: boolean;
  /** Wait this long before starting (ms). */
  lead?: number;
}

/**
 * Plays a play once, in real time, optionally holding at the pass. Each frame
 * advances by at most 1/30 s, so a slow frame never makes anyone jump.
 * Reduced motion shows two still frames instead: the pass, then the reception.
 */
export function usePlayback({ pauseAtPass, reducedMotion, lead = 500 }: PlaybackOptions) {
  const [t, setT] = useState(reducedMotion ? PLAY_TIMES.pass : 0);
  const [phase, setPhase] = useState<PlaybackPhase>('ready');
  const [run, setRun] = useState(0);
  const opts = useRef({ pauseAtPass, reducedMotion, lead });
  opts.current = { pauseAtPass, reducedMotion, lead };

  useEffect(() => {
    const { pauseAtPass: hold, reducedMotion: still, lead: wait } = opts.current;
    const timers: number[] = [];
    let raf = 0;

    if (still) {
      setT(PLAY_TIMES.pass);
      setPhase('paused');
      timers.push(window.setTimeout(() => {
        setT(PLAY_TIMES.end);
        setPhase('done');
      }, Math.max(hold, 1800)));
    } else {
      setT(0);
      setPhase('ready');
      let time = 0;
      let last: number | null = null;
      let held = false;
      const step = (now: number) => {
        if (last !== null) time += Math.min(now - last, 1000 / 30);
        last = now;
        if (!held && hold > 0 && time >= PLAY_TIMES.pass) {
          held = true;
          setT(PLAY_TIMES.pass);
          setPhase('paused');
          timers.push(window.setTimeout(() => {
            setPhase('playing');
            last = null;
            time = PLAY_TIMES.pass;
            raf = requestAnimationFrame(step);
          }, hold));
          return;
        }
        if (time >= PLAY_TIMES.end) {
          setT(PLAY_TIMES.end);
          setPhase('done');
          return;
        }
        setT(time);
        raf = requestAnimationFrame(step);
      };
      timers.push(window.setTimeout(() => {
        setPhase('playing');
        raf = requestAnimationFrame(step);
      }, wait));
    }
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
  }, [run]);

  const replay = useCallback(() => setRun((r) => r + 1), []);
  /** True from the moment the ball is played (decisions can be made from here on). */
  const passed = t >= PLAY_TIMES.pass;
  return { t, phase, passed, replay, run };
}

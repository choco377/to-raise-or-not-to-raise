import { useEffect, useState } from 'react';
import { TB_TIMES, type Mover, type ThroughBall } from '../../story/scenes/offside.throughBall';
import type { P } from '../../story/scenes/offside.plays';

/* ---------- where everyone is at story time tau ---------- */

const KEYS = [0, TB_TIMES.pass, TB_TIMES.recv];

/** Smooth path through the three stored positions; exactly on them at their times. */
export function moverAt(m: Mover, tau: number): P {
  const pts = [m.start, m.pass, m.recv];
  const t = Math.min(Math.max(tau, 0), TB_TIMES.recv);
  const i = t <= TB_TIMES.pass ? 0 : 1;
  const t0 = KEYS[i];
  const h = KEYS[i + 1] - t0;
  const u = (t - t0) / h;
  // tangents: keep moving through the pass (time-aware), constant speed at the ends
  const slope = (k: number): P => {
    const a = Math.max(0, k - 1);
    const b = Math.min(2, k + 1);
    const dt = KEYS[b] - KEYS[a];
    return [(pts[b][0] - pts[a][0]) / dt, (pts[b][1] - pts[a][1]) / dt];
  };
  const m0 = slope(i);
  const m1 = slope(i + 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return [0, 1].map((c) => h00 * pts[i][c] + h10 * h * m0[c] + h01 * pts[i + 1][c] + h11 * h * m1[c]) as P;
}

/** The ball waits at the passer's feet until the pass, then travels (slowing a little) to the receiver. */
export function ballAt(tb: ThroughBall, tau: number): P {
  if (tau <= TB_TIMES.pass) return tb.ball.pass;
  const u = Math.min(1, (tau - TB_TIMES.pass) / (TB_TIMES.recv - TB_TIMES.pass));
  const k = 1 - (1 - u) ** 1.35;
  return [tb.ball.pass[0] + (tb.ball.recv[0] - tb.ball.pass[0]) * k, tb.ball.pass[1] + (tb.ball.recv[1] - tb.ball.pass[1]) * k];
}

/* ---------- one continuous animation, with slow-downs and brief holds ---------- */

/**
 * Real time → story time. Normal speed, then easing smoothly down to a stop
 * exactly at the pass, a brief hold, easing back up to normal speed while the
 * ball travels, and slowing again to a stop as the receiver touches the ball.
 * Each eased piece starts (or ends) at exactly normal speed, so there are no jolts.
 */
type Seg = { tau0: number; tau1: number; ms: number; ease: 'linear' | 'out' | 'in' } | { hold: number; ms: number };
const K = 3; // strength of the slow-downs
export const SCHEDULE: Seg[] = [
  { tau0: 0, tau1: 1100, ms: 1100, ease: 'linear' },
  { tau0: 1100, tau1: TB_TIMES.pass, ms: (TB_TIMES.pass - 1100) * K, ease: 'out' }, // dramatic slow-down into the pass
  { hold: TB_TIMES.pass, ms: 1500 }, // the passing moment
  { tau0: TB_TIMES.pass, tau1: 1700, ms: (1700 - TB_TIMES.pass) * K, ease: 'in' }, // back up to speed
  { tau0: 1700, tau1: 2300, ms: 600, ease: 'linear' },
  { tau0: 2300, tau1: TB_TIMES.recv, ms: (TB_TIMES.recv - 2300) * K, ease: 'out' }, // slow down into the touch
  { hold: TB_TIMES.recv, ms: 300 },
];
export const SCHEDULE_MS = SCHEDULE.reduce((n, s) => n + s.ms, 0);

export type DemoPhase = 'ready' | 'before' | 'atPass' | 'after' | 'done';

function storyAt(real: number): { tau: number; phase: DemoPhase } {
  let r = real;
  for (const s of SCHEDULE) {
    if (r <= s.ms) {
      if ('hold' in s) return { tau: s.hold, phase: s.hold === TB_TIMES.pass ? 'atPass' : 'after' };
      const u = r / s.ms;
      const f = s.ease === 'linear' ? u : s.ease === 'out' ? 1 - (1 - u) ** K : u ** K;
      const tau = s.tau0 + (s.tau1 - s.tau0) * f;
      return { tau, phase: tau < TB_TIMES.pass ? 'before' : 'after' };
    }
    r -= s.ms;
  }
  return { tau: TB_TIMES.recv, phase: 'done' };
}

/** Reduced motion: still keyframes (the start, the passing moment, the reception). */
const STILLS: { tau: number; phase: DemoPhase; ms: number }[] = [
  { tau: 0, phase: 'before', ms: 1400 },
  { tau: TB_TIMES.pass, phase: 'atPass', ms: 3000 },
  { tau: TB_TIMES.recv, phase: 'done', ms: 0 },
];

/**
 * Plays one through ball. Each frame advances by at most 1/30 s of real time, so
 * a slow frame slows the animation briefly instead of making anything jump.
 */
export function useThroughBall({ reducedMotion, lead = 500 }: { reducedMotion: boolean; lead?: number }) {
  const [state, setState] = useState<{ tau: number; phase: DemoPhase }>({ tau: 0, phase: 'ready' });
  useEffect(() => {
    const timers: number[] = [];
    let raf = 0;
    if (reducedMotion) {
      let at = lead;
      for (const s of STILLS) {
        timers.push(window.setTimeout(() => setState({ tau: s.tau, phase: s.phase }), at));
        at += s.ms;
      }
    } else {
      let real = 0;
      let last: number | null = null;
      const step = (now: number) => {
        if (last !== null) real += Math.min(now - last, 1000 / 30);
        last = now;
        const s = storyAt(real);
        setState(s);
        if (s.phase !== 'done') raf = requestAnimationFrame(step);
      };
      timers.push(window.setTimeout(() => (raf = requestAnimationFrame(step)), lead));
    }
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
  }, [reducedMotion, lead]);
  return state;
}

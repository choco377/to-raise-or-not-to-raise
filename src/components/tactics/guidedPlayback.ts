import { useEffect, useState } from 'react';
import type { P } from '../../story/scenes/offside.plays';
import type { GuidedPlay, Mover } from '../../story/scenes/offside.throughBall';

/* ---------- where everyone is at story time tau ---------- */

/** Smooth path through the three stored positions; exactly on them at their times. */
export function moverAt(m: Mover, tau: number, times: GuidedPlay['times']): P {
  const keys = [0, times.pass, times.recv];
  const pts = [m.start, m.pass, m.recv];
  const t = Math.min(Math.max(tau, 0), times.recv);
  const i = t <= times.pass ? 0 : 1;
  const h = keys[i + 1] - keys[i];
  const u = (t - keys[i]) / h;
  const slope = (k: number): P => {
    const a = Math.max(0, k - 1);
    const b = Math.min(2, k + 1);
    const dt = keys[b] - keys[a];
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

/** The ball: with the passer (dribbling) or waiting for them, then travelling to the receiver. */
export function guidedBallAt(gp: GuidedPlay, tau: number): P {
  const { pass, recv } = gp.times;
  if (tau <= pass) {
    if (!gp.dribble) return gp.ball.pass;
    const p = moverAt(gp.passer, tau, gp.times);
    return [p[0] + gp.ball.pass[0] - gp.passer.pass[0], p[1] + gp.ball.pass[1] - gp.passer.pass[1]];
  }
  const u = Math.min(1, (tau - pass) / (recv - pass));
  const k = 1 - (1 - u) ** 1.35;
  return [gp.ball.pass[0] + (gp.ball.recv[0] - gp.ball.pass[0]) * k, gp.ball.pass[1] + (gp.ball.recv[1] - gp.ball.pass[1]) * k];
}

/* ---------- one continuous animation, with slow-downs and brief holds ---------- */

/**
 * Real time → story time: normal speed, then easing smoothly down to a stop
 * exactly at the pass, a brief hold, easing back up to normal speed while the
 * ball travels, and slowing again to a stop as the receiver touches the ball.
 * Each eased piece starts (or ends) at exactly normal speed, so there are no jolts.
 */
type Seg = { tau0: number; tau1: number; ms: number; ease: 'linear' | 'out' | 'in' } | { hold: number; ms: number };
const K = 3; // strength of the slow-downs
const HOLD_AT_PASS = 1500;

export function scheduleFor({ pass, recv }: GuidedPlay['times']): Seg[] {
  return [
    { tau0: 0, tau1: pass - 400, ms: pass - 400, ease: 'linear' },
    { tau0: pass - 400, tau1: pass, ms: 400 * K, ease: 'out' }, // dramatic slow-down into the pass
    { hold: pass, ms: HOLD_AT_PASS }, // the passing moment
    { tau0: pass, tau1: pass + 200, ms: 200 * K, ease: 'in' }, // back up to speed
    { tau0: pass + 200, tau1: recv - 500, ms: recv - 500 - (pass + 200), ease: 'linear' },
    { tau0: recv - 500, tau1: recv, ms: 500 * K, ease: 'out' }, // slow down into the touch
    { hold: recv, ms: 300 },
  ];
}

export type DemoPhase = 'ready' | 'before' | 'atPass' | 'after' | 'done';

function storyAt(segs: Seg[], pass: number, recv: number, real: number): { tau: number; phase: DemoPhase } {
  let r = real;
  for (const s of segs) {
    if (r <= s.ms) {
      if ('hold' in s) return { tau: s.hold, phase: s.hold === pass ? 'atPass' : 'after' };
      const u = r / s.ms;
      const f = s.ease === 'linear' ? u : s.ease === 'out' ? 1 - (1 - u) ** K : u ** K;
      const tau = s.tau0 + (s.tau1 - s.tau0) * f;
      return { tau, phase: tau < pass ? 'before' : 'after' };
    }
    r -= s.ms;
  }
  return { tau: recv, phase: 'done' };
}

/**
 * Plays one guided play from the start. Each frame advances by at most 1/30 s of
 * real time, so a slow frame slows the animation briefly instead of making
 * anything jump. Unmounting (Replay, Next, leaving) cancels everything pending.
 * Reduced motion shows still keyframes: the start, the passing moment, the touch.
 */
export function useGuidedPlay(gp: GuidedPlay, { reducedMotion, lead = 400 }: { reducedMotion: boolean; lead?: number }) {
  const [state, setState] = useState<{ tau: number; phase: DemoPhase }>({ tau: 0, phase: 'ready' });
  useEffect(() => {
    const { pass, recv } = gp.times;
    const timers: number[] = [];
    let raf = 0;
    if (reducedMotion) {
      const stills: { tau: number; phase: DemoPhase; ms: number }[] = [
        { tau: 0, phase: 'before', ms: 1600 },
        { tau: pass, phase: 'atPass', ms: 3000 },
        { tau: recv, phase: 'done', ms: 0 },
      ];
      let at = lead;
      for (const s of stills) {
        timers.push(window.setTimeout(() => setState({ tau: s.tau, phase: s.phase }), at));
        at += s.ms;
      }
    } else {
      const segs = scheduleFor(gp.times);
      let real = 0;
      let last: number | null = null;
      const step = (now: number) => {
        if (last !== null) real += Math.min(now - last, 1000 / 30);
        last = now;
        const s = storyAt(segs, pass, recv, real);
        setState(s);
        if (s.phase !== 'done') raf = requestAnimationFrame(step);
      };
      timers.push(window.setTimeout(() => (raf = requestAnimationFrame(step)), lead));
    }
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
  }, [gp, reducedMotion, lead]);
  return state;
}

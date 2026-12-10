import { OUT } from './OutsideViews';

/**
 * The field camera, as one smooth timeline.
 *
 * Two layers: the view across the field (on top) and the view outside it
 * (underneath, always fully drawn, so the browser has painted it long before
 * the turn starts). Turning around = the field view slides left and dissolves
 * while the outside view slides in from the right; tilting down = the outside
 * view slides up. Both curves ease in and out (smootherstep) and overlap, so
 * speed never changes suddenly.
 *
 * pose(1) is exactly the resting layout of the interactive scene, so nothing
 * moves when the objects wake up.
 */
export interface CameraPose {
  acrossX: number; // vw
  acrossOpacity: number;
  outX: number; // vw
  outY: number; // % of the outside view's own height
}

const TURN_SLIDE = 40; // vw: how far the views slide sideways while turning
const TILT = -(OUT.finalTop / OUT.height) * 100; // % of the outside view's height

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Starts and stops with zero speed and zero acceleration. */
const smootherstep = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export function cameraPose(t: number, turnUntil: number, tiltFrom: number): CameraPose {
  const turn = smootherstep(t / turnUntil);
  const tilt = smootherstep((t - tiltFrom) / (1 - tiltFrom));
  const fade = smootherstep((turn - 0.12) / 0.66);
  return {
    acrossX: -TURN_SLIDE * turn,
    acrossOpacity: 1 - fade,
    outX: TURN_SLIDE * (1 - turn),
    outY: TILT * tilt,
  };
}

/** Reduced motion: no movement at all; the field view just fades away over the final view. */
export function crossfadePose(q: number): CameraPose {
  return { acrossX: 0, acrossOpacity: 1 - smootherstep(q), outX: 0, outY: TILT };
}

export function applyPose(across: HTMLElement | null, out: HTMLElement | null, pose: CameraPose) {
  if (across) {
    across.style.transform = `translate3d(${pose.acrossX.toFixed(3)}vw, 0, 0)`;
    across.style.opacity = pose.acrossOpacity.toFixed(4);
    across.style.visibility = pose.acrossOpacity <= 0 ? 'hidden' : '';
  }
  if (out) out.style.transform = `translate3d(${pose.outX.toFixed(3)}vw, ${pose.outY.toFixed(4)}%, 0)`;
}

/**
 * Plays a camera move with requestAnimationFrame. Each frame advances by at most
 * 1/30 s, so if the browser stalls for a moment the move slows briefly instead
 * of jumping ahead. Returns a function that cancels it.
 */
export function playCamera(duration: number, onFrame: (t: number) => void, onDone: () => void) {
  let t = 0;
  let last: number | null = null;
  let raf = requestAnimationFrame(function step(now) {
    if (last !== null) t = Math.min(1, t + Math.min(now - last, 1000 / 30) / duration);
    last = now;
    onFrame(t);
    if (t < 1) raf = requestAnimationFrame(step);
    else onDone();
  });
  return () => cancelAnimationFrame(raf);
}

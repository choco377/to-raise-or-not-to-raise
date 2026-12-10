import { OUT } from './OutsideViews';

/**
 * The field camera: a simple, stylised 2D move in two stages, like turning
 * your head and then looking down.
 *
 * 1. PAN SIDEWAYS: the view across the field slides off to the left while the
 *    view outside the touchline slides in from the right. Where the two drawings
 *    meet, the field view fades out softly (a mask in FieldScreen.css), and the
 *    motion blur hides the change.
 * 2. PAN DOWNWARD: the outside view slides up until the grass with the
 *    clipboard, ball and flag fills the screen: the existing ground composition.
 *
 * Both stages ease in and out (smootherstep) and overlap a little, so the move
 * never comes to a hard stop between them, and never bounces or overshoots.
 * A brief blur in the direction of travel and a few hand-drawn movement lines
 * near the screen edges follow the speed: they grow while moving and are gone
 * completely when the view settles. pose(1) is exactly the resting layout of the
 * interactive scene, so nothing moves when the objects wake up.
 */
export interface CameraPose {
  acrossX: number; // vw
  acrossOpacity: number;
  outX: number; // vw
  outY: number; // % of the outside view's own height
  blurX: number; // px
  blurY: number; // px
  linesH: number; // 0–1: horizontal movement lines (sideways pan)
  linesV: number; // 0–1: vertical movement lines (downward pan)
  /** How far along each pan is (for drifting the movement lines). */
  side: number;
  down: number;
}

/** Each view is 180% wide and centred, so a 140vw pan takes one fully off screen as the other arrives. */
export const PAN_SIDE = 140; // vw
const PAN_DOWN = -(OUT.finalTop / OUT.height) * 100; // % of the outside view's height
const MAX_BLUR = 7; // px, at the fastest moment of each pan

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Starts and stops with zero speed and zero acceleration. */
const smootherstep = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** Its speed, scaled so the fastest moment is 1. */
const speed = (x: number) => {
  const t = clamp01(x);
  return (30 * t * t * (1 - t) * (1 - t)) / 1.875;
};

/**
 * @param sideUntil the sideways pan runs from 0 to this share of the move
 * @param downFrom the downward pan runs from this share to the end (overlapping the first a little)
 */
export function cameraPose(t: number, sideUntil: number, downFrom: number): CameraPose {
  const s = t / sideUntil;
  const d = (t - downFrom) / (1 - downFrom);
  const side = smootherstep(s);
  const down = smootherstep(d);
  const vs = speed(s);
  const vd = speed(d);
  return {
    acrossX: -PAN_SIDE * side,
    acrossOpacity: side >= 1 ? 0 : 1,
    outX: PAN_SIDE * (1 - side),
    outY: PAN_DOWN * down,
    blurX: MAX_BLUR * vs ** 1.5,
    blurY: MAX_BLUR * vd ** 1.5,
    linesH: vs ** 1.2,
    linesV: vd ** 1.2,
    side,
    down,
  };
}

/** Reduced motion: nothing moves; the field view fades away over the final view. */
export function crossfadePose(q: number): CameraPose {
  return { acrossX: 0, acrossOpacity: 1 - smootherstep(q), outX: 0, outY: PAN_DOWN, blurX: 0, blurY: 0, linesH: 0, linesV: 0, side: 1, down: 1 };
}

export interface CameraRig {
  cam: HTMLElement | null;
  across: HTMLElement | null;
  out: HTMLElement | null;
  /** The feGaussianBlur inside the camera's blur filter. */
  blur: SVGFEGaussianBlurElement | null;
  linesH: SVGGElement | null;
  linesV: SVGGElement | null;
}

export function applyPose(rig: CameraRig, pose: CameraPose) {
  const { cam, across, out, blur, linesH, linesV } = rig;
  if (across) {
    across.style.transform = `translate3d(${pose.acrossX.toFixed(3)}vw, 0, 0)`;
    across.style.opacity = pose.acrossOpacity.toFixed(4);
    across.style.visibility = pose.acrossOpacity <= 0 ? 'hidden' : '';
  }
  if (out) out.style.transform = `translate3d(${pose.outX.toFixed(3)}vw, ${pose.outY.toFixed(4)}%, 0)`;
  // blur only while moving; no filter at all when still, so the view is perfectly sharp
  const blurring = pose.blurX > 0.05 || pose.blurY > 0.05;
  if (blur) blur.setAttribute('stdDeviation', `${pose.blurX.toFixed(2)} ${pose.blurY.toFixed(2)}`);
  if (cam) cam.style.filter = blurring ? 'url(#field-cam-blur)' : '';
  if (linesH) {
    linesH.style.opacity = pose.linesH.toFixed(3);
    linesH.style.transform = `translateX(${(-pose.side * 6).toFixed(2)}%)`;
  }
  if (linesV) {
    linesV.style.opacity = pose.linesV.toFixed(3);
    linesV.style.transform = `translateY(${(-pose.down * 6).toFixed(2)}%)`;
  }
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

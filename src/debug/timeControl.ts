/**
 * DEVELOPMENT ONLY (admin panel): pause and change the speed of everything that
 * moves, without touching the scenes themselves.
 *
 * When installed (only with ?debug=true), the page runs on a "virtual clock":
 * requestAnimationFrame timestamps, performance.now(), setTimeout and setInterval
 * all follow it, and CSS animations/transitions get the same playback rate. Pausing
 * freezes the clock (and suspends sound). Not installed in normal play.
 */
import { suspendAudio } from '../audio/sound';

const real = {
  now: performance.now.bind(performance),
  raf: window.requestAnimationFrame.bind(window),
  setTimeout: window.setTimeout.bind(window),
  clearTimeout: window.clearTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  clearInterval: window.clearInterval.bind(window),
};

let installed = false;
let scale = 1;
let paused = false;
let vBase = 0;
let rBase = 0;
const listeners = new Set<() => void>();

const vnow = () => vBase + (paused ? 0 : (real.now() - rBase) * scale);
function rebase() {
  vBase = vnow();
  rBase = real.now();
}

interface VTimer {
  due: number;
  fn: (...a: unknown[]) => void;
  args: unknown[];
  every?: number;
}
const timers = new Map<number, VTimer>();
let nextId = 1_000_000;

function tick() {
  const now = vnow();
  // fire due timers in order (a timer may add or clear others)
  for (;;) {
    let firstId = -1;
    let first: VTimer | null = null;
    for (const [id, tm] of timers) if (tm.due <= now && (!first || tm.due < first.due)) {
      first = tm;
      firstId = id;
    }
    if (!first) break;
    if (first.every !== undefined) first.due += Math.max(1, first.every);
    else timers.delete(firstId);
    try {
      first.fn(...first.args);
    } catch (e) {
      console.error(e);
    }
  }
}

function applyAnimations() {
  const rate = paused ? 0 : scale;
  try {
    for (const a of document.getAnimations()) if (a.playbackRate !== rate) a.playbackRate = rate;
  } catch {
    /* not supported: CSS just runs at normal speed */
  }
}

export function installTimeControl() {
  if (installed) return;
  installed = true;
  rBase = real.now();
  vBase = rBase;
  performance.now = () => vnow();
  window.requestAnimationFrame = (cb: FrameRequestCallback) => real.raf(() => cb(vnow()));
  window.setTimeout = ((fn: TimerHandler, ms = 0, ...args: unknown[]) => {
    if (typeof fn !== 'function') return real.setTimeout(fn, ms, ...args);
    const id = nextId++;
    timers.set(id, { due: vnow() + (Number(ms) || 0), fn: fn as VTimer['fn'], args });
    return id;
  }) as typeof window.setTimeout;
  window.setInterval = ((fn: TimerHandler, ms = 0, ...args: unknown[]) => {
    if (typeof fn !== 'function') return real.setInterval(fn, ms, ...args);
    const id = nextId++;
    timers.set(id, { due: vnow() + (Number(ms) || 0), fn: fn as VTimer['fn'], args, every: Number(ms) || 0 });
    return id;
  }) as typeof window.setInterval;
  window.clearTimeout = ((id?: number) => {
    if (id !== undefined && !timers.delete(id)) real.clearTimeout(id);
  }) as typeof window.clearTimeout;
  window.clearInterval = ((id?: number) => {
    if (id !== undefined && !timers.delete(id)) real.clearInterval(id);
  }) as typeof window.clearInterval;
  real.setInterval(tick, 8);
  real.setInterval(applyAnimations, 120);
}

export function getSpeed() {
  return scale;
}
export function isPaused() {
  return paused;
}
export function setSpeed(s: number) {
  rebase();
  scale = s;
  applyAnimations();
  listeners.forEach((l) => l());
}
export function setPaused(p: boolean) {
  rebase();
  paused = p;
  applyAnimations();
  suspendAudio(p);
  listeners.forEach((l) => l());
}
export function onTimeChange(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

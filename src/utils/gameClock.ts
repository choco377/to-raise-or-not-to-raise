/**
 * The game clock: one clock for everything that moves, so the whole game can pause.
 *
 * Once installed (at start-up, in main.tsx), requestAnimationFrame timestamps,
 * performance.now(), setTimeout and setInterval all follow this clock, and CSS
 * animations and transitions get its playback rate. The game pauses whenever the
 * tab is hidden (switching tabs, minimising the window, locking the phone) and
 * picks up from exactly the same moment when the visitor comes back: no time passes
 * in the game while it's hidden, so nothing jumps ahead, no lines are missed and no
 * waiting events fire all at once. Sound is suspended alongside (see audio/sound.ts).
 *
 * The admin panel (development only) uses the same clock for its pause button and
 * speed control; its pause and the hidden-tab pause are independent, so coming back
 * to the tab never undoes a pause made in the panel.
 *
 * Scenes don't need to know about any of this: they use timers, animation frames
 * and CSS as usual.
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
/** paused from the admin panel */
let manual = false;
/** paused because the tab is hidden */
let hidden = false;
const isStopped = () => manual || hidden;
/** whether the tab was hidden before the latest change */
let hiddenUntilNow = false;

// game time = vBase + (real time since rBase) × scale, frozen while paused
let vBase = 0;
let rBase = 0;
const vnow = () => vBase + (isStopped() ? 0 : (real.now() - rBase) * scale);

const listeners = new Set<() => void>();

/* ---------- timers on game time ---------- */

interface GameTimer {
  due: number;
  fn: (...a: unknown[]) => void;
  args: unknown[];
  every?: number;
}
const timers = new Map<number, GameTimer>();
// well clear of the browser's own timer ids, so clearTimeout can tell them apart
let nextId = 1_000_000;
let wake = 0;
let wakeDue = Infinity;

/** Wake up (in real time) when the earliest timer is due. */
function schedule() {
  if (wake) real.clearTimeout(wake);
  wake = 0;
  wakeDue = Infinity;
  if (isStopped() || timers.size === 0) return;
  for (const tm of timers.values()) if (tm.due < wakeDue) wakeDue = tm.due;
  wake = real.setTimeout(fire, Math.max(0, (wakeDue - vnow()) / scale));
}

function fire() {
  wake = 0;
  wakeDue = Infinity;
  const now = vnow();
  // timers created while these run wait for the next round, as they would normally
  const lastId = nextId;
  for (;;) {
    if (isStopped()) break; // a timer paused the game
    let firstId = -1;
    let first: GameTimer | null = null;
    for (const [id, tm] of timers) {
      if (id < lastId && tm.due <= now && (!first || tm.due < first.due)) {
        first = tm;
        firstId = id;
      }
    }
    if (!first) break;
    if (first.every !== undefined) first.due += Math.max(4, first.every);
    else timers.delete(firstId);
    try {
      first.fn(...first.args);
    } catch (e) {
      console.error(e);
    }
  }
  schedule();
}

function addTimer(tm: GameTimer) {
  const id = nextId++;
  timers.set(id, tm);
  if (!isStopped() && tm.due < wakeDue) schedule();
  return id;
}

/* ---------- CSS animations and transitions ---------- */

let animPoll = 0;
/**
 * Give every animation the clock's rate (0 while paused). Stopping takes effect at once.
 * Restarting after the tab was hidden has to be "seamless" (updatePlaybackRate): the
 * browser's animation timeline stood still while no frames were drawn, and restarting
 * against it would make every animation jump ahead by the time spent away; a seamless
 * update is applied on the next frame, against the up-to-date timeline.
 */
function applyAnimations(seamless = false) {
  const rate = isStopped() ? 0 : scale;
  try {
    for (const a of document.getAnimations()) {
      if (a.playbackRate === rate) continue;
      if (seamless && rate !== 0 && typeof a.updatePlaybackRate === 'function') a.updatePlaybackRate(rate);
      else a.playbackRate = rate;
    }
  } catch {
    /* not supported: CSS just keeps its normal speed */
  }
}
/**
 * Animations that start while the game is paused or running at another speed need
 * the same treatment, so keep checking in those states (at normal speed, every new
 * animation already runs at the right rate and nothing needs doing).
 */
function watchAnimations(seamless = false) {
  applyAnimations(seamless);
  const needed = isStopped() || scale !== 1;
  if (needed && !animPoll) animPoll = real.setInterval(applyAnimations, 150);
  if (!needed && animPoll) {
    real.clearInterval(animPoll);
    animPoll = 0;
  }
}

/** Change the clock's state without letting game time jump. */
function change(update: () => void) {
  const before = isStopped();
  vBase = vnow();
  rBase = real.now();
  update();
  // (coming back to the tab: restart CSS animations seamlessly, see applyAnimations)
  watchAnimations(before && !isStopped() && hiddenUntilNow);
  hiddenUntilNow = hidden;
  schedule();
  if (before !== isStopped()) suspendAudio(isStopped());
  listeners.forEach((l) => l());
}

/* ---------- installing ---------- */

export function installGameClock() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  rBase = real.now();
  vBase = rBase;
  hidden = document.hidden;

  performance.now = () => vnow();
  window.requestAnimationFrame = (cb: FrameRequestCallback) => real.raf(() => cb(vnow()));
  window.setTimeout = ((fn: TimerHandler, ms = 0, ...args: unknown[]) => {
    if (typeof fn !== 'function') return real.setTimeout(fn, ms, ...args);
    return addTimer({ due: vnow() + (Number(ms) || 0), fn: fn as GameTimer['fn'], args });
  }) as typeof window.setTimeout;
  window.setInterval = ((fn: TimerHandler, ms = 0, ...args: unknown[]) => {
    if (typeof fn !== 'function') return real.setInterval(fn, ms, ...args);
    const every = Number(ms) || 0;
    return addTimer({ due: vnow() + Math.max(4, every), fn: fn as GameTimer['fn'], args, every });
  }) as typeof window.setInterval;
  window.clearTimeout = ((id?: number) => {
    if (id !== undefined && !timers.delete(id)) real.clearTimeout(id);
  }) as typeof window.clearTimeout;
  window.clearInterval = ((id?: number) => {
    if (id !== undefined && !timers.delete(id)) real.clearInterval(id);
  }) as typeof window.clearInterval;

  // the visitor switched tabs, minimised the window or locked the phone: freeze; back: carry on
  document.addEventListener('visibilitychange', () => {
    if (document.hidden !== hidden) change(() => (hidden = document.hidden));
  });
  // (some browsers restore a page from their back/forward cache without a visibility change)
  window.addEventListener('pageshow', () => {
    if (document.hidden !== hidden) change(() => (hidden = document.hidden));
  });
  if (hidden) change(() => {});
}

/* ---------- for the admin panel ---------- */

export function getSpeed() {
  return scale;
}
/** Paused from the admin panel (not counting a hidden tab). */
export function isPaused() {
  return manual;
}
/** Whether game time is standing still right now, for any reason. */
export function isGameStopped() {
  return isStopped();
}
export function setSpeed(s: number) {
  change(() => (scale = s));
}
export function setPaused(p: boolean) {
  change(() => (manual = p));
}
export function onTimeChange(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

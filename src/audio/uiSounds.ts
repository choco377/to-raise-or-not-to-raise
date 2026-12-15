/**
 * Short interface sounds, generated in the browser: a barely-there tick on hover, a soft
 * wooden tap on buttons, a deeper tap for story decisions (the same for every option),
 * paper / ball / fabric sounds for the objects on the field, and a low swell under
 * "This action will have consequences…", and a phone's notification chime. All follow the mute setting.
 *
 * Buttons choose their sound with data-sfx="click | decision | paper | ball | fabric | none"
 * (default: click). Disabled buttons make no sound; quick repeats don't stack.
 */
import { noiseSource, uiOutput } from './sound';

export type Sfx = 'hover' | 'click' | 'decision' | 'paper' | 'ball' | 'fabric' | 'consequence' | 'notify';

const MIN_GAP: Record<Sfx, number> = { hover: 110, click: 70, decision: 300, paper: 250, ball: 200, fabric: 250, consequence: 1500, notify: 1500 };
const last: Partial<Record<Sfx, number>> = {};
let active = 0;
let played = 0;
let skipped = 0;

function note(kind: Sfx, ok: boolean) {
  // (for checking: how many interface sounds have played, and how many were held back by mute)
  const el = document.documentElement;
  if (ok) {
    played++;
    el.dataset.sfxCount = String(played);
    el.dataset.sfxLast = kind;
  } else {
    skipped++;
    el.dataset.sfxSkipped = String(skipped);
  }
}

/** A short burst of filtered noise through resonant band-passes (a tap on wood, paper, cloth). */
function tap(c: AudioContext, out: AudioNode, t: number, bands: [number, number, number][], dur: number, gain: number) {
  const n = noiseSource(c);
  const env = c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  for (const [f, q, g] of bands) {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = q;
    const bg = c.createGain();
    bg.gain.value = g;
    n.connect(bp).connect(bg).connect(env);
  }
  env.connect(out);
  n.start(t);
  n.stop(t + dur + 0.02);
}

/** A soft low thump (pitch falling), like a muffled knock. */
function thump(c: AudioContext, out: AudioNode, t: number, f0: number, f1: number, dur: number, gain: number) {
  const o = c.createOscillator();
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function playSfx(kind: Sfx) {
  const now = performance.now();
  if (now - (last[kind] ?? -1e9) < MIN_GAP[kind]) return; // quick repeats don't stack
  if (active > 6) return;
  const o = uiOutput();
  if (o === 'muted') return note(kind, false);
  if (!o) return;
  last[kind] = now;
  const { c, out } = o;
  const t = c.currentTime + 0.005;
  let len = 0.1;
  switch (kind) {
    case 'hover':
      tap(c, out, t, [[3400, 2, 1]], 0.018, 0.035);
      len = 0.03;
      break;
    case 'click':
      tap(c, out, t, [[900, 7, 1], [2300, 6, 0.6]], 0.05, 0.22);
      thump(c, out, t, 190, 120, 0.05, 0.08);
      len = 0.08;
      break;
    case 'decision': {
      // deeper and fuller: a low knock with a short, soft tail
      tap(c, out, t, [[320, 6, 1], [950, 5, 0.5]], 0.09, 0.23);
      thump(c, out, t, 96, 52, 0.26, 0.21);
      const n = noiseSource(c);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      n.connect(lp).connect(g).connect(out);
      n.start(t);
      n.stop(t + 0.5);
      len = 0.5;
      break;
    }
    case 'paper': {
      // a page turning: a few soft crinkles sweeping up in pitch
      const n = noiseSource(c);
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(1400, t);
      bp.frequency.exponentialRampToValueAtTime(4800, t + 0.3);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      [0.02, 0.07, 0.12, 0.19, 0.26].forEach((dt, i) => {
        g.gain.linearRampToValueAtTime(i % 2 ? 0.07 : 0.14, t + dt);
        g.gain.linearRampToValueAtTime(0.03, t + dt + 0.03);
      });
      g.gain.linearRampToValueAtTime(0, t + 0.36);
      n.connect(bp).connect(g).connect(out);
      n.start(t);
      n.stop(t + 0.4);
      len = 0.4;
      break;
    }
    case 'ball':
      thump(c, out, t, 150, 78, 0.11, 0.32);
      tap(c, out, t, [[700, 2, 1]], 0.03, 0.1);
      len = 0.12;
      break;
    case 'fabric': {
      // a light rustle of cloth
      const n = noiseSource(c);
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600;
      bp.Q.value = 0.7;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.09);
      g.gain.linearRampToValueAtTime(0.03, t + 0.17);
      g.gain.linearRampToValueAtTime(0.06, t + 0.24);
      g.gain.linearRampToValueAtTime(0, t + 0.4);
      n.connect(bp).connect(g).connect(out);
      n.start(t);
      n.stop(t + 0.42);
      len = 0.42;
      break;
    }
    case 'consequence': {
      // a low, quiet swell: two soft tones an interval apart and a little dark air
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 1.1);
      g.gain.setValueAtTime(1, t + 1.6);
      g.gain.linearRampToValueAtTime(0, t + 3.4);
      g.connect(out);
      for (const [f, a] of [
        [55, 0.07],
        [82.4, 0.05],
        [110.3, 0.018],
      ] as const) {
        const os = c.createOscillator();
        os.frequency.value = f;
        const og = c.createGain();
        og.gain.value = a;
        os.connect(og).connect(g);
        os.start(t);
        os.stop(t + 3.5);
      }
      const n = noiseSource(c);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 240;
      const ng = c.createGain();
      ng.gain.value = 0.06;
      n.connect(lp).connect(ng).connect(g);
      n.start(t);
      n.stop(t + 3.5);
      len = 3.5;
      break;
    }
    case 'notify': {
      // a phone notification: two short bright notes, a fourth apart, through a small speaker
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 500;
      hp.connect(out);
      for (const [dt, f] of [
        [0, 1174.7],
        [0.12, 1568],
      ] as const) {
        for (const [mult, a] of [
          [1, 0.075],
          [2.01, 0.018],
        ] as const) {
          const os = c.createOscillator();
          os.frequency.value = f * mult;
          const g = c.createGain();
          g.gain.setValueAtTime(0, t + dt);
          g.gain.linearRampToValueAtTime(a, t + dt + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.42);
          os.connect(g).connect(hp);
          os.start(t + dt);
          os.stop(t + dt + 0.45);
        }
      }
      len = 0.6;
      break;
    }
  }
  active++;
  window.setTimeout(() => active--, len * 1000 + 50);
  note(kind, true);
}

/* ---------- every button in the game ---------- */

const CLICKABLE = 'button, [role="button"], a[href]';
const isDisabled = (el: Element) => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true';
const kindOf = (el: Element): Sfx | 'none' => ((el.closest('[data-sfx]') as HTMLElement | null)?.dataset.sfx as Sfx | 'none' | undefined) ?? 'click';

let installed = false;
export function installUiSounds() {
  if (installed) return;
  installed = true;
  let hovered: Element | null = null;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = (e.target as Element).closest?.(CLICKABLE);
    if (el === hovered) return;
    hovered = el;
    if (!el || isDisabled(el) || kindOf(el) === 'none') return;
    playSfx('hover');
  });
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest?.(CLICKABLE);
    if (!el || isDisabled(el)) return;
    const kind = kindOf(el);
    if (kind !== 'none') playSfx(kind);
  }, true); // capture: read the button's state before the click changes it
}

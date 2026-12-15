import { useSyncExternalStore } from 'react';
// A real recording of a large crowd chatting (CC0, "large-crowd-medium-distance-stereo" by eguobyte,
// freesound.org/s/360703, via Wikimedia Commons), converted to mono AAC. See README › Credits.
import chatterUrl from '../assets/audio/crowd-chatter.m4a';
// the same recording as a small WAV, only fetched if the browser can't decode AAC
import chatterFallbackUrl from '../assets/audio/crowd-chatter-fallback.wav';

/**
 * Sound for the match scenes, with the Web Audio API: the crowd and the people talking
 * over one another come from a real recording of a crowd chatting (CC0, see below);
 * the referee whistle, footsteps, goal roar and heartbeat are generated in the browser.
 *
 * One AudioContext for the whole site; a SceneSound per screen, which fades out and
 * stops everything it started when the screen goes away. Muting is remembered
 * (in this browser only) and works instantly. If Web Audio isn't available, every
 * call quietly does nothing: the scenes never depend on sound.
 */

const MUTE_KEY = 'to-raise:muted';
const MASTER = 0.85;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = readMuted();
const listeners = new Set<() => void>();

function readMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(ctx.destination);
    // never play while the tab is hidden (the scenes pause too)
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else if (!held) ctx.resume().catch(() => {});
    });
    // browsers start audio only after the visitor has interacted with the page
    const unlock = () => {
      if (ctx && ctx.state === 'suspended' && !document.hidden && !held) ctx.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }
  if (ctx.state === 'suspended' && !document.hidden && !held) ctx.resume().catch(() => {});
  return ctx;
}

let held = false;
/** Development (admin panel): hold all sound while the game is paused. */
export function suspendAudio(hold: boolean) {
  held = hold;
  if (!ctx) return;
  if (hold) ctx.suspend().catch(() => {});
  else if (!document.hidden) ctx.resume().catch(() => {});
}

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    window.localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  } catch {
    /* private mode etc.: the setting just isn't remembered */
  }
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : MASTER, ctx.currentTime, 0.04);
  listeners.forEach((l) => l());
}

export function useMuted() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => muted,
  );
}

/** For short interface sounds: the shared context and an output that follows the mute setting ('muted' / null when there's to be no sound). */
let uiGain: GainNode | null = null;
export function uiOutput(): { c: AudioContext; out: AudioNode } | 'muted' | null {
  if (muted) return 'muted';
  const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
  if (!activated) return null; // browsers allow sound only after the visitor has interacted
  const c = audio();
  if (!c || !master || held) return null;
  if (!uiGain) {
    uiGain = c.createGain();
    uiGain.gain.value = 0.9;
    uiGain.connect(master);
  }
  return { c, out: uiGain };
}

/** Shared white noise for short sounds. */
export function noiseSource(c: AudioContext) {
  return noise(c);
}

/* ---------------------------------------------------------------- */

let chatter: Promise<AudioBuffer | null> | null = null;
let chatterBytes: Promise<ArrayBuffer> | null = null;
const fetchBytes = (url: string) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));

/** Start downloading the crowd recording early (on page load), so the first match scene never waits for it. */
export function preloadSounds() {
  if (!chatterBytes) {
    chatterBytes = fetchBytes(chatterUrl);
    chatterBytes.catch(() => {});
  }
}

/** The crowd recording, decoded once and shared. Resolves to null if it can't be loaded. */
function loadChatter(c: AudioContext) {
  if (!chatter) {
    const decode = (b: ArrayBuffer) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(b, res, rej));
    preloadSounds();
    chatter = chatterBytes!
      .then(decode)
      .catch(() => fetchBytes(chatterFallbackUrl).then(decode))
      .catch(() => null);
  }
  return chatter;
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  s.loopStart = Math.random();
  return s;
}

/**
 * The sound of one screen. Create it when the screen mounts and call dispose() when
 * it unmounts. All methods are safe to call when audio isn't available.
 */
export class SceneSound {
  private c: AudioContext | null;
  private out: GainNode | null = null;
  private amb: GainNode | null = null;
  private ambLp: BiquadFilterNode | null = null;
  private near: GainNode | null = null;
  private nearLp: BiquadFilterNode | null = null;
  private far: GainNode | null = null;
  private heart: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private disposed = false;
  /** How many sounds have been started (handy for checking that the scene makes sound). */
  events = 0;

  constructor() {
    this.c = audio();
    const c = this.c;
    if (!c || !master) return;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.gain.setTargetAtTime(1, c.currentTime, 0.15);
    this.out.connect(master);
    // crowd → muffling low-pass → out
    this.ambLp = c.createBiquadFilter();
    this.ambLp.type = 'lowpass';
    this.ambLp.frequency.value = 5000;
    this.amb = c.createGain();
    this.amb.gain.value = 0;
    this.amb.connect(this.ambLp).connect(this.out);
    // nearby voices (stay clear; a little duller when you look away)
    this.nearLp = c.createBiquadFilter();
    this.nearLp.type = 'lowpass';
    this.nearLp.frequency.value = 9000;
    this.near = c.createGain();
    this.near.connect(this.nearLp).connect(this.out);
    // far voices: dull, with a short echo
    const farLp = c.createBiquadFilter();
    farLp.type = 'lowpass';
    farLp.frequency.value = 1500;
    this.far = c.createGain();
    this.far.gain.value = 0.55;
    const echo = c.createDelay(1);
    echo.delayTime.value = 0.21;
    const echoGain = c.createGain();
    echoGain.gain.value = 0.28;
    this.far.connect(farLp);
    farLp.connect(this.out);
    farLp.connect(echo).connect(echoGain).connect(this.out);
    // heartbeat
    this.heart = c.createGain();
    this.heart.gain.value = 0;
    this.heart.connect(this.out);
  }

  private get ok() {
    return !!this.c && !!this.out && !this.disposed;
  }

  private track<T extends AudioScheduledSourceNode>(s: T): T {
    this.sources.push(s);
    s.onended = () => {
      this.sources = this.sources.filter((x) => x !== s);
    };
    return s;
  }

  private panner(pan: number, to: AudioNode): AudioNode {
    const c = this.c!;
    if (!c.createStereoPanner) return to;
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(to);
    return p;
  }

  /** The crowd in the stands: real chatter (or, if the recording can't load, a soft murmur). level 0–1. */
  startCrowd(level = 1) {
    if (!this.ok) return;
    const c = this.c!;
    this.setCrowd(level, 0.6);
    loadChatter(c).then((buf) => {
      if (!this.ok) return;
      if (!buf) return this.noiseCrowd();
      // two copies from different points, so it never sounds like a loop
      for (const [gain, rate, cut] of [
        [0.55, 1, 2600],
        [0.35, 0.94, 1800],
      ] as const) {
        const src = this.track(c.createBufferSource());
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = rate;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = cut;
        const g = c.createGain();
        g.gain.value = gain;
        src.connect(lp).connect(g).connect(this.amb!);
        src.start(c.currentTime + 0.02, Math.random() * buf.duration);
      }
      this.events++;
    });
  }

  private noiseCrowd() {
    const c = this.c!;
    for (const [freq, q, rate] of [
      [420, 0.6, 0.13],
      [1150, 0.9, 0.29],
      [2300, 1.2, 0.47],
    ] as const) {
      const n = this.track(noise(c));
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      const g = c.createGain();
      g.gain.value = freq > 2000 ? 0.05 : 0.11;
      const lfo = this.track(c.createOscillator());
      lfo.frequency.value = rate;
      const depth = c.createGain();
      depth.gain.value = g.gain.value * 0.45;
      lfo.connect(depth).connect(g.gain);
      n.connect(bp).connect(g).connect(this.amb!);
      n.start();
      lfo.start();
    }
    this.events++;
  }

  /* ---------- people talking over one another, near you ---------- */

  private talkers = new Map<string, { gain: GainNode; accent: GainNode; pan: StereoPannerNode | null }>();

  /**
   * A "talker": real voices from the crowd recording, filtered to the speech band and
   * placed at one person. Several together sound like people talking over one another;
   * the speech bubbles carry the actual words. far: across the pitch (dull, echoing).
   */
  addTalker(id: string, opts: { far?: boolean; rate?: number } = {}) {
    if (!this.ok || this.talkers.has(id)) return;
    const c = this.c!;
    const gain = c.createGain();
    gain.gain.value = 0;
    const accent = c.createGain();
    accent.gain.value = 1;
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    const bus = opts.far ? this.far! : this.near!;
    if (pan) gain.connect(accent).connect(pan).connect(bus);
    else gain.connect(accent).connect(bus);
    this.talkers.set(id, { gain, accent, pan });
    loadChatter(c).then((buf) => {
      if (!buf || !this.ok) return;
      const src = this.track(c.createBufferSource());
      src.buffer = buf;
      src.loop = true;
      // a little faster and higher reads as closer, more agitated voices; each person differs
      src.playbackRate.value = opts.rate ?? 1.04 + Math.random() * 0.1;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 280;
      const peak = c.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.value = 1500 + Math.random() * 600;
      peak.Q.value = 0.9;
      peak.gain.value = 7;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = opts.far ? 1700 : 4200;
      src.connect(hp).connect(peak).connect(lp).connect(gain);
      src.start(c.currentTime + 0.02, Math.random() * buf.duration);
      this.events++;
    });
  }

  /** How loud a talker is (0–1, eased) and where they are (−1 left … 1 right). */
  setTalker(id: string, level: number, pan = 0) {
    const tk = this.talkers.get(id);
    if (!tk || !this.ok) return;
    const t = this.c!.currentTime;
    tk.gain.gain.setTargetAtTime(Math.max(0, level) * 1.6, t, 0.12);
    tk.pan?.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, pan)), t, 0.1);
  }

  /** A talker raises their voice for a moment (when their line appears). */
  accent(id: string, ms: number, amount = 1) {
    const tk = this.talkers.get(id);
    if (!tk || !this.ok) return;
    const c = this.c!;
    const t = c.currentTime + 0.01;
    const peak = 1 + 1.8 * amount;
    const g = tk.accent.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(peak, t + 0.08);
    g.setTargetAtTime(peak * 0.7, t + 0.2, 0.3);
    g.setTargetAtTime(1, t + ms / 1000, 0.25);
    this.events++;
  }

  /** Crowd loudness 0–1, eased over `seconds`. */
  setCrowd(level: number, seconds = 0.8) {
    if (!this.ok) return;
    this.amb!.gain.setTargetAtTime(level * 0.9, this.c!.currentTime, seconds / 3);
  }

  /** Overwhelmed: 0 (normal) … 1 (the crowd sounds muffled and far away). */
  setMuffle(k: number) {
    if (!this.ok) return;
    const f = 5000 * Math.pow(600 / 5000, Math.max(0, Math.min(1, k)));
    this.ambLp!.frequency.setTargetAtTime(f, this.c!.currentTime, 0.25);
  }

  /** Looking away: the voices around you sound a little further off. */
  setDistant(away: boolean) {
    if (!this.ok) return;
    const t = this.c!.currentTime;
    this.nearLp!.frequency.setTargetAtTime(away ? 1800 : 9000, t, 0.15);
    this.near!.gain.setTargetAtTime(away ? 0.6 : 1, t, 0.15);
  }

  /** Heartbeat loudness 0–1. */
  setHeart(level: number) {
    if (!this.ok) return;
    this.heart!.gain.setTargetAtTime(level * 0.55, this.c!.currentTime, 0.4);
  }

  /** One heartbeat (lub-dub). */
  beat() {
    if (!this.ok) return;
    const c = this.c!;
    const t = c.currentTime + 0.01;
    for (const [dt, amp] of [
      [0, 1],
      [0.22, 0.65],
    ] as const) {
      const o = this.track(c.createOscillator());
      o.frequency.setValueAtTime(62, t + dt);
      o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.14);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t + dt);
      g.gain.linearRampToValueAtTime(amp, t + dt + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.2);
      o.connect(g).connect(this.heart!);
      o.start(t + dt);
      o.stop(t + dt + 0.25);
    }
    this.events++;
  }

  /** The referee's whistle: one long blast, or two short ones. */
  whistle(kind: 'long' | 'double' = 'long', gain = 1) {
    if (!this.ok) return;
    const c = this.c!;
    const blasts: [number, number][] = kind === 'long' ? [[0, 0.8]] : [[0, 0.16], [0.26, 0.2]];
    for (const [dt, dur] of blasts) {
      const t = c.currentTime + 0.01 + dt;
      const env = c.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.2 * gain, t + 0.02);
      env.gain.setValueAtTime(0.2 * gain, t + dur - 0.05);
      env.gain.linearRampToValueAtTime(0, t + dur);
      env.connect(this.out!);
      const o = this.track(c.createOscillator());
      o.frequency.setValueAtTime(3150, t);
      o.frequency.linearRampToValueAtTime(3050, t + dur);
      // the pea inside the whistle: a fast flutter
      const flutter = c.createGain();
      flutter.gain.value = 0.6;
      const lfo = this.track(c.createOscillator());
      lfo.frequency.value = 31;
      const lfoDepth = c.createGain();
      lfoDepth.gain.value = 0.4;
      lfo.connect(lfoDepth).connect(flutter.gain);
      o.connect(flutter).connect(env);
      const n = this.track(noise(c));
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3200;
      bp.Q.value = 4;
      const ng = c.createGain();
      ng.gain.value = 0.25;
      n.connect(bp).connect(ng).connect(env);
      for (const s of [o, lfo, n]) {
        s.start(t);
        s.stop(t + dur + 0.02);
      }
    }
    this.events++;
  }

  /** A goal: the crowd swells, then settles. */
  cheer() {
    if (!this.ok) return;
    const c = this.c!;
    const t = c.currentTime + 0.01;
    for (const [freq, amp] of [
      [650, 0.22],
      [1400, 0.14],
    ] as const) {
      const n = this.track(noise(c));
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 0.8;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.45);
      g.gain.setValueAtTime(amp, t + 1.6);
      g.gain.exponentialRampToValueAtTime(0.001, t + 5.5);
      n.connect(bp).connect(g).connect(this.amb!);
      n.start(t);
      n.stop(t + 5.6);
    }
    this.events++;
  }

  /** A footstep on grass. gain 0–1, pan −1…1. */
  footstep(gain: number, pan = 0) {
    if (!this.ok || gain < 0.02) return;
    const c = this.c!;
    const t = c.currentTime + 0.005;
    const dest = this.panner(pan, this.out!);
    const n = this.track(noise(c));
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 140;
    const g = c.createGain();
    const a = Math.min(1, gain) * 0.35;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    n.connect(lp).connect(hp).connect(g).connect(dest);
    n.start(t);
    n.stop(t + 0.1);
    const o = this.track(c.createOscillator());
    o.frequency.value = 75;
    const og = c.createGain();
    og.gain.setValueAtTime(a * 0.8, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    o.connect(og).connect(dest);
    o.start(t);
    o.stop(t + 0.06);
    this.events++;
  }

  /* ---------- a quiet room at night ---------- */

  private night: GainNode | null = null;
  private nightTimer = 0;

  /**
   * A bedroom at night: a very soft room tone, and now and then a cricket outside the
   * window. level 0–1, eased in.
   */
  startNight(level = 1) {
    if (!this.ok || this.night) return;
    const c = this.c!;
    const g = c.createGain();
    g.gain.value = 0;
    g.connect(this.out!);
    this.night = g;
    // room tone: barely-there low noise
    const n = this.track(noise(c));
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const tone = c.createGain();
    tone.gain.value = 0.07;
    n.connect(lp).connect(tone).connect(g);
    n.start();
    // a cricket, far off: a few quick pulses
    const chirp = () => {
      if (!this.ok) return;
      const t = c.currentTime + 0.02;
      const o = this.track(c.createOscillator());
      o.frequency.value = 4200 + Math.random() * 600;
      const cg = c.createGain();
      cg.gain.value = 0;
      const pulses = 3 + Math.floor(Math.random() * 3);
      const peak = 0.009 + Math.random() * 0.009;
      for (let i = 0; i < pulses; i++) {
        const a = t + i * 0.058;
        cg.gain.setValueAtTime(0, a);
        cg.gain.linearRampToValueAtTime(peak, a + 0.012);
        cg.gain.linearRampToValueAtTime(0, a + 0.036);
      }
      o.connect(cg).connect(this.panner(Math.random() * 1.2 - 0.6, g));
      o.start(t);
      o.stop(t + pulses * 0.058 + 0.06);
      this.events++;
    };
    const loop = () => {
      chirp();
      this.nightTimer = window.setTimeout(loop, 1600 + Math.random() * 3200);
    };
    this.nightTimer = window.setTimeout(loop, 1200);
    this.setNight(level, 2.5);
    this.events++;
  }

  /** The night sounds' level (0–1), eased over `seconds`. */
  setNight(level: number, seconds = 1) {
    if (!this.ok || !this.night) return;
    this.night.gain.setTargetAtTime(Math.max(0, level), this.c!.currentTime, seconds / 3);
  }

  /** Fade everything out and stop it. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    window.clearTimeout(this.nightTimer);
    const c = this.c;
    if (!c || !this.out) return;
    this.out.gain.cancelScheduledValues(c.currentTime);
    this.out.gain.setTargetAtTime(0, c.currentTime, 0.06);
    const sources = this.sources;
    const out = this.out;
    window.setTimeout(() => {
      for (const s of sources) {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      }
      out.disconnect();
    }, 400);
  }
}

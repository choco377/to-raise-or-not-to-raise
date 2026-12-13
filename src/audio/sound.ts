import { useSyncExternalStore } from 'react';

/**
 * Sound for the match scenes, made entirely in the browser with the Web Audio API
 * (no audio files): a referee whistle, footsteps, a crowd murmur, shouted voices,
 * a heartbeat. Everything here is original, generated sound.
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
      else ctx.resume().catch(() => {});
    });
    // browsers start audio only after the visitor has interacted with the page
    const unlock = () => {
      if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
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

/* ---------------------------------------------------------------- */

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

const VOWELS: Record<string, [number, number, number]> = {
  a: [780, 1200, 2600],
  e: [520, 1750, 2600],
  i: [360, 2100, 2900],
  o: [520, 900, 2500],
  u: [400, 950, 2400],
};

export interface VoiceOptions {
  /** Base pitch of the voice (Hz). */
  pitch: number;
  /** Loudness 0–1 (before distance). */
  gain?: number;
  /** −1 (left) … 1 (right). */
  pan?: number;
  /** Far away (a coach across the pitch): duller, with a little echo. */
  far?: boolean;
  /** A strained, shouted voice (vs. a calm one). */
  shout?: boolean;
  /** Cut the voice off this many seconds in (an interrupted sentence). */
  cutAt?: number;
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

  /** The crowd in the stands: a soft, slowly shifting murmur. level 0–1. */
  startCrowd(level = 1) {
    if (!this.ok) return;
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
    this.setCrowd(level, 0.6);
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

  /**
   * A voice saying a short line: not real words, but the rhythm, pitch and vowels of
   * the line, so it sounds like someone speaking or shouting it. Returns its length (s).
   */
  voice(text: string, o: VoiceOptions): number {
    const words = text.toLowerCase().match(/[a-z']+/g) ?? ['a'];
    const syll: string[] = [];
    for (const w of words) {
      const groups = w.match(/[aeiouy]+/g) ?? ['a'];
      for (const g of groups.slice(0, 3)) syll.push(g.replace('y', 'i')[0]);
    }
    const n = Math.max(1, Math.min(9, syll.length));
    const sylDur = o.shout ? 0.17 : 0.14;
    const total = n * sylDur + 0.08;
    if (!this.ok) return total;
    const c = this.c!;
    const t0 = c.currentTime + 0.01;
    const end = o.cutAt !== undefined ? Math.min(total, o.cutAt) : total;
    const bus = o.far ? this.far! : this.near!;
    const dest = this.panner(o.pan ?? 0, bus);
    const env = c.createGain();
    env.gain.value = 0;
    env.connect(dest);
    const src = this.track(c.createOscillator());
    src.type = 'sawtooth';
    const shaper = c.createWaveShaper();
    if (o.shout) {
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * 2 - 1;
        curve[i] = Math.tanh(x * 2.2);
      }
      shaper.curve = curve;
    }
    const breath = this.track(noise(c));
    const breathGain = c.createGain();
    breathGain.gain.value = o.shout ? 0.18 : 0.08;
    const formants = [0, 1, 2].map((k) => {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = [7, 11, 14][k];
      const g = c.createGain();
      g.gain.value = [1, 0.55, 0.22][k];
      shaper.connect(f);
      breathGain.connect(f);
      f.connect(g).connect(env);
      return f;
    });
    src.frequency.setValueAtTime(o.pitch, t0);
    src.connect(shaper);
    breath.connect(breathGain);
    const peak = (o.gain ?? 1) * (o.shout ? 0.5 : 0.32);
    const question = text.includes('?');
    const exclaim = text.includes('!');
    for (let i = 0; i < n; i++) {
      const ts = t0 + i * sylDur;
      if (ts >= t0 + end) break;
      const v = VOWELS[syll[i]] ?? VOWELS.a;
      formants.forEach((f, k) => f.frequency.setTargetAtTime(v[k], ts, 0.015));
      // pitch: a little up and down through the line; up at the end of a question
      const last = i === n - 1;
      const contour = 1 + 0.08 * Math.sin(i * 1.7) + (last && question ? 0.22 : 0) + (exclaim && i === 0 ? 0.1 : 0) - (last && !question ? 0.08 : 0);
      src.frequency.setTargetAtTime(o.pitch * contour * (o.shout ? 1.15 : 1), ts, 0.03);
      env.gain.setTargetAtTime(peak * (i === 0 && exclaim ? 1.15 : 1), ts, 0.012);
      env.gain.setTargetAtTime(peak * 0.25, ts + sylDur * 0.72, 0.02);
    }
    env.gain.setTargetAtTime(0, t0 + end - 0.02, o.cutAt !== undefined && o.cutAt < total ? 0.005 : 0.03);
    src.start(t0);
    breath.start(t0);
    src.stop(t0 + end + 0.2);
    breath.stop(t0 + end + 0.2);
    this.events++;
    return total;
  }

  /** Fade everything out and stop it. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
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

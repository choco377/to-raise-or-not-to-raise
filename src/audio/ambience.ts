/**
 * Background ambience: the quiet sounds of a place, underneath everything else.
 *
 *   night    the bedroom at night: a soft room tone, a cricket now and then, once in a
 *            while a car far off or a breath of wind outside the window
 *   morning  the bedroom in the morning: a brighter room tone, a distant road, birds
 *   field    a youth soccer field before the match: light wind, people chatting in the
 *            distance, a few conversations nearby, balls being kicked in the warm-up,
 *            someone jogging past
 *
 * There is only ever one of each, shared by the whole game: screens just say which
 * ambience they want and how loud (src/audio/screenAmbience.ts, plus a few in-scene
 * changes), and it crossfades. Nothing doubles up when screens change or the game
 * restarts.
 *
 * Everything here is generated in the browser except the field's distant chatter,
 * which uses the same CC0 crowd recording as the match (see README › Credits). The
 * occasional sounds come at random intervals, with random placement, pitch and
 * loudness, so nothing repeats in an obvious loop. All of it follows the mute button
 * (it plays through the same master output) and stops while the game is paused.
 */
import { ambienceBus, crowdRecording, noiseSource } from './sound';

export type AmbienceKind = 'night' | 'morning' | 'field';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** A gain that fades smoothly, and knows its own value at any moment (the same in every browser). */
class Fader {
  private v0 = 0;
  private v1 = 0;
  private t0 = 0;
  private t1 = 0;
  constructor(
    private c: AudioContext,
    readonly node: GainNode,
  ) {
    node.gain.value = 0;
  }
  private at(t: number) {
    if (t >= this.t1) return this.v1;
    if (t <= this.t0) return this.v0;
    return this.v0 + ((this.v1 - this.v0) * (t - this.t0)) / (this.t1 - this.t0);
  }
  get target() {
    return this.v1;
  }
  to(value: number, seconds: number) {
    const t = this.c.currentTime;
    const v = this.at(t);
    const d = Math.max(0.05, seconds);
    const p = this.node.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
    p.linearRampToValueAtTime(value, t + d);
    [this.v0, this.v1, this.t0, this.t1] = [v, value, t, t + d];
  }
}

let events = 0;
function counted() {
  events++;
  document.documentElement.dataset.ambienceEvents = String(events);
}

/** One place's sounds: a few continuous layers, plus occasional sounds at random intervals. */
abstract class Bed {
  readonly fader: Fader;
  protected readonly out: GainNode;
  private sources = new Set<AudioScheduledSourceNode>();
  private timers = new Set<number>();
  protected alive = true;
  stopTimer = 0;

  constructor(
    protected c: AudioContext,
    bus: AudioNode,
  ) {
    this.out = c.createGain();
    this.out.connect(bus);
    this.fader = new Fader(c, this.out);
  }

  abstract start(): void;

  /** Keep a sound source so it can be stopped with the rest. */
  protected keep<T extends AudioScheduledSourceNode>(s: T): T {
    this.sources.add(s);
    s.addEventListener('ended', () => this.sources.delete(s));
    return s;
  }

  /** Every so often (a random wait between min and max ms), call fn. */
  protected every(minMs: number, maxMs: number, fn: () => void, firstMs = rand(minMs, maxMs)) {
    const run = (wait: number) => {
      const id = window.setTimeout(() => {
        this.timers.delete(id);
        if (!this.alive) return;
        // no point making sounds no one can hear (faded out or muted by the scene)
        if (this.fader.target > 0.001) fn();
        run(rand(minMs, maxMs));
      }, wait);
      this.timers.add(id);
    };
    run(firstMs);
  }

  protected panTo(pan: number, to: AudioNode): AudioNode {
    if (!this.c.createStereoPanner) return to;
    const p = this.c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(to);
    return p;
  }

  protected filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  /** A steady, barely-there hum of a room (filtered noise). */
  protected roomTone(cutoff: number, gain: number) {
    const n = this.keep(noiseSource(this.c));
    const g = this.c.createGain();
    g.gain.value = gain;
    n.connect(this.filter('lowpass', cutoff)).connect(g).connect(this.out);
    n.start();
  }

  /** A car going by on a road some way off: a low swell of tyre noise moving across. */
  protected carPass(peak: number) {
    const c = this.c;
    const t = c.currentTime + 0.05;
    const dur = rand(6, 10);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const n = this.keep(noiseSource(c));
    const lp = this.filter('lowpass', 240, 0.5);
    lp.frequency.setValueAtTime(240, t);
    lp.frequency.linearRampToValueAtTime(rand(520, 720), t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(240, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0, t + dur);
    let dest: AudioNode = this.out;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.setValueAtTime(-0.7 * dir, t);
      p.pan.linearRampToValueAtTime(0.7 * dir, t + dur);
      p.connect(this.out);
      dest = p;
    }
    n.connect(lp).connect(g).connect(dest);
    n.start(t);
    n.stop(t + dur + 0.1);
    counted();
  }

  /** A breath of wind. */
  protected breeze(peak: number, centre = 650) {
    const c = this.c;
    const t = c.currentTime + 0.05;
    const dur = rand(4.5, 8);
    const n = this.keep(noiseSource(c));
    const bp = this.filter('bandpass', centre * rand(0.85, 1.2), 0.45);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak * rand(0.6, 1), t + dur * rand(0.35, 0.55));
    g.gain.linearRampToValueAtTime(0, t + dur);
    n.connect(bp).connect(g).connect(this.panTo(rand(-0.5, 0.5), this.out));
    n.start(t);
    n.stop(t + dur + 0.1);
    counted();
  }

  /** Stop everything (after it has faded out). */
  stop() {
    this.alive = false;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    window.clearTimeout(this.stopTimer);
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    this.sources.clear();
    this.out.disconnect();
  }
}

/* ---------------------------------------------------------------- */

class NightBed extends Bed {
  start() {
    this.roomTone(320, 0.07);
    this.every(1600, 4800, () => this.cricket(), 1200);
    this.every(30000, 70000, () => this.carPass(0.018), rand(9000, 22000));
    this.every(18000, 42000, () => this.breeze(0.016), rand(5000, 12000));
  }

  /** A cricket outside the window: a few quick pulses. */
  private cricket() {
    const c = this.c;
    const t = c.currentTime + 0.02;
    const o = this.keep(c.createOscillator());
    o.frequency.value = 4200 + Math.random() * 600;
    const g = c.createGain();
    g.gain.value = 0;
    const pulses = 3 + Math.floor(Math.random() * 3);
    const peak = 0.009 + Math.random() * 0.009;
    for (let i = 0; i < pulses; i++) {
      const a = t + i * 0.058;
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(peak, a + 0.012);
      g.gain.linearRampToValueAtTime(0, a + 0.036);
    }
    o.connect(g).connect(this.panTo(rand(-0.6, 0.6), this.out));
    o.start(t);
    o.stop(t + pulses * 0.058 + 0.06);
    counted();
  }
}

class MorningBed extends Bed {
  private space: AudioNode | null = null;

  start() {
    this.roomTone(520, 0.05);
    // a road somewhere in the distance
    const n = this.keep(noiseSource(this.c));
    const g = this.c.createGain();
    g.gain.value = 0.03;
    n.connect(this.filter('lowpass', 170)).connect(g).connect(this.out);
    n.start();
    // the birds are outside: a little softened, with a faint echo off the houses
    const lp = this.filter('lowpass', 6500);
    const echo = this.c.createDelay(0.5);
    echo.delayTime.value = 0.12;
    const fb = this.c.createGain();
    fb.gain.value = 0.22;
    lp.connect(this.out);
    lp.connect(echo).connect(fb).connect(this.out);
    this.space = lp;
    this.every(2600, 8500, () => this.birds(), 900);
    this.every(35000, 80000, () => this.carPass(0.012), rand(12000, 25000));
  }

  /** A bird calls (and sometimes another answers). */
  private birds() {
    const species = Math.floor(Math.random() * 3);
    const pan = rand(-0.8, 0.8);
    const gain = rand(0.006, 0.016);
    this.call(species, pan, gain, 0);
    if (Math.random() < 0.35) this.call(species, -pan * rand(0.5, 1), gain * rand(0.5, 0.8), rand(0.8, 2));
  }

  private call(species: number, pan: number, gain: number, delay: number) {
    const c = this.c;
    const dest = this.panTo(pan, this.space!);
    let t = c.currentTime + 0.03 + delay;
    const pitch = rand(0.9, 1.12);
    const note = (f0: number, f1: number, dur: number, vib = 0) => {
      const o = this.keep(c.createOscillator());
      o.frequency.setValueAtTime(f0 * pitch, t);
      o.frequency.exponentialRampToValueAtTime(f1 * pitch, t + dur);
      if (vib) {
        const m = this.keep(c.createOscillator());
        m.frequency.value = rand(35, 55);
        const mg = c.createGain();
        mg.gain.value = vib;
        m.connect(mg).connect(o.frequency);
        m.start(t);
        m.stop(t + dur + 0.02);
      }
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur / 4));
      g.gain.setValueAtTime(gain, t + dur * 0.6);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    if (species === 0) {
      // "chip chip chip"
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        note(4300, 3100, 0.08);
        t += rand(0.12, 0.16);
      }
    } else if (species === 1) {
      // a quick trill
      const n = 6 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) {
        note(i % 2 ? 3500 : 3900, i % 2 ? 3900 : 3500, 0.045, 90);
        t += 0.058;
      }
    } else {
      // a slow two-note whistle
      note(2500, 3300, 0.22);
      t += 0.32;
      note(3300, 2700, 0.28);
    }
    counted();
  }
}

class FieldBed extends Bed {
  private wind: GainNode | null = null;
  private recording: AudioBuffer | null = null;

  start() {
    const c = this.c;
    // light wind across an open field, rising and falling
    const n = this.keep(noiseSource(c));
    this.wind = c.createGain();
    this.wind.gain.value = 0.035;
    n.connect(this.filter('highpass', 110)).connect(this.filter('lowpass', 720)).connect(this.wind).connect(this.out);
    n.start();
    this.every(2500, 6500, () => this.wind?.gain.setTargetAtTime(rand(0.02, 0.06), this.c.currentTime, rand(0.8, 1.8)), 1500);
    this.every(20000, 45000, () => this.breeze(0.03, 900), rand(6000, 14000));
    // the people: parents and friends chatting along the touchline, far off
    crowdRecording(c).then((buf) => {
      if (!buf || !this.alive) return;
      this.recording = buf;
      for (const [pan, gain, cut, rate] of [
        [-0.45, 0.065, 1300, 0.97],
        [0.5, 0.05, 1100, 1.02],
      ] as const) {
        const src = this.keep(c.createBufferSource());
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = rate;
        const g = c.createGain();
        g.gain.value = gain;
        src.connect(this.filter('lowpass', cut)).connect(g).connect(this.panTo(pan, this.out));
        src.start(c.currentTime + 0.05, Math.random() * buf.duration);
      }
      counted();
    });
    // and nearer: a conversation, players warming up, someone jogging past
    this.every(5000, 13000, () => this.conversation(), 2500);
    this.every(1400, 5200, () => this.kick(), 900);
    this.every(6000, 16000, () => this.jog(), 4000);
  }

  /** A few seconds of people talking, somewhere around the field. */
  private conversation() {
    const buf = this.recording;
    if (!buf) return;
    const c = this.c;
    const t = c.currentTime + 0.05;
    const dur = rand(2, 4.5);
    const src = this.keep(c.createBufferSource());
    src.buffer = buf;
    src.playbackRate.value = rand(0.95, 1.08);
    const peak = this.filter('peaking', rand(1400, 1900), 0.9);
    peak.gain.value = 6;
    const g = c.createGain();
    const level = rand(0.04, 0.085);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.35);
    g.gain.setValueAtTime(level, t + dur - 0.45);
    g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(this.filter('highpass', 300)).connect(peak).connect(this.filter('lowpass', rand(2400, 3400))).connect(g).connect(this.panTo(rand(-0.85, 0.85), this.out));
    src.start(t, Math.random() * Math.max(0, buf.duration - dur - 1), dur + 0.1);
    counted();
  }

  /** A ball being kicked in the warm-up (often passed back a moment later). */
  private kick(pan = rand(-0.9, 0.9), gain = rand(0.025, 0.075), reply = Math.random() < 0.45) {
    const c = this.c;
    const t = c.currentTime + 0.03;
    // further away = quieter and duller
    const dest = this.filter('lowpass', 1500 + (gain / 0.075) * 3000);
    dest.connect(this.panTo(pan, this.out));
    const n = this.keep(noiseSource(c));
    const bp = this.filter('bandpass', rand(900, 1300), 0.9);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(gain, t + 0.002);
    ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.07);
    n.connect(bp).connect(ng).connect(dest);
    n.start(t);
    n.stop(t + 0.09);
    const o = this.keep(c.createOscillator());
    o.frequency.setValueAtTime(rand(150, 180), t);
    o.frequency.exponentialRampToValueAtTime(80, t + 0.09);
    const og = c.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(gain * 1.2, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.11);
    o.connect(og).connect(dest);
    o.start(t);
    o.stop(t + 0.13);
    counted();
    if (reply) {
      const back = pan + rand(-0.9, 0.9);
      window.setTimeout(() => this.fader.target > 0.001 && this.kick(back, gain * rand(0.6, 1.1), false), rand(1100, 2300));
    }
  }

  /** Someone jogging past on the grass. */
  private jog() {
    const c = this.c;
    const steps = 5 + Math.floor(Math.random() * 6);
    const gap = rand(0.27, 0.33);
    const gain = rand(0.02, 0.045);
    const from = rand(-0.8, 0.8);
    const to = from + rand(-0.6, 0.6);
    for (let i = 0; i < steps; i++) {
      const t = c.currentTime + 0.05 + i * gap + rand(-0.015, 0.015);
      const k = i / (steps - 1);
      const level = gain * Math.sin(Math.PI * (0.15 + 0.7 * k)); // closer in the middle of the run
      const n = this.keep(noiseSource(c));
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
      n.connect(this.filter('lowpass', 800)).connect(this.filter('highpass', 130)).connect(g).connect(this.panTo(from + (to - from) * k, this.out));
      n.start(t);
      n.stop(t + 0.1);
    }
    counted();
  }
}

/* ---------------------------------------------------------------- */

const MAKE: Record<AmbienceKind, (c: AudioContext, bus: AudioNode) => Bed> = {
  night: (c, b) => new NightBed(c, b),
  morning: (c, b) => new MorningBed(c, b),
  field: (c, b) => new FieldBed(c, b),
};

const beds = new Map<AmbienceKind, Bed>();
let bus: GainNode | null = null;
let wanted: { kind: AmbienceKind | null; level: number } = { kind: null, level: 0 };

function report() {
  const el = document.documentElement;
  el.dataset.ambience = wanted.kind ? `${wanted.kind}:${+wanted.level.toFixed(2)}` : 'none';
  el.dataset.ambienceBeds = [...beds.keys()].join(',');
}

/**
 * Which ambience to play and how loud (0–1), fading over `seconds`. null fades it all out.
 * Any other ambience that is playing fades out at the same time (a crossfade).
 */
export function setAmbience(kind: AmbienceKind | null, level = 1, seconds = 1.5) {
  wanted = { kind, level };
  // nothing playing and nothing wanted (e.g. the title screen at first): don't wake the audio
  if (!kind && beds.size === 0) return report();
  const a = ambienceBus();
  if (a && !bus) {
    bus = a.c.createGain();
    bus.gain.value = 1;
    bus.connect(a.out);
  }
  if (a && bus) {
    for (const [k, b] of beds) {
      if (k === kind) continue;
      if (b.fader.target === 0 && b.stopTimer) continue; // already on its way out
      b.fader.to(0, seconds);
      window.clearTimeout(b.stopTimer);
      b.stopTimer = window.setTimeout(() => {
        b.stop();
        if (beds.get(k) === b) beds.delete(k);
        report();
      }, seconds * 1000 + 600);
    }
    if (kind) {
      let b = beds.get(kind);
      if (!b) {
        b = MAKE[kind](a.c, bus);
        beds.set(kind, b);
        b.start();
      }
      window.clearTimeout(b.stopTimer);
      b.stopTimer = 0;
      b.fader.to(Math.max(0, level), seconds);
    }
  }
  report();
}

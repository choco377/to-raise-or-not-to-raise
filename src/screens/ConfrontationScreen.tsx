import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import SoundToggle from '../components/SoundToggle';
import MatchView, { type Look } from '../components/match/MatchView';
import { project, standingLens, type CamState } from '../components/match/camera';
import { along } from '../components/match/world';
import { SceneSound } from '../audio/sound';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { Key, Mover } from '../story/scenes/match1';
import { BRANCHES, CONFRONT_T, confrontation as content, styleOf, type Actor, type Branch, type Confronting, type Line, type Response } from '../story/scenes/confrontation';
import SpeechBubble, { bubbleSize, seedOf, type BubbleStyle } from '../components/SpeechBubble';
import type { ConfrontationResult, GameState } from '../story/gameState';
import type { ScreenId, ScreenProps } from './types';
import './MatchScreen.css';
import './ConfrontationScreen.css';

type Phase = 'build' | 'choose' | 'respond' | 'end' | 'remember';

const EYE = 1.68;
const LOOK_YAW = (38 * Math.PI) / 180;
const LOWER_PITCH = (27 * Math.PI) / 180;
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoother = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const holdFor = (l: Line) => l.hold ?? Math.min(2600, Math.max(1400, 900 + 45 * l.text.length));

function stepLook(looks: [number, Look][], t: number): Look {
  let cur = looks[0][1];
  for (const [at, l] of looks) if (t >= at) cur = l;
  return cur;
}

interface Bubble {
  key: string;
  who: string;
  text: string;
  at: number;
  until: number;
  style: BubbleStyle;
  line: Line;
}

interface Live {
  t: number;
  phase: Phase;
  response: Response | null;
  tr: number; // when you responded
  te: number; // when the aftermath began
  lookTarget: 0 | 1;
  lookFrom: number;
  lookStart: number; // scene time the current turn began
  looked: boolean;
  glanceAt: number | null;
  attn: number; // smoothed head turn toward whoever is talking (rad)
  avert: number; // smoothed: looking slightly away (ignoring them)
  prevYaw: number;
  prevPitch: number;
  fired: Set<string>;
  bubbles: Bubble[];
  lastSpeaker: string | null;
  nextBeat: number;
  walked: Record<string, number>;
  lastPos: Record<string, [number, number]>;
}

/** One confrontation on the touchline: who, where, when, what it saves and where it leads. */
export interface ConfrontVariant {
  id: string;
  /** The team that comes at you. */
  team: Confronting;
  branch: Branch;
  T: typeof CONFRONT_T;
  score: { red: number; blue: number };
  heading: string;
  label: string;
  choices: Record<Response, string>;
  /** Your flag is still up as the scene opens (lowered at T.flagDown). */
  flagUpAtStart: boolean;
  /** The crowd's level, and whether it's still roaring from a goal. */
  crowd: number;
  cheer: boolean;
  /** What to record (on arrival, when you look away, when you respond). */
  save: (r: ConfrontationResult) => Partial<GameState>;
  /** Thoughts shown over the scene (absolute times). */
  thoughts?: { text: string; from: number; to: number }[];
  /** A thought after your response (times from the moment you respond). */
  responseThought?: Partial<Record<Response, { text: string; at: number; to: number }>>;
  /** The crowd and the voices around you quieten from this moment (ms). */
  quietFrom?: number;
  /** The view follows someone for a moment (absolute times). */
  follow?: { who: string; from: number; to: number };
  /** After the response: the view lowers to your flag and "Try to remember…", or on to another screen. */
  ending: { kind: 'remember' } | { kind: 'next'; to: ScreenId; afterMs: number; fadeMs: number };
}

/** The first confrontation: whoever your first call upset. */
export default function ConfrontationScreen(props: ScreenProps) {
  const { game } = props;
  const team: Confronting = game.match1?.decision === 'down' ? 'blue' : 'red';
  const variant = useMemo<ConfrontVariant>(
    () => ({
      id: 'first',
      team,
      branch: BRANCHES[team],
      T: CONFRONT_T,
      score: game.match1?.score ?? (team === 'blue' ? { red: 1, blue: 0 } : { red: 0, blue: 0 }),
      heading: content.heading,
      label: team === 'red' ? 'Red players come at you, angry; the red coach shouts from across the pitch.' : 'Blue players come at you, angry; the blue coach shouts from across the pitch.',
      choices: content.choices,
      flagUpAtStart: team === 'red',
      crowd: team === 'blue' ? 0.9 : 0.75,
      cheer: team === 'blue',
      save: (r) => ({ confrontation: r }),
      ending: { kind: 'remember' },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [team],
  );
  return <ConfrontationView {...props} variant={variant} />;
}

export function ConfrontationView({ goTo, updateGame, start, variant }: ScreenProps & { variant: ConfrontVariant }) {
  const reducedMotion = usePrefersReducedMotion();
  const { team, branch, T, score } = variant;
  const AR = branch.ar;
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  const [, setTick] = useState(0);
  const [choice, setChoice] = useState<Response | null>(null);
  const [announce, setAnnounce] = useState('');
  const rootRef = useRef<HTMLElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sound = useRef<SceneSound | null>(null);
  const result = useRef<ConfrontationResult>({ team, lookedAway: false, response: null });
  const save = useRef(updateGame);
  save.current = updateGame;
  const next = useRef(goTo);
  next.current = goTo;
  const L = useRef<Live>({
    t: 0,
    phase: 'build',
    response: null,
    tr: Infinity,
    te: Infinity,
    lookTarget: 0,
    lookFrom: 0,
    lookStart: -1e9,
    looked: false,
    glanceAt: null,
    attn: 0,
    avert: 0,
    prevYaw: 0,
    prevPitch: 0,
    fired: new Set(),
    bubbles: [],
    lastSpeaker: null,
    nextBeat: 0,
    walked: {},
    lastPos: {},
  });

  const actors = branch.cast;
  const byId = useMemo(() => Object.fromEntries(actors.map((a) => [a.id, a])), [actors]);

  /* ---------- where everyone is, and how they look ---------- */

  // each person's path: the opening, then (once you respond) their response path from wherever they are
  const pathFor = useCallback(
    (a: Actor, response: Response | null, tr: number): Key[] => {
      const track = response ? a[response] : undefined;
      if (!track?.keys || !Number.isFinite(tr)) return a.build.keys;
      const at = along(a.build.keys, tr);
      const before = a.build.keys.filter((k) => k[0] < tr);
      return [...before, [tr, at[0], at[1]], ...track.keys.slice(1).map((k) => [tr + k[0], k[1], k[2]] as Key)];
    },
    [],
  );

  const movers = useMemo<Mover[]>(() => {
    const { response, tr } = L.current;
    return actors.map((a) => ({
      id: a.id,
      team: a.team,
      role: a.role === 'keeper' ? 'keeper' : undefined,
      number: a.number,
      height: a.height,
      kind: a.kind,
      keys: pathFor(a, response, tr),
    }));
    // rebuilt when you respond (choice changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actors, pathFor, choice]);

  /** A person's pose at time t, when it began, and the pose before it (so movements ease from one to the next). */
  const baseAt = useCallback(
    (a: Actor, t: number): { look: Look; since: number; prev?: Look } => {
      const { response, tr } = L.current;
      const track = response ? a[response] : undefined;
      const step = (looks: [number, Look][], tt: number, offset: number) => {
        let i = 0;
        for (let j = 0; j < looks.length; j++) if (tt >= looks[j][0]) i = j;
        return { look: looks[i][1], since: offset + looks[i][0], prev: i > 0 ? looks[i - 1][1] : undefined, first: i === 0 };
      };
      if (response && t >= tr && track?.looks) {
        const r = step(track.looks, t - tr, tr);
        return r.first ? { ...r, prev: baseAt(a, tr - 1).look } : r;
      }
      if (a.idle && t >= T.idleFrom) {
        const per = a.idleEvery ?? 3000;
        const off = actors.indexOf(a) * 0.37;
        const n = (t - T.idleFrom) / per + off;
        const idx = Math.floor(n);
        const len = a.idle.length;
        const since = T.idleFrom + (idx - off) * per;
        const prev = idx === 0 ? stepLook(a.build.looks, T.idleFrom - 1) : a.idle[(idx - 1 + len) % len];
        return { look: a.idle[idx % len], since, prev };
      }
      return step(a.build.looks, t, 0);
    },
    [actors],
  );

  const lookAt = useCallback(
    (m: Mover, t: number): Look | undefined => {
      const a = byId[m.id];
      if (!a) return undefined;
      const { glanceAt, bubbles } = L.current;
      const base = baseAt(a, t);
      let look: Look = { ...base.look, since: base.since, prev: base.prev };
      // what they're saying: its gesture eases in, holds while they say it, then they settle back
      const mine = bubbles.filter((b) => b.who === a.id && t >= b.at);
      const b = mine[mine.length - 1];
      if (b) {
        const end = b.at + Math.min(1900, b.until - b.at);
        const g = b.line.gesture;
        const speaking = t < b.at + Math.min(1500, 300 + 55 * b.text.length);
        const face = base.look.face === 'flat' || base.look.face === 'happy' ? base.look.face : b.style === 'normal' ? 'angry' : 'shout';
        const sayLook: Look = {
          ...base.look,
          face,
          arms: g ?? base.look.arms,
          lean: Math.max(base.look.lean ?? 0, b.style === 'normal' ? 0.2 : 0.45),
          shake: b.line.shake ? 0.9 : 0,
          since: b.at,
          prev: baseAt(a, b.at - 1).look,
          talk: speaking,
          talkSince: b.at,
        };
        if (t < end && !base.look.back) look = sayLook;
        else if (t < end + 700 && !base.look.back) look = { ...look, prev: sayLook, since: Math.max(base.since, end) };
      }
      // the one who glances back at you when you first look their way
      if (a.glances && glanceAt !== null && t >= glanceAt && t < glanceAt + 1400) look = { face: 'flat', arms: 'down', since: glanceAt, tilt: 3 };
      return look;
    },
    [byId, baseAt],
  );

  /* ---------- the scene clock ---------- */

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const s = new SceneSound();
    sound.current = s;
    s.startCrowd(variant.crowd);
    if (variant.cheer) s.cheer();
    // the people coming at you (and the referee, who steps in): voices placed at each of them
    for (const a of branch.cast) if (!a.other) s.addTalker(a.id, { far: a.kind === 'coach' });
    save.current(variant.save({ ...result.current }));
    return () => {
      s.dispose();
      sound.current = null;
    };
  }, [team, branch, variant]);

  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const onVis = () => {
      last = null;
    };
    document.addEventListener('visibilitychange', onVis);
    const quiet = (t: number) => (variant.quietFrom === undefined ? 0 : clamp01((t - variant.quietFrom) / 1500));
    const allLines = (S: Live): (Line & { key: string })[] => {
      const out: (Line & { key: string })[] = branch.lines.map((l, i) => ({ ...l, key: `b${i}` }));
      if (S.response === null || S.tr > T.choicesAt) {
        // extras while you decide (each once; none after you respond)
        branch.extras.forEach((l, i) => {
          const at = T.choicesAt + T.extraFrom + i * T.extraEvery;
          if (at < S.tr) out.push({ ...l, at, key: `x${i}` });
        });
      }
      if (S.response) {
        const r = branch[S.response];
        r.lines.forEach((l, i) => out.push({ ...l, at: S.tr + l.at, key: `${S.response}${i}` }));
      }
      return out;
    };
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (document.hidden) {
        last = null;
        return;
      }
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      const S = L.current;
      const snd = sound.current;
      S.t += dt;
      const t = S.t;

      // phases
      if (S.phase === 'build' && t >= T.choicesAt) S.phase = 'choose';
      if (S.response && S.phase === 'respond' && t >= S.tr + branch[S.response].endAt) {
        S.phase = 'end';
        S.te = t;
        // the confrontation is over: whatever is still being said fades out now (gone well before
        // the view lowers to the flag), and nothing new is said from here on (see below)
        for (const b of S.bubbles) b.until = Math.min(b.until, t);
      }
      const talking = S.phase === 'build' || S.phase === 'choose' || S.phase === 'respond';
      if (variant.ending.kind === 'remember' && S.phase === 'end' && t >= S.te + T.end.rememberAt) S.phase = 'remember';
      if (variant.ending.kind === 'next' && S.phase === 'end' && t >= S.te + variant.ending.afterMs + variant.ending.fadeMs) {
        cancelAnimationFrame(raf);
        next.current(variant.ending.to);
        return;
      }

      // lines: start each once, when its time comes (only while the confrontation is going on)
      if (talking) for (const l of allLines(S)) {
        if (S.fired.has(l.key) || t < l.at) continue;
        S.fired.add(l.key);
        if (t > l.at + 600) continue; // (skipped: too late to say it)
        if (S.bubbles.some((b) => b.who === l.who && t < b.until)) continue; // one line at a time per person
        S.bubbles.push({ key: l.key, who: l.who, text: l.text, at: t, until: t + holdFor(l), style: styleOf(l), line: l });
        S.lastSpeaker = l.who;
        const a = byId[l.who];
        setAnnounce(`${content.names[l.who] ?? l.who}: ${l.text}`);
        if (snd && a) snd.accent(l.who, holdFor(l), styleOf(l) === 'shout' ? 1.4 : styleOf(l) === 'loud' ? 1 : 0.6);
      }
      // your own (interrupted) explanation
      if (S.response === 'explain' && !S.fired.has('you') && t >= S.tr) {
        S.fired.add('you');
        setAnnounce(`${content.you}: ${branch.explain.yours}`);
      }
      if (S.response === 'ignore' && branch.ignore.whistleAt !== undefined && !S.fired.has('whistle') && t >= S.tr + branch.ignore.whistleAt) {
        S.fired.add('whistle');
        snd?.whistle('double', 0.8);
      }
      S.bubbles = S.bubbles.filter((b) => t < b.until + 300);

      // footsteps: everyone close enough who's moving
      for (const m of movers) {
        const p = along(m.keys, t);
        const lp = S.lastPos[m.id] ?? p;
        S.lastPos[m.id] = p;
        const d = Math.hypot(p[0] - lp[0], p[1] - lp[1]);
        S.walked[m.id] = (S.walked[m.id] ?? 0) + d;
        if (S.walked[m.id] > 1.45) {
          S.walked[m.id] = 0;
          const dist = Math.hypot(p[0] - AR.x, p[1] - AR.z);
          if (dist < 22) snd?.footstep(Math.min(1, 2.4 / dist) * (S.lookTarget ? 0.7 : 1), Math.max(-0.8, Math.min(0.8, (p[0] - AR.x) / 6)));
        }
      }

      // voices: nearer people louder; builds with the tension; quieter when you look away; fades as they leave
      if (snd) {
        const ending = S.phase === 'end' || S.phase === 'remember' ? clamp01((t - S.te) / T.end.silenceFrom) : 0;
        const tension = S.response ? 0.55 : smoother((t - 600) / (T.choicesAt - 600));
        for (const a of branch.cast) {
          if (a.other) continue;
          const m = movers.find((q) => q.id === a.id);
          if (!m) continue;
          const p = along(m.keys, t);
          const dist = Math.max(1.2, Math.hypot(p[0] - AR.x, p[1] - AR.z));
          const wobble = 0.78 + 0.22 * Math.sin(t / (430 + a.pitch) + a.pitch);
          let level: number;
          if (a.kind === 'coach') level = (0.3 + 0.45 * tension) * wobble;
          else if (a.team === 'referee') level = dist < 7 ? 0.12 : 0;
          else level = Math.min(1, 2.6 / dist) * (0.14 + 0.6 * tension) * wobble;
          level *= (S.lookTarget ? 0.6 : 1) * (1 - ending) * (1 - 0.6 * quiet(t));
          snd.setTalker(a.id, level, (p[0] - AR.x) / Math.max(4, dist * 0.9));
        }
      }

      // how overwhelming it feels: builds through the opening, eases once you respond, fades after
      let I = smoother((t - 1200) / (T.choicesAt - 1200));
      if (S.response) {
        const r = branch[S.response];
        I = 1 - 0.45 * clamp01((t - S.tr) / r.endAt);
        if (S.phase === 'end' || S.phase === 'remember') I = 0.55 * (1 - clamp01((t - S.te) / T.end.silenceFrom));
      }
      if (S.lookTarget) I *= 0.85;
      if (snd) {
        snd.setMuffle(I * 0.85);
        snd.setHeart(clamp01((I - 0.3) / 0.7));
        snd.setDistant(S.lookTarget === 1);
        const ending = S.phase === 'end' || S.phase === 'remember' ? clamp01((t - S.te) / T.end.silenceFrom) : 0;
        snd.setCrowd(variant.crowd * (1 - 0.88 * ending) * (1 - 0.55 * quiet(t)), 0.6);
        if (I > 0.3 && t >= S.nextBeat) {
          snd.beat();
          S.nextBeat = t + 60000 / (70 + 26 * I);
        }
      }
      S.lastSpeaker = S.bubbles.length ? S.bubbles[S.bubbles.length - 1].who : S.lastSpeaker;

      // the glance happens once your head has turned toward them
      if (S.lookTarget === 1 && S.glanceAt === null && t >= S.lookStart + T.lookTurnMs) S.glanceAt = t + 300;

      if (rootRef.current) rootRef.current.style.setProperty('--intensity', I.toFixed(3));
      setTick((n) => (n + 1) % 1e9);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [branch, byId, movers, team, variant, T]);

  /* ---------- choices and looking ---------- */

  const look = useCallback(
    (toward: boolean) => {
      const S = L.current;
      const target: 0 | 1 = toward ? 1 : 0;
      if (S.lookTarget === target) return;
      if (target === 1 && !(S.t >= T.lookFrom && (S.phase === 'build' || S.phase === 'choose'))) return;
      // continue smoothly from wherever the head is
      const now = S.t;
      const u = smoother((now - S.lookStart) / (reducedMotion ? 400 : T.lookTurnMs));
      const cur = S.lookFrom + (S.lookTarget - S.lookFrom) * u;
      S.lookFrom = cur;
      S.lookTarget = target;
      S.lookStart = now;
      if (target === 1 && !S.looked) {
        S.looked = true;
        result.current = { ...result.current, lookedAway: true };
        save.current(variant.save({ ...result.current }));
      }
    },
    [reducedMotion, variant, T],
  );

  const respond = useCallback(
    (r: Response) => {
      const S = L.current;
      if (S.phase !== 'choose' || S.response) return;
      if (S.lookTarget === 1) look(false); // turn back to them first
      S.response = r;
      S.tr = S.t;
      S.phase = 'respond';
      S.bubbles = S.bubbles.filter((b) => b.until - S.t < 400); // nothing new talks over the start of your response
      result.current = { ...result.current, response: r };
      save.current(variant.save({ ...result.current }));
      setChoice(r);
    },
    [look, variant],
  );

  // (admin panel) begin at the response, or at the aftermath
  useEffect(() => {
    if (start !== 'explain' && start !== 'ignore' && start !== 'ending') return;
    const S = L.current;
    S.t = T.choicesAt;
    S.phase = 'choose';
    branch.lines.forEach((_, i) => S.fired.add(`b${i}`));
    respond(start === 'ending' ? 'explain' : start);
    if (start === 'ending') {
      branch.explain.lines.forEach((_, i) => S.fired.add(`explain${i}`));
      S.fired.add('you');
      S.t = S.tr + branch.explain.endAt;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!branch.lookDir || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      const toward = (e.key === 'ArrowLeft') === (branch.lookDir === 'left');
      e.preventDefault();
      look(toward);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [branch.lookDir, look]);

  /* ---------- this frame ---------- */

  const S = L.current;
  const t = S.t;
  const { W, H } = size;
  const turnU = smoother((t - S.lookStart) / (reducedMotion ? 400 : T.lookTurnMs));
  const lookAmt = S.lookFrom + (S.lookTarget - S.lookFrom) * turnU;
  const dir = branch.lookDir === 'right' ? 1 : -1;
  // small, natural head movements: a slow drift, and a slight turn toward whoever is talking
  const drift = reducedMotion ? 0 : deg(0.7) * Math.sin(t / 2300) + deg(0.35) * Math.sin(t / 970 + 1);
  let attnTarget = 0;
  const speaker = S.lastSpeaker ? movers.find((m) => m.id === S.lastSpeaker) : null;
  if (speaker && !reducedMotion) {
    const p = along(speaker.keys, t);
    const ang = Math.atan2(p[0] - AR.x, p[1] - AR.z);
    if (Math.abs(ang) < deg(30)) attnTarget = Math.max(-deg(5), Math.min(deg(5), ang * 0.3));
  }
  // (some scenes) the view follows someone for a moment
  const f = variant.follow;
  if (f && t >= f.from && t < f.to && !reducedMotion) {
    const m = movers.find((q) => q.id === f.who);
    if (m) {
      const p = along(m.keys, t);
      attnTarget = Math.max(-deg(28), Math.min(deg(28), Math.atan2(p[0] - AR.x, p[1] - AR.z) * 0.75));
    }
  }
  S.attn += (attnTarget - S.attn) * (f && t >= f.from && t < f.to + 1200 ? 0.03 : 0.04);
  const avertTarget = S.response === 'ignore' && S.phase === 'respond' && !reducedMotion ? 1 : 0;
  S.avert += (avertTarget - S.avert) * 0.03;
  const lowerU = variant.ending.kind === 'remember' && (S.phase === 'end' || S.phase === 'remember') ? smoother((t - S.te - T.end.lowerFrom) / (reducedMotion ? 1 : T.end.lowerMs)) : 0;
  const yaw = dir * LOOK_YAW * lookAmt + drift * (1 - lowerU) + S.attn * (1 - lookAmt) - deg(4) * S.avert * dir;
  const extraPitch = deg(0.25) * Math.sin(t / 1700) * (reducedMotion ? 0 : 1) + deg(2.5) * S.avert + LOWER_PITCH * lowerU;
  const lens = standingLens(W, H, extraPitch);
  const cam: CamState = { x: AR.x, z: AR.z, h: EYE, yaw };
  // directional blur only while the view is actually turning or tilting
  const yawSpeed = Math.abs(yaw - S.prevYaw) * 60; // rad/s at 60 fps
  const pitchSpeed = Math.abs(lens.pitch - S.prevPitch) * 60;
  S.prevYaw = yaw;
  S.prevPitch = lens.pitch;
  const blurX = reducedMotion ? 0 : Math.min(6, yawSpeed * 5);
  const blurY = reducedMotion ? 0 : Math.min(3, pitchSpeed * 5);
  useLayoutEffect(() => {
    blurRef.current?.setAttribute('stdDeviation', `${blurX < 0.15 ? 0 : blurX.toFixed(2)} ${blurY < 0.15 ? 0 : blurY.toFixed(2)}`);
    if (stageRef.current) stageRef.current.style.filter = blurX >= 0.15 || blurY >= 0.15 ? 'url(#confront-blur)' : '';
  });

  // speech bubbles: anchored near each speaker's head (or at the screen edge if they're out of view)
  const choicesShown = S.phase === 'choose';
  const bubbles = S.bubbles.filter((b) => t >= b.at);
  const anchors = bubbles.map((b) => {
    const m = movers.find((q) => q.id === b.who)!;
    const a = byId[b.who];
    const p = along(m.keys, t);
    const hgt = (a.height ?? 1) * 1.8;
    const head = project(lens, cam, p[0], hgt * 0.93, p[1]);
    const r = head[2] > 0 ? (lens.f * hgt * 0.105) / head[2] : 0;
    return { b, x: head[0], y: head[1], r, depth: head[2], far: a.kind === 'coach' };
  });
  // faces to keep clear of: everyone close, facing you
  const faces = movers
    .map((m) => {
      const a = byId[m.id];
      const p = along(m.keys, t);
      const hgt = (a.height ?? 1) * 1.8;
      const head = project(lens, cam, p[0], hgt * 0.93, p[1]);
      const r = head[2] > 0 ? (lens.f * hgt * 0.105) / head[2] : 0;
      return { x: head[0], y: head[1], r, ok: head[2] > 0.5 && r > 6 };
    })
    .filter((f) => f.ok);

  const othersIn = S.lookTarget === 1;
  const lookAvailable = !!branch.lookDir && (S.phase === 'build' || S.phase === 'choose') && t >= T.lookFrom;
  const flagUpOnScreen = variant.flagUpAtStart && t < T.flagDown;
  // thoughts over the scene, and (some scenes) a fade onward at the end
  const thoughts = [
    // the thought before the choice ends as soon as you respond (it never lingers under what's said next)
    ...(variant.thoughts ?? []).map((th) => (S.response ? { ...th, to: Math.min(th.to, S.tr) } : th)),
    ...(S.response && variant.responseThought?.[S.response] ? [{ text: variant.responseThought[S.response]!.text, from: S.tr + variant.responseThought[S.response]!.at, to: S.tr + variant.responseThought[S.response]!.to }] : []),
  ];
  const outFade = variant.ending.kind === 'next' && S.phase === 'end' ? clamp01((t - S.te - variant.ending.afterMs) / variant.ending.fadeMs) : 0;
  const intensity = Number(rootRef.current?.style.getPropertyValue('--intensity') || 0);
  const typed = S.response === 'explain' ? Math.min(branch.explain.yours.length, Math.floor((t - S.tr) / branch.explain.typeMs)) : 0;
  const yoursShown = S.response === 'explain' && S.phase === 'respond' && t >= S.tr && t < S.tr + branch.explain.yours.length * branch.explain.typeMs + 1700;

  return (
    <main
      ref={rootRef}
      className="scene match confront"
      data-team={team}
      data-variant={variant.id}
      data-phase={S.phase}
      data-t={Math.round(t)}
      data-look={lookAmt > 0.98 ? 'away' : lookAmt < 0.02 ? 'front' : 'turning'}
      data-looked={S.looked || undefined}
      data-response={S.response ?? undefined}
      data-speaking={bubbles.map((b) => b.who).join(' ') || undefined}
      data-sounds={sound.current?.events ?? 0}
    >
      <svg className="confront__defs" aria-hidden="true" focusable="false">
        <filter id="confront-blur" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feGaussianBlur ref={blurRef} stdDeviation="0 0" edgeMode="duplicate" />
        </filter>
      </svg>
      <div className="match__stage" ref={stageRef}>
        <MatchView
          lens={lens}
          cam={cam}
          t={t}
          movers={movers}
          ball={branch.ball}
          showGoal
          whistle={false}
          scored={false}
          looks={lookAt}
          label={variant.label}
        />
      </div>

      {/* being surrounded: the edges of the view soften and darken a little */}
      <div className="confront__periphery" aria-hidden="true" data-reduced={reducedMotion || undefined} />
      <div className="confront__vignette" aria-hidden="true" />

      {/* your flag: (flag up) lowered after the whistle; at the end, the view lowers to it in your hand */}
      <div className="match__flag confront__flag-up" data-up={flagUpOnScreen || undefined} aria-hidden="true">
        <RefereeFlag pose="raised-first-person" decorative />
      </div>
      <div className="confront__flag-held" aria-hidden="true" style={{ transform: `translateY(calc(${(1 - lowerU).toFixed(4)} * (110% + 70vh)))` }} data-shown={lowerU > 0.5 || undefined}>
        <RefereeFlag pose="held" decorative />
      </div>

      {anchors.length > 0 && (
        <Bubbles anchors={anchors} faces={faces} W={W} H={H} bottomReserve={choicesShown ? (W < 600 ? 190 : 150) : 60} t={t} />
      )}
      {yoursShown && <YoursBubble full={branch.explain.yours} shown={branch.explain.yours.slice(0, Math.max(1, typed))} typing={typed < branch.explain.yours.length} W={W} H={H} label={content.you} />}

      {thoughts.map((th) => (
        <p key={th.text} className="confront__thought" data-visible={(t >= th.from && t < th.to) || undefined}>
          {th.text}
        </p>
      ))}
      <div className="match__cut" style={{ opacity: outFade }} aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {variant.heading}
      </h1>
      <div className="match__score" aria-label={`Score: Red ${score.red}, Blue ${score.blue}`}>
        <span className="match__team match__team--red">Red</span>
        <span className="match__goals">
          {score.red} – {score.blue}
        </span>
        <span className="match__team match__team--blue">Blue</span>
      </div>
      <SoundToggle className="confront__sound" />

      {/* look toward the other team (optional), and back */}
      {branch.lookDir && (
      <button
        type="button"
        className={`confront__look confront__look--${othersIn ? (branch.lookDir === 'right' ? 'left' : 'right') : branch.lookDir}`}
        data-visible={lookAvailable || undefined}
        tabIndex={lookAvailable ? 0 : -1}
        aria-hidden={!lookAvailable || undefined}
        aria-label={othersIn ? content.look.back : content.look[branch.lookDir ?? 'right']}
        onClick={() => look(!othersIn)}
      >
        <svg viewBox="0 0 24 48" aria-hidden="true" focusable="false">
          <path d={(othersIn ? branch.lookDir === 'right' : branch.lookDir === 'left') ? 'M17 8 L 7 24 L 17 40' : 'M7 8 L 17 24 L 7 40'} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      )}

      <div className="confront__choices" data-sfx="decision" role="group" aria-label="Your response" data-visible={S.phase === 'choose' || undefined}>
        {(['explain', 'ignore'] as Response[]).map((r) => (
          <button
            key={r}
            type="button"
            className="hand-button confront__choice"
            aria-disabled={S.phase !== 'choose' || undefined}
            tabIndex={S.phase === 'choose' ? 0 : -1}
            data-chosen={choice === r || undefined}
            onClick={() => respond(r)}
          >
            {variant.choices[r]}
          </button>
        ))}
      </div>

      {variant.ending.kind === 'remember' && (
      <div className="confront__remember" data-visible={S.phase === 'remember' || undefined}>
        <button type="button" className="hand-button confront__choice" tabIndex={S.phase === 'remember' ? 0 : -1} onClick={() => S.phase === 'remember' && goTo('memory')}>
          {content.remember}
        </button>
      </div>
      )}

      <div className="scene__fade-in" style={{ ['--fade-in-ms' as string]: `${T.fadeIn}ms` }} />
      <p className="visually-hidden" aria-live="polite">
        {announce}
      </p>
      <span hidden data-intensity={intensity.toFixed(2)} />
    </main>
  );
}

/* ---------- speech bubbles ---------- */

interface Anchor {
  b: Bubble;
  x: number;
  y: number;
  r: number;
  depth: number;
  far: boolean;
}

type Rect = { x: number; y: number; w: number; h: number };
const overlapArea = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Text size and wrapping width for a bubble, by how hard the line is said. */
function textLook(style: BubbleStyle, far: boolean, W: number) {
  const narrow = W < 600;
  const size = style === 'shout' ? (narrow ? 1.5 : 2) : style === 'loud' ? (narrow ? 1.22 : 1.55) : narrow ? 1.1 : 1.32;
  return { size: size * (far ? 0.85 : 1), max: narrow ? (style === 'shout' ? '38vw' : '44vw') : style === 'shout' ? '12rem' : '14.5rem' };
}

/** Where a bubble is drawn, kept from frame to frame so it stays put while its speaker moves a little. */
interface Placement {
  /** which candidate spot (above, beside, …) and whether the speaker is in view */
  idx: number;
  inView: boolean;
  x: number;
  y: number;
  /** gliding toward a new position (it moved more than the dead zone) */
  moving: boolean;
}

/** Movements smaller than this (px) are ignored: the bubble stays where it is. */
const DEAD_ZONE = 16;
/** Another spot must be clearly better (overlap, px²) before a bubble moves to it. */
const SWITCH_MARGIN = 2600;
/** How quickly a bubble glides to its new position (ms, exponential). */
const GLIDE_MS = 160;

function Bubbles({ anchors, faces, W, H, bottomReserve, t }: { anchors: Anchor[]; faces: { x: number; y: number; r: number }[]; W: number; H: number; bottomReserve: number; t: number }) {
  const sizes = useRef(new Map<string, [number, number]>());
  const places = useRef(new Map<string, Placement>());
  const lastT = useRef(t);
  const [, force] = useState(0);
  const measure = useCallback((key: string, el: HTMLSpanElement | null) => {
    if (!el || sizes.current.has(key)) return;
    sizes.current.set(key, [el.offsetWidth, el.offsetHeight]);
    force((n) => n + 1);
  }, []);
  // time since the last frame (0 when React redraws the same frame)
  const dt = Math.max(0, Math.min(100, t - lastT.current));
  lastT.current = t;
  const glide = 1 - Math.exp(-dt / GLIDE_MS);
  // forget bubbles that have gone
  for (const key of places.current.keys()) if (!anchors.some((a) => a.b.key === key)) places.current.delete(key);

  const top = W < 600 ? 100 : 66;
  const pad = 6;
  const gap = 34; // room for the tail
  const placed: Rect[] = [];
  const obstacles: Rect[] = [
    ...faces.map((f) => ({ x: f.x - f.r * 1.1, y: f.y - f.r * 1.15, w: f.r * 2.2, h: f.r * 2.4 })),
    { x: 0, y: H * 0.42 - 8, w: 64, h: 90 }, // the look arrows
    { x: W - 64, y: H * 0.42 - 8, w: 64, h: 90 },
  ];
  return (
    <>
      {anchors.map(({ b, x, y, r, depth, far }) => {
        const look = textLook(b.style, far, W);
        const measured = sizes.current.get(b.key);
        const { w, h } = measured ? bubbleSize(measured[0], measured[1], b.style) : { w: 0, h: 0 };
        const maxY = H - bottomReserve - h;
        const cx = (v: number) => Math.max(pad, Math.min(W - pad - w, v));
        const cy = (v: number) => Math.max(top, Math.min(maxY, v));
        // in view or not, with some leeway, so a speaker right at the edge doesn't flip the bubble
        // between beside their head and the edge of the screen: they come into view once their
        // head is on screen, and leave it once it's clearly past the edge
        const was = places.current.get(b.key)?.inView;
        const visible = depth > 0.3 && (was ? x > -r - 70 && x < W + r + 70 : x > 0 && x < W);
        const cands: Rect[] = [];
        let tailTarget: [number, number];
        if (visible) {
          tailTarget = [x, y - r * 0.55];
          cands.push({ x: cx(x - w / 2), y: cy(y - r - gap - h), w, h }); // above the head
          cands.push({ x: cx(x - w * 0.15), y: cy(y - r - gap - h), w, h }); // above, to the right
          cands.push({ x: cx(x - w * 0.85), y: cy(y - r - gap - h), w, h }); // above, to the left
          cands.push({ x: cx(x + r + gap), y: cy(y - r - h * 0.6), w, h }); // beside
          cands.push({ x: cx(x - r - gap - w), y: cy(y - r - h * 0.6), w, h });
          cands.push({ x: cx(x - w / 2), y: cy(y - r - gap - h * 2 - 10), w, h }); // higher still
        } else {
          // out of view: at the edge nearest to them, the tail pointing off-screen their way
          const onLeft = depth <= 0.3 ? x > W / 2 : x < 0;
          tailTarget = [onLeft ? -60 : W + 60, Math.min(H * 0.5, Math.max(top, y))];
          const ex = onLeft ? pad + 10 : W - pad - 10 - w;
          for (const yy of [y - h - 20, top, H * 0.22, H * 0.4, H * 0.58 - h]) cands.push({ x: ex, y: cy(yy), w, h });
        }
        const costs = cands.map((c, i) => placed.reduce((s, p) => s + overlapArea(c, p) * 3, 0) + obstacles.reduce((s, o) => s + overlapArea(c, o), 0) + i * 40);
        const bestIdx = costs.indexOf(Math.min(...costs));

        // keep the spot it already has unless another is clearly better (or the speaker left/entered the view)
        let pl = measured ? places.current.get(b.key) : undefined;
        if (measured) {
          if (!pl) {
            const c = cands[bestIdx];
            pl = { idx: bestIdx, inView: visible, x: c.x, y: c.y, moving: false };
            places.current.set(b.key, pl);
          } else if (pl.inView !== visible) {
            pl.idx = bestIdx;
            pl.inView = visible;
          } else if (costs[pl.idx] > costs[bestIdx] + SWITCH_MARGIN) {
            pl.idx = bestIdx;
          }
          // follow the speaker only when they've moved noticeably, and then glide there
          const target = cands[pl.idx];
          const dist = Math.hypot(target.x - pl.x, target.y - pl.y);
          if (dist > DEAD_ZONE) pl.moving = true;
          if (pl.moving) {
            pl.x += (target.x - pl.x) * glide;
            pl.y += (target.y - pl.y) * glide;
            if (Math.hypot(target.x - pl.x, target.y - pl.y) < 0.5) pl.moving = false;
          }
          placed.push({ x: pl.x, y: pl.y, w, h });
        }
        const bx = pl?.x ?? 0;
        const by = pl?.y ?? 0;
        return (
          <SpeechBubble
            key={b.key}
            text={b.text}
            style={b.style}
            seed={seedOf(b.key)}
            w={w}
            h={h}
            tailTo={measured ? [tailTarget[0] - bx, tailTarget[1] - by] : null}
            tailMax={visible ? 46 : 30}
            dataWho={b.who}
            leaving={t > b.until}
            textRef={(el) => measure(b.key, el)}
            styleVars={{ left: bx, top: by, visibility: measured ? 'visible' : 'hidden', ['--speech-size' as string]: `${look.size}rem`, ['--text-max' as string]: look.max }}
          />
        );
      })}
    </>
  );
}

/** Your own words, at the bottom: the bubble is sized for the whole sentence while it's typed. */
function YoursBubble({ full, shown, typing, W, H, label }: { full: string; shown: string; typing: boolean; W: number; H: number; label: string }) {
  const [size, setSize] = useState<[number, number] | null>(null);
  const look = textLook('normal', false, W);
  const { w, h } = size ? bubbleSize(size[0], size[1], 'normal') : { w: 0, h: 0 };
  const x = (W - w) / 2;
  const y = H - h - Math.max(46, H * 0.06);
  return (
    <>
      <span className="confront__measure" ref={(el) => el && !size && setSize([el.offsetWidth, el.offsetHeight])} style={{ ['--speech-size' as string]: `${look.size}rem`, ['--text-max' as string]: look.max }} aria-hidden="true">
        {full}
      </span>
      {size && (
        <SpeechBubble
          className="confront__yours"
          text={shown}
          style="normal"
          seed={seedOf(full)}
          w={w}
          h={h}
          tailTo={[w * 0.5, h + 60]}
          tailMax={34}
          dataWho="you"
          styleVars={{ left: x, top: y, ['--speech-size' as string]: `${look.size}rem`, ['--text-max' as string]: look.max }}
        />
      )}
      <span className="visually-hidden">
        {label}: {shown}
        {typing ? '' : ''}
      </span>
    </>
  );
}

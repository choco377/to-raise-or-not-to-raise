import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import SoundToggle from '../components/SoundToggle';
import MatchView, { type Look } from '../components/match/MatchView';
import { project, type CamState, type Lens } from '../components/match/camera';
import { along } from '../components/match/world';
import { SceneSound } from '../audio/sound';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { Key, Mover } from '../story/scenes/match1';
import { AR_POS, BRANCHES, CONFRONT_T as T, confrontation as content, type Actor, type Confronting, type Line, type Response } from '../story/scenes/confrontation';
import type { ConfrontationResult } from '../story/gameState';
import type { ScreenProps } from './types';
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

/** The lens: a person standing still, eyes level, looking across the pitch. */
function lensFor(W: number, H: number, extraPitch: number): Lens {
  const aspect = W / H;
  const hfov = aspect >= 1.3 ? 66 : aspect >= 0.9 ? 60 : 50;
  const f = W / 2 / Math.tan(deg(hfov / 2));
  const horizon = aspect >= 1 ? 0.45 : 0.4; // where the horizon sits on screen (a little above the middle)
  const base = Math.atan(((0.5 - horizon) * H) / f);
  return { W, H, f, pitch: base + extraPitch };
}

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

export default function ConfrontationScreen({ goTo, game, updateGame }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const team: Confronting = game.match1?.decision === 'down' ? 'blue' : 'red';
  const branch = BRANCHES[team];
  const score = game.match1?.score ?? (team === 'blue' ? { red: 1, blue: 0 } : { red: 0, blue: 0 });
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

  const lookAt = useCallback(
    (m: Mover, t: number): Look | undefined => {
      const a = byId[m.id];
      if (!a) return undefined;
      const { response, tr, glanceAt, bubbles } = L.current;
      let look: Look;
      const track = response ? a[response] : undefined;
      if (response && t >= tr && track?.looks) look = stepLook(track.looks, t - tr);
      else if (a.idle && t >= T.idleFrom) {
        const idx = Math.floor((t - T.idleFrom) / (a.idleEvery ?? 3000) + actors.indexOf(a) * 0.37) % a.idle.length;
        look = a.idle[idx];
      } else look = stepLook(a.build.looks, t);
      // the one who glances back at you when you first look their way
      if (a.glances && glanceAt !== null && t >= glanceAt && t < glanceAt + 1400) look = { face: 'flat', arms: 'down' };
      // mouth moves while their line is being said
      const speaking = bubbles.some((b) => b.who === a.id && t >= b.at && t < b.at + Math.min(1500, 300 + 55 * b.text.length));
      if (speaking && !look.back) look = { ...look, talk: true, face: look.face === 'flat' ? 'flat' : look.face ?? 'angry' };
      return look;
    },
    [byId, actors],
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
    s.startCrowd(team === 'blue' ? 0.9 : 0.75);
    if (team === 'blue') s.cheer();
    save.current({ confrontation: { ...result.current } });
    return () => {
      s.dispose();
      sound.current = null;
    };
  }, [team]);

  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const onVis = () => {
      last = null;
    };
    document.addEventListener('visibilitychange', onVis);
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
      }
      if (S.phase === 'end' && t >= S.te + T.end.rememberAt) S.phase = 'remember';

      // lines: start each once, when its time comes
      for (const l of allLines(S)) {
        if (S.fired.has(l.key) || t < l.at) continue;
        S.fired.add(l.key);
        if (t > l.at + 600) continue; // (skipped: too late to say it)
        if (S.bubbles.some((b) => b.who === l.who && t < b.until)) continue; // one line at a time per person
        S.bubbles.push({ key: l.key, who: l.who, text: l.text, at: t, until: t + holdFor(l) });
        S.lastSpeaker = l.who;
        const a = byId[l.who];
        setAnnounce(`${content.names[l.who] ?? l.who}: ${l.text}`);
        if (snd && a) {
          const pos = movers.find((m) => m.id === l.who);
          const p = pos ? along(pos.keys, t) : [AR_POS.x, 5];
          const dist = Math.hypot(p[0] - AR_POS.x, p[1] - AR_POS.z);
          const far = a.kind === 'coach' || dist > 30;
          snd.voice(l.text, { pitch: a.pitch, shout: a.team !== 'referee', far, gain: far ? 0.9 : Math.min(1, 3.2 / Math.max(1.2, dist)) + 0.25, pan: Math.max(-0.8, Math.min(0.8, (p[0] - AR_POS.x) / 8)) });
        }
      }
      // your own (interrupted) explanation
      if (S.response === 'explain' && !S.fired.has('you') && t >= S.tr) {
        S.fired.add('you');
        const r = branch.explain;
        snd?.voice(r.yours, { pitch: 118, gain: 0.5, cutAt: (r.yours.length * r.typeMs) / 1000 });
        setAnnounce(`${content.you}: ${r.yours}`);
      }
      if (S.response === 'ignore' && !S.fired.has('whistle') && t >= S.tr + branch.ignore.whistleAt) {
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
          const dist = Math.hypot(p[0] - AR_POS.x, p[1] - AR_POS.z);
          if (dist < 22) snd?.footstep(Math.min(1, 2.4 / dist) * (S.lookTarget ? 0.7 : 1), Math.max(-0.8, Math.min(0.8, (p[0] - AR_POS.x) / 6)));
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
        snd.setCrowd((team === 'blue' ? 0.9 : 0.75) * (1 - 0.88 * ending), 0.6);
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
  }, [branch, byId, movers, team]);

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
        save.current({ confrontation: { ...result.current } });
      }
    },
    [reducedMotion],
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
      save.current({ confrontation: { ...result.current } });
      setChoice(r);
    },
    [look],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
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
    const ang = Math.atan2(p[0] - AR_POS.x, p[1] - AR_POS.z);
    if (Math.abs(ang) < deg(30)) attnTarget = Math.max(-deg(5), Math.min(deg(5), ang * 0.3));
  }
  S.attn += (attnTarget - S.attn) * 0.04;
  const avertTarget = S.response === 'ignore' && S.phase === 'respond' && !reducedMotion ? 1 : 0;
  S.avert += (avertTarget - S.avert) * 0.03;
  const lowerU = S.phase === 'end' || S.phase === 'remember' ? smoother((t - S.te - T.end.lowerFrom) / (reducedMotion ? 1 : T.end.lowerMs)) : 0;
  const yaw = dir * LOOK_YAW * lookAmt + drift * (1 - lowerU) + S.attn * (1 - lookAmt) - deg(4) * S.avert * dir;
  const extraPitch = deg(0.25) * Math.sin(t / 1700) * (reducedMotion ? 0 : 1) + deg(2.5) * S.avert + LOWER_PITCH * lowerU;
  const lens = lensFor(W, H, extraPitch);
  const cam: CamState = { x: AR_POS.x, z: AR_POS.z, h: EYE, yaw };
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
  const lookAvailable = (S.phase === 'build' || S.phase === 'choose') && t >= T.lookFrom;
  const flagUpOnScreen = team === 'red' && t < T.flagDown;
  const intensity = Number(rootRef.current?.style.getPropertyValue('--intensity') || 0);
  const typed = S.response === 'explain' ? Math.min(branch.explain.yours.length, Math.floor((t - S.tr) / branch.explain.typeMs)) : 0;
  const yoursShown = S.response === 'explain' && t >= S.tr && t < S.tr + branch.explain.yours.length * branch.explain.typeMs + 1700;

  return (
    <main
      ref={rootRef}
      className="scene match confront"
      data-team={team}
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
          ball={team === 'blue' ? [53.6, 36] : [41.6, 7.1]}
          showGoal
          whistle={false}
          scored={false}
          looks={lookAt}
          label={team === 'red' ? 'Red players come at you, angry; the red coach shouts from across the pitch.' : 'Blue players come at you, angry; the blue coach shouts from across the pitch.'}
        />
      </div>

      {/* being surrounded: the edges of the view soften and darken a little */}
      <div className="confront__periphery" aria-hidden="true" data-reduced={reducedMotion || undefined} />
      <div className="confront__vignette" aria-hidden="true" />

      {/* your flag: (flag up) lowered after the whistle; at the end, the view lowers to it in your hand */}
      <div className="match__flag confront__flag-up" data-up={flagUpOnScreen || undefined} aria-hidden="true">
        <RefereeFlag decorative />
      </div>
      <div className="confront__flag-held" aria-hidden="true" style={{ transform: `translateY(${((1 - lowerU) * 108).toFixed(2)}%)` }} data-shown={lowerU > 0.5 || undefined}>
        <RefereeFlag pose="held" decorative />
      </div>

      {anchors.length > 0 && (
        <Bubbles anchors={anchors} faces={faces} W={W} H={H} bottomReserve={choicesShown ? (W < 600 ? 190 : 150) : 60} t={t} />
      )}
      {yoursShown && (
        <div className="confront__yours" data-typing={typed < branch.explain.yours.length || undefined}>
          <span className="visually-hidden">{content.you}: </span>
          {branch.explain.yours.slice(0, Math.max(1, typed))}
        </div>
      )}

      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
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
      <button
        type="button"
        className={`confront__look confront__look--${othersIn ? (branch.lookDir === 'right' ? 'left' : 'right') : branch.lookDir}`}
        data-visible={lookAvailable || undefined}
        tabIndex={lookAvailable ? 0 : -1}
        aria-hidden={!lookAvailable || undefined}
        aria-label={othersIn ? content.look.back : content.look[branch.lookDir]}
        onClick={() => look(!othersIn)}
      >
        <svg viewBox="0 0 24 48" aria-hidden="true" focusable="false">
          <path d={(othersIn ? branch.lookDir === 'right' : branch.lookDir === 'left') ? 'M17 8 L 7 24 L 17 40' : 'M7 8 L 17 24 L 7 40'} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className="confront__choices" role="group" aria-label="Your response" data-visible={S.phase === 'choose' || undefined}>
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
            {content.choices[r]}
          </button>
        ))}
      </div>

      <div className="confront__remember" data-visible={S.phase === 'remember' || undefined}>
        <button type="button" className="hand-button confront__choice" tabIndex={S.phase === 'remember' ? 0 : -1} onClick={() => S.phase === 'remember' && goTo('memory')}>
          {content.remember}
        </button>
      </div>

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

function Bubbles({ anchors, faces, W, H, bottomReserve, t }: { anchors: Anchor[]; faces: { x: number; y: number; r: number }[]; W: number; H: number; bottomReserve: number; t: number }) {
  const sizes = useRef(new Map<string, [number, number]>());
  const [, force] = useState(0);
  const measure = useCallback((key: string, el: HTMLDivElement | null) => {
    if (!el || sizes.current.has(key)) return;
    sizes.current.set(key, [el.offsetWidth, el.offsetHeight]);
    force((n) => n + 1);
  }, []);
  const top = W < 600 ? 104 : 70;
  const pad = 10;
  const tail = 14;
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const faceRects = [
    ...faces.map((f) => ({ x: f.x - f.r * 1.15, y: f.y - f.r * 1.2, w: f.r * 2.3, h: f.r * 2.5 })),
    // the look arrows at the edges
    { x: 0, y: H * 0.42 - 8, w: 64, h: 90 },
    { x: W - 64, y: H * 0.42 - 8, w: 64, h: 90 },
  ];
  return (
    <>
      {anchors.map(({ b, x, y, r, depth, far }) => {
        const size = sizes.current.get(b.key);
        const [w, h] = size ?? [0, 0];
        const maxY = H - bottomReserve - h;
        const clampX = (v: number) => Math.max(pad, Math.min(W - pad - w, v));
        const clampY = (v: number) => Math.max(top, Math.min(maxY, v));
        type Cand = { x: number; y: number; side: 'down' | 'left' | 'right'; tailX: number };
        const cands: Cand[] = [];
        const visible = depth > 0.3 && x > -r && x < W + r;
        if (visible) {
          const ax = clampX(x - w / 2);
          cands.push({ x: ax, y: clampY(y - r - tail - h), side: 'down', tailX: x - ax });
          cands.push({ x: clampX(x + r + tail), y: clampY(y - r * 0.4 - h / 2), side: 'left', tailX: 0 });
          cands.push({ x: clampX(x - r - tail - w), y: clampY(y - r * 0.4 - h / 2), side: 'right', tailX: 0 });
          cands.push({ x: ax, y: clampY(y - r - tail - h - h - 8), side: 'down', tailX: x - ax });
        } else {
          // out of view: at the edge nearest to them, pointing their way
          const onLeft = depth <= 0.3 ? x > W / 2 : x < 0;
          const ex = onLeft ? pad : W - pad - w;
          const ey = clampY(Math.min(H * 0.45, Math.max(top, y - h - 20)));
          for (const yy of [ey, ey + h + 12, ey - h - 12, top, H * 0.22, H * 0.62 - h]) cands.push({ x: ex, y: clampY(yy), side: onLeft ? 'right' : 'left', tailX: 0 });
        }
        let best = cands[0];
        let bestCost = Infinity;
        for (const c of cands) {
          const rect = { x: c.x, y: c.y, w, h };
          const cost = placed.reduce((s, p) => s + overlap(rect, p) * 3, 0) + faceRects.reduce((s, f) => s + overlap(rect, f), 0) + (c === cands[0] ? 0 : 1);
          if (cost < bestCost) {
            bestCost = cost;
            best = c;
          }
        }
        placed.push({ x: best.x, y: best.y, w, h });
        const leaving = t > b.until;
        const offEdge = !visible;
        const tailSide = offEdge ? (best.side === 'left' ? 'out-right' : 'out-left') : best.side;
        return (
          <div
            key={b.key}
            ref={(el) => measure(b.key, el)}
            className={`bubble bubble--${tailSide}${far ? ' bubble--far' : ''}`}
            data-who={b.who}
            data-leaving={leaving || undefined}
            aria-hidden="true"
            style={{
              left: best.x,
              top: best.y,
              visibility: size ? 'visible' : 'hidden',
              ['--tail-x' as string]: `${Math.max(14, Math.min(w - 14, best.tailX)).toFixed(0)}px`,
            }}
          >
            {b.text}
          </div>
        );
      })}
    </>
  );
}

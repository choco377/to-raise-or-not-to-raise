import { GOAL_LINE, PITCH_WIDTH, type Mover } from '../../story/scenes/match1';
import { horizonY, project, toCamera, toScreen, type CamState, type Lens } from './camera';
import { moverAt, type V2 } from './world';
import './MatchView.css';

/**
 * The match, seen from the assistant referee's spot on the touchline.
 * Every line, post, player and the ball is projected from its world position
 * through the same camera, so nearer things are larger and everything moves
 * on its own as the camera tracks alongside.
 */
const INK = '#22301f';
const SHIRTS: Record<string, string> = { red: '#d9534f', blue: '#4a7fd4', keeper: '#2f5fae', referee: '#2b2e35' };

interface Props {
  lens: Lens;
  cam: CamState;
  /** Time on this view's own timeline (the live play, or a cutscene). */
  t: number;
  movers: Mover[];
  /** Where the ball is on the ground, and how high it is (m). */
  ball: V2;
  ballHeight?: number;
  /** The goal is drawn only in the cutscene that needs it. */
  showGoal: boolean;
  /** The referee has blown the whistle (arm up, whistle marks). */
  whistle: boolean;
  /** A goal has been scored (the scorer's arms go up). */
  scored: boolean;
  /** Per-person pose, face and gesture at time t (scenes with closer, more expressive people). */
  looks?: (m: Mover, t: number) => Look | undefined;
  /** Accessible description of the view. */
  label?: string;
}

type P3 = [number, number, number];

/** The ball is drawn a little larger than life (radius in m), so it reads clearly at a glance. */
const BALL_R = 0.16;

export default function MatchView({ lens, cam, t, movers, ball, ballHeight = 0, showGoal, whistle, scored, looks, label }: Props) {
  const { W, H } = lens;
  const pr = (x: number, y: number, z: number) => project(lens, cam, x, y, z);
  const pt = (p: P3) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  // Ground shapes are cut off just in front of the eye, so nothing behind you can
  // ever be drawn (that would flip across the screen).
  const NEAR = 0.4;
  const cut = (a: P3, b: P3): P3 => {
    const k = (NEAR - a[2]) / (b[2] - a[2]);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR];
  };
  const cs = ([x, z]: [number, number], y = 0) => toCamera(lens, cam, x, y, z);
  const poly = (pts: [number, number][]) => {
    const c = pts.map((q) => cs(q));
    const out: P3[] = [];
    c.forEach((cur, i) => {
      const prev = c[(i + c.length - 1) % c.length];
      const curIn = cur[2] >= NEAR;
      const prevIn = prev[2] >= NEAR;
      if (curIn !== prevIn) out.push(cut(prev, cur));
      if (curIn) out.push(cur);
    });
    return out.length < 3 ? '' : `M${out.map((q) => pt(toScreen(lens, q))).join(' L ')} Z`;
  };
  const line = (pts: [number, number][]) => {
    const c = pts.map((q) => cs(q));
    let d = '';
    for (let i = 0; i < c.length - 1; i++) {
      let a = c[i];
      let b = c[i + 1];
      if (a[2] < NEAR && b[2] < NEAR) continue;
      if (a[2] < NEAR) a = cut(a, b);
      if (b[2] < NEAR) b = cut(a, b);
      d += ` M${pt(toScreen(lens, a))} L ${pt(toScreen(lens, b))}`;
    }
    return d.trim();
  };

  const horizon = horizonY(lens);

  // things far away (trees, stands) drawn on a band at the horizon, shifting very slightly as the camera moves
  const far = (x: number) => pr(x, 0, 160)[0];

  // mowing stripes across the pitch (every 5.25 m along it)
  const stripes: string[] = [];
  for (let x = -21; x < 60; x += 10.5) stripes.push(poly([[x, 0], [x + 5.25, 0], [x + 5.25, PITCH_WIDTH], [x, PITCH_WIDTH]]));

  // field markings (blue's half and a bit of red's)
  const pen: [number, number][] = [[GOAL_LINE, 13.84], [36, 13.84], [36, 54.16], [GOAL_LINE, 54.16]];
  const six: [number, number][] = [[GOAL_LINE, 24.84], [47, 24.84], [47, 43.16], [GOAL_LINE, 43.16]];
  const arc: [number, number][] = [];
  for (let a = -53; a <= 53; a += 4) {
    const r = (a * Math.PI) / 180;
    arc.push([41.5 - 9.15 * Math.cos(r), 34 + 9.15 * Math.sin(r)]);
  }
  const circle: [number, number][] = [];
  for (let a = -90; a <= 90; a += 6) {
    const r = (a * Math.PI) / 180;
    circle.push([9.15 * Math.cos(r), 34 + 9.15 * Math.sin(r)]);
  }

  // the goal: posts, crossbar and net
  const g0 = 34 - 3.66;
  const g1 = 34 + 3.66;
  const gb = GOAL_LINE + 2;
  const goal = {
    frame: `M${pt(pr(GOAL_LINE, 0, g0))} L ${pt(pr(GOAL_LINE, 2.44, g0))} L ${pt(pr(GOAL_LINE, 2.44, g1))} L ${pt(pr(GOAL_LINE, 0, g1))}`,
    net: [
      `M${pt(pr(GOAL_LINE, 2.44, g0))} L ${pt(pr(gb, 1.8, g0))} L ${pt(pr(gb, 0, g0))}`,
      `M${pt(pr(GOAL_LINE, 2.44, g1))} L ${pt(pr(gb, 1.8, g1))} L ${pt(pr(gb, 0, g1))}`,
      `M${pt(pr(gb, 1.8, g0))} L ${pt(pr(gb, 1.8, g1))}`,
      `M${pt(pr(gb, 0, g0))} L ${pt(pr(gb, 0, g1))}`,
    ],
    back: `M${pt(pr(gb, 0, g0))} L ${pt(pr(gb, 1.8, g0))} L ${pt(pr(gb, 1.8, g1))} L ${pt(pr(gb, 0, g1))} Z`,
  };

  // people, farthest first
  const people = movers.filter((m) => !m.hidden).map((m) => {
    const [x, z] = moverAt(m, t);
    const foot = pr(x, 0, z);
    return { m, x, z, foot, depth: foot[2] };
  })
    .filter((q) => q.depth > 1) // never draw anyone behind (or right at) the eye
    .sort((a, b) => b.depth - a.depth);

  const ballP = pr(ball[0], BALL_R + ballHeight, ball[1]);
  const ballShadow = pr(ball[0], 0, ball[1]);
  const ballR = Math.max(5, (lens.f * BALL_R) / ballP[2]);

  return (
    <svg className="match-view" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label ?? (showGoal ? 'Near blue’s goal: the red attacker, the blue defender and the goalkeeper.' : 'Looking across the pitch from the touchline: red attackers, blue defenders and the referee.')}>
      {/* sky and the far edge of the ground */}
      <defs>
        <linearGradient id="mv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fd0f2" />
          <stop offset="1" stopColor="#e3f1f4" />
        </linearGradient>
        <linearGradient id="mv-grass" gradientUnits="userSpaceOnUse" x1="0" y1={horizon} x2="0" y2={H}>
          <stop offset="0" stopColor="#7fbd71" />
          <stop offset="1" stopColor="#5fa354" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#mv-sky)" />
      <g className="match-view__far">
        <path d={`M${far(-140)} ${horizon} C ${far(-90)} ${horizon - 34}, ${far(-40)} ${horizon - 20}, ${far(10)} ${horizon - 30} C ${far(60)} ${horizon - 40}, ${far(110)} ${horizon - 22}, ${far(190)} ${horizon - 32} L ${far(190)} ${horizon + 2} L ${far(-140)} ${horizon + 2} Z`} fill="#b9d6b0" />
        {/* a small stand behind the far touchline */}
        <path d={`M${far(5)} ${horizon} L ${far(5)} ${horizon - 16} L ${far(40)} ${horizon - 22} L ${far(40)} ${horizon} Z`} fill="#c7c1b2" stroke={INK} strokeWidth="1.5" />
        <path d={`M${far(-120)} ${horizon} C ${far(-110)} ${horizon - 26}, ${far(-96)} ${horizon - 26}, ${far(-86)} ${horizon} Z M ${far(70)} ${horizon} C ${far(80)} ${horizon - 30}, ${far(98)} ${horizon - 30}, ${far(108)} ${horizon} Z M ${far(126)} ${horizon} C ${far(134)} ${horizon - 22}, ${far(146)} ${horizon - 22}, ${far(154)} ${horizon} Z`} fill="#6aa36a" stroke={INK} strokeWidth="1.5" />
      </g>

      {/* the ground: everything below the horizon */}
      <rect x="0" y={horizon} width={W} height={Math.max(0, H - horizon)} fill="url(#mv-grass)" />
      <g fill="#ffffff" opacity="0.08">
        {stripes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>

      {/* markings */}
      <g fill="none" stroke="#f6f8f0" strokeLinejoin="round" strokeLinecap="round" opacity="0.92">
        <path d={line([[-80, PITCH_WIDTH], [GOAL_LINE, PITCH_WIDTH], [GOAL_LINE, 0], [-80, 0]])} strokeWidth="2.4" />
        <path d={line([[0, 0], [0, PITCH_WIDTH]])} strokeWidth="2" />
        <path d={line(circle)} strokeWidth="2" />
        <path d={line(pen)} strokeWidth="2" />
        <path d={line(six)} strokeWidth="2" />
        <path d={line(arc)} strokeWidth="2" />
      </g>
      {/* the near touchline, right in front of you: thicker, along the bottom */}
      <path d={line([[-80, 0], [GOAL_LINE, 0]])} stroke="#f6f8f0" strokeWidth="6" fill="none" />

      {/* blue's goal (only in the cutscene where the attacker shoots) */}
      {showGoal && (
        <g className="match-goal">
          <path d={goal.back} fill="rgb(255 255 255 / 0.12)" />
          <g stroke="#e6ebe4" strokeWidth="1.2" fill="none" opacity="0.8">
            {goal.net.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <path d={goal.frame} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d={goal.frame} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}

      {/* players and the referee, farthest first, then the ball */}
      {people.map(({ m, x, z, foot }) => (
        <Figure key={m.id} mover={m} x={x} z={z} foot={foot} scale={lens.f / foot[2]} t={t} whistle={whistle && m.team === 'referee'} cheer={scored && m.id === 'receiver'} look={looks?.(m, t)} />
      ))}
      <ellipse cx={ballShadow[0]} cy={ballShadow[1]} rx={ballR * 1.1} ry={ballR * 0.35} fill="#2f5a2c" opacity="0.35" />
      <circle className="match-ball" data-depth={ballP[2].toFixed(1)} cx={ballP[0]} cy={ballP[1]} r={ballR} fill="#fdfcf8" stroke={INK} strokeWidth={Math.max(1, ballR * 0.18)} />
    </svg>
  );
}

/* ---------- a stick figure standing on the pitch ---------- */

export type Arms =
  | 'down'
  | 'run'
  | 'up' // thrown up in frustration
  | 'cheer'
  | 'hips'
  | 'palms' // "what?!"
  | 'point' // pointing back toward the field
  | 'cross'
  | 'appeal' // one arm straight up
  | 'headHands'
  | 'wave' // a coach shouting and gesturing
  | 'calm' // the referee: "back up"
  | 'whistle';
export type Face = 'neutral' | 'flat' | 'angry' | 'shout' | 'frown' | 'happy';

/** How a person looks at one moment. Anything left out falls back to the plain match figure. */
export interface Look {
  arms?: Arms;
  /** Draw a face (front-facing only). */
  face?: Face;
  /** Turned away from you (the number on the back shows; no face). */
  back?: boolean;
  /** Shaking the head: 0–1. */
  shake?: number;
  /** Leaning in toward you: 0–1. */
  lean?: number;
  /** Jumping up and down (celebrating): 0–1. */
  bob?: number;
  /** Talking: the mouth moves. */
  talk?: boolean;
}

/** Arm paths in figure units (the figure is 100 units tall; shoulders at y −76). */
function armPath(arms: Arms, swing: number, wob: number): string {
  const w = wob.toFixed(1);
  switch (arms) {
    case 'run':
      return `M-3 -76 L ${(-10 - swing * 0.3).toFixed(1)} -62 L ${(-12 - swing * 0.4).toFixed(1)} -50 M 3 -76 L ${(10 + swing * 0.3).toFixed(1)} -62 L ${(12 + swing * 0.4).toFixed(1)} -50`;
    case 'up':
      return `M-3 -76 L -15 -90 L ${(-20 - wob).toFixed(1)} -104 M 3 -76 L 15 -90 L ${(20 + wob).toFixed(1)} -104`;
    case 'cheer':
      return `M-3 -76 L -13 -92 L -15 ${(-108 - wob).toFixed(1)} M 3 -76 L 13 -92 L 15 ${(-108 + wob).toFixed(1)}`;
    case 'hips':
      return 'M-3 -76 L -15 -66 L -8 -55 M 3 -76 L 15 -66 L 8 -55';
    case 'palms':
      return `M-3 -76 L -13 -66 L -23 ${(-69 - wob).toFixed(1)} M 3 -76 L 13 -66 L 23 ${(-69 - wob).toFixed(1)}`;
    case 'point':
      return `M-3 -76 L -9 -63 L -11 -50 M 3 -76 L 16 -79 L 29 ${(-82 - wob * 0.5).toFixed(1)}`;
    case 'cross':
      return 'M-3 -76 L -9 -65 L 8 -63 M 3 -76 L 9 -66 L -8 -64';
    case 'appeal':
      return `M-3 -76 L -9 -63 L -11 -50 M 3 -76 L 6 -94 L ${(7 + wob * 0.4).toFixed(1)} -113`;
    case 'headHands':
      return 'M-3 -76 L -16 -88 L -9 -101 M 3 -76 L 16 -88 L 9 -101';
    case 'wave':
      return `M-3 -76 L -14 -87 L ${(-18 - wob).toFixed(1)} -99 M 3 -76 L 16 -73 L 28 ${(-71 + wob).toFixed(1)}`;
    case 'calm':
      return `M-3 -76 L -16 -71 L -28 ${(-73 + wob * 0.3).toFixed(1)} M 3 -76 L 16 -71 L 28 ${(-73 + wob * 0.3).toFixed(1)}`;
    case 'whistle':
      return 'M-3 -76 L -12 -64 L -14 -52 M 3 -76 L 12 -94 L 13 -110';
    default:
      return `M-3 -76 L -9 -63 L ${(-11 + 0 * +w).toFixed(1)} -50 M 3 -76 L 9 -63 L 11 -50`;
  }
}

function FaceMarks({ face, talkOpen, sw }: { face: Face; talkOpen: boolean; sw: number }) {
  const eyeR = 1.25;
  const happy = face === 'happy';
  const brows: Record<Face, string> = {
    neutral: 'M-5.6 -98.6 L -1.8 -98.6 M 1.8 -98.6 L 5.6 -98.6',
    flat: 'M-5.6 -97.8 L -1.8 -97.6 M 1.8 -97.6 L 5.6 -97.8',
    angry: 'M-6 -100 L -1.6 -97.2 M 1.6 -97.2 L 6 -100',
    shout: 'M-6.2 -100.6 L -1.5 -97 M 1.5 -97 L 6.2 -100.6',
    frown: 'M-5.8 -99.6 L -1.8 -97.8 M 1.8 -97.8 L 5.8 -99.6',
    happy: 'M-5.6 -99.4 Q -3.7 -101 -1.8 -99.4 M 1.8 -99.4 Q 3.7 -101 5.6 -99.4',
  };
  let mouth: JSX.Element;
  const open = face === 'shout' || (face === 'angry' && talkOpen) || (face !== 'happy' && talkOpen);
  if (open) {
    const big = face === 'shout' ? (talkOpen ? 1 : 0.75) : 0.65;
    mouth = <ellipse cx="0" cy="-87.6" rx={(2.4 + big * 1.2).toFixed(2)} ry={(1.2 + big * 2.2).toFixed(2)} fill="#22301f" stroke="none" />;
  } else if (face === 'happy') {
    mouth = <path d="M-3.6 -89.4 Q 0 -85.6 3.6 -89.4" fill="none" strokeWidth={sw} />;
  } else if (face === 'frown' || face === 'angry') {
    mouth = <path d="M-3 -87.2 Q 0 -89.8 3 -87.2" fill="none" strokeWidth={sw} />;
  } else {
    mouth = <path d="M-2.4 -88.2 L 2.4 -88.2" fill="none" strokeWidth={sw} />;
  }
  return (
    <g className="match-face" data-face={face}>
      <path d={brows[face]} fill="none" strokeWidth={sw} />
      {happy ? (
        <path d="M-5 -93.4 Q -3.6 -95.4 -2.2 -93.4 M 2.2 -93.4 Q 3.6 -95.4 5 -93.4" fill="none" strokeWidth={sw * 0.9} />
      ) : (
        <>
          <circle cx="-3.6" cy="-94" r={eyeR} fill="#22301f" stroke="none" />
          <circle cx="3.6" cy="-94" r={eyeR} fill="#22301f" stroke="none" />
        </>
      )}
      {mouth}
    </g>
  );
}

function Figure({ mover, x, z, foot, scale, t, whistle, cheer, look }: { mover: Mover; x: number; z: number; foot: P3; scale: number; t: number; whistle: boolean; cheer: boolean; look?: Look }) {
  // running: legs and arms swing with distance covered, so they stop when the player stops
  const prev: V2 = moverAt(mover, t - 120);
  const speed = Math.hypot(x - prev[0], z - prev[1]) / 0.12; // m/s
  const stride = Math.min(1, speed / 4);
  const phase = ((x + z * 0.7) / 1.15) * Math.PI;
  const swing = Math.sin(phase) * 24 * stride;
  const coach = mover.kind === 'coach';
  const facing = mover.id === 'keeper' && !look ? -1 : 1;
  const shirt = coach ? (mover.team === 'red' ? '#8e2f2b' : '#24427a') : mover.role === 'keeper' ? SHIRTS.keeper : SHIRTS[mover.team];
  const h = mover.height ?? 1;
  const s = (scale * 1.8 * h) / 100; // px per figure unit (the figure is drawn 100 units tall = 1.8 m × height)
  // lines stay hand-drawn weight even very close up
  const limb = Math.min(4.6, 13 / s);
  const fine = Math.min(2.6, 7 / s);
  const faceStroke = Math.min(1.5, 5.5 / s);
  const seed = (mover.id.charCodeAt(0) * 7 + mover.id.length * 13) % 17;
  const wob = Math.sin(t / 260 + seed) * 2.2;
  const leg = (a: number) => `M0 -48 L ${(Math.sin((a * Math.PI) / 180) * 48).toFixed(1)} ${(-48 + Math.cos((a * Math.PI) / 180) * 48).toFixed(1)}`;
  const standing = stride < 0.15;
  const legs = standing && look ? `${leg(7)} ${leg(-7)}` : `${leg(swing)} ${leg(-swing)}`;
  let armsKind: Arms = cheer ? 'cheer' : whistle ? 'whistle' : 'run';
  if (look?.arms) armsKind = look.arms;
  else if (look && standing) armsKind = 'down';
  const arms = armPath(armsKind, swing, wob);
  const shakeX = look?.shake ? Math.sin((t / 1000) * Math.PI * 2 * 2.6) * 2.4 * look.shake : 0;
  const lean = look?.lean ?? 0;
  const bobPx = look?.bob ? Math.abs(Math.sin((t / 1000) * Math.PI * 1.7 + seed)) * 14 * look.bob * s : 0;
  const talkOpen = !!look?.talk && Math.sin(t / 55 + seed) > -0.2;
  const back = !!look?.back;
  const numberText = mover.number !== undefined && look ? String(mover.number) : null;
  return (
    <g className="match-figure" data-id={mover.id} data-x={x.toFixed(2)} data-depth={foot[2].toFixed(1)} data-arms={look ? armsKind : undefined} data-face={look?.face && !back ? look.face : undefined} data-back={back || undefined} transform={`translate(${foot[0].toFixed(1)} ${(foot[1] - bobPx).toFixed(1)})`}>
      <ellipse cx="0" cy={bobPx.toFixed(1)} rx={(s * 22).toFixed(2)} ry={(s * 6).toFixed(2)} fill="#2f5a2c" opacity="0.3" />
      <g transform={`scale(${(s * facing).toFixed(4)} ${s.toFixed(4)})`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d={legs} strokeWidth={limb} stroke={coach ? '#3a3d44' : INK} />
        {/* the upper body leans in toward you a little */}
        <g transform={lean ? `translate(0 -48) scale(${(1 + lean * 0.07).toFixed(3)}) translate(0 ${(48 + lean * 2.5).toFixed(2)})` : undefined}>
          <path d="M0 -82 L 0 -47" strokeWidth={limb} />
          {coach ? (
            <path d="M-10 -81 C -4 -84, 4 -84, 10 -81 L 12 -50 L -12 -50 Z" fill={shirt} strokeWidth={fine} />
          ) : (
            <path d="M-9 -80 C -4 -83, 4 -83, 9 -80 L 10 -56 L -10 -56 Z" fill={shirt} strokeWidth={fine} />
          )}
          {numberText && (
            <text x="0" y={back ? -61 : -64.5} textAnchor="middle" fontSize={back ? 15 : 8} fontFamily="var(--font-marker), sans-serif" fill="#fdfcf8" stroke="none">
              {numberText}
            </text>
          )}
          <path d={arms} strokeWidth={limb} />
          {armsKind === 'cheer' && look && (
            <g fill={INK} stroke="none">
              <circle cx="-15" cy={(-109 - wob).toFixed(1)} r="2.6" />
              <circle cx="15" cy={(-109 + wob).toFixed(1)} r="2.6" />
            </g>
          )}
          <g transform={shakeX ? `translate(${shakeX.toFixed(2)} 0)` : undefined}>
            <circle cx="0" cy="-93" r="10.5" fill="#fdfcf8" strokeWidth={Math.min(3, 8 / s)} />
            {coach && (
              <g fill={shirt} strokeWidth={fine}>
                <path d="M-10.6 -96 C -9 -107, 9 -107, 10.6 -96 Z" />
                <path d={back ? 'M-4 -96.5 L -14 -95.6' : 'M4 -96.5 L 14 -95.6'} />
              </g>
            )}
            {look?.face && !back && <FaceMarks face={look.face} talkOpen={talkOpen} sw={faceStroke} />}
          </g>
        </g>
        {whistle && <path d="M14 -100 q 6 -4 0 -9 M 20 -102 q 8 -6 0 -13" strokeWidth="2.5" stroke="#2b2e35" />}
      </g>
    </g>
  );
}

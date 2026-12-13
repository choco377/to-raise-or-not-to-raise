import { useEffect, useRef, useState } from 'react';
import { KITS, Legs, Upper, type Arm, type Kit, type Leg } from '../StickBody';
import { smoothPath, treeLine } from './sketch';
import './FieldBackdrop.css';

/**
 * The soccer field on match morning, seen from just inside the near touchline (first person).
 * The pitch itself is drawn in x 0–1600; the scenery continues far to both sides
 * (x −3800 to 5400) so the view can pan while turning around. The drawing always
 * fills the screen's height, and x = 800 sits in the middle of the camera's view.
 *
 * Two layers with the same viewBox: a still one and a light one on top with the
 * things that move (clouds, players). Right after it first appears, the still
 * layer is swapped for an identical picture of itself (an image of the same SVG):
 * its hand-drawn wobble filter is expensive, and as live SVG the browser would
 * recompute it on every frame the players move. As an image it's drawn once.
 *
 * Perspective: lines that run away from us meet at VANISH (high above the field),
 * and anything drawn at screen height y is scaled by depth(y).
 */
const VANISH = { x: 800, y: 200 };
const FAR_Y = 380; // far touchline
const NEAR_Y = 850; // where the grass right in front of us begins (the near touchline is under our feet)
const FAR_LEFT = 330; // far corners
const FAR_RIGHT = 1270;

/** Size multiplier for something standing at screen height y (1 at the far touchline). */
const depth = (y: number) => (y - VANISH.y) / (FAR_Y - VANISH.y);
/** Screen x of a line that starts at farX on the far touchline, at screen height y. */
const along = (farX: number, y: number) => VANISH.x + (farX - VANISH.x) * depth(y);
const mirror = (x: number) => 1600 - x;

const INK = '#22301f';
const LINE = '#f6f8f0';

type Pt = [number, number];
const path = (pts: Pt[], close = false) => `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')}${close ? ' Z' : ''}`;

/* ---------- field markings ---------- */

const goalLineLeft = (y: number): Pt => [along(FAR_LEFT, y), y];
const goalLineRight = (y: number): Pt => [along(FAR_RIGHT, y), y];

/** A box drawn off the left goal line between screen heights y1 and y2, reaching `inward` (at depth 1). */
function boxLeft(y1: number, y2: number, inward: number): Pt[] {
  const a = goalLineLeft(y1);
  const d = goalLineLeft(y2);
  return [a, [a[0] + inward * depth(y1), y1], [d[0] + inward * depth(y2), y2], d];
}
const mirrorPts = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [mirror(x), y]);

const PENALTY_LEFT = boxLeft(392, 478, 150);
const GOAL_AREA_LEFT = boxLeft(404, 458, 55);

/** Mowing stripes: bands that run away from us, between lines through the vanishing point. */
const STRIPES: string[] = [];
for (let i = 0; i < 10; i += 2) {
  const x1 = FAR_LEFT + ((FAR_RIGHT - FAR_LEFT) / 10) * i;
  const x2 = FAR_LEFT + ((FAR_RIGHT - FAR_LEFT) / 10) * (i + 1);
  STRIPES.push(path([[x1, FAR_Y], [x2, FAR_Y], [along(x2, 900), 900], [along(x1, 900), 900]], true));
}

/* ---------- goals ---------- */

function Goal({ side }: { side: 'left' | 'right' }) {
  const flip = (p: Pt): Pt => (side === 'left' ? p : [mirror(p[0]), p[1]]);
  const postA = goalLineLeft(410);
  const postB = goalLineLeft(446);
  const h = (y: number) => 46 * depth(y);
  const topA: Pt = [postA[0], postA[1] - h(postA[1])];
  const topB: Pt = [postB[0], postB[1] - h(postB[1])];
  const back = (p: Pt, k: number): Pt => [p[0] - 30 * depth(p[1]), p[1] - k * depth(p[1])];
  const net = [
    path([topA, back(topA, 2), back(postA, 0), postA].map(flip)),
    path([topB, back(topB, 2), back(postB, 0), postB].map(flip)),
    path([back(topA, 2), back(topB, 2)].map(flip)),
    path([back(postA, 0), back(postB, 0)].map(flip)),
  ];
  // a few net threads
  const threads: string[] = [];
  for (let t = 0.2; t < 1; t += 0.2) {
    const mix = (p: Pt, q: Pt): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    threads.push(path([mix(topA, topB), mix(back(topA, 2), back(topB, 2)), mix(back(postA, 0), back(postB, 0))].map(flip)));
  }
  return (
    <g className="field-goal">
      <g fill="none" stroke="#e6ebe4" strokeWidth="1.2" opacity="0.75">
        {net.map((d, i) => <path key={i} d={d} />)}
        {threads.map((d, i) => <path key={`t${i}`} d={d} />)}
      </g>
      <path d={path([postA, topA, topB, postB].map(flip))} fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d={path([postA, topA, topB, postB].map(flip))} fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinejoin="round" />
    </g>
  );
}

/* ---------- people: simple stick figures with blank round heads ---------- */

type Pose = 'stand' | 'jog' | 'stretch' | 'kick' | 'arms-crossed';
interface Person {
  x: number;
  y: number; // feet
  pose: Pose;
  shirt: string;
  coach?: boolean; // a longer jacket, slightly bigger
  bob?: boolean; // jogging in place (animated)
  facing?: 1 | -1;
}

const RED = '#d9534f';
const BLUE = '#4a7fd4';
const REF = '#33363d';

const p = (x: number, y: number, pose: Pose, shirt: string, extra: Partial<Person> = {}): Person => ({ x, y, pose, shirt, ...extra });

const PEOPLE: Person[] = [
  // coaches by the benches on the far side
  p(648, 384, 'arms-crossed', '#3d5a44', { coach: true }),
  p(962, 384, 'stand', '#8a6a4a', { coach: true, facing: -1 }),
  // red team warming up in the left half
  p(560, 430, 'jog', RED, { bob: true }),
  p(468, 470, 'stretch', RED),
  p(640, 470, 'kick', RED),
  p(728, 486, 'stand', RED, { facing: -1 }),
  p(520, 545, 'jog', RED, { bob: true }),
  p(660, 600, 'stretch', RED),
  // blue team in the right half
  p(1040, 432, 'jog', BLUE, { bob: true, facing: -1 }),
  p(1138, 468, 'stretch', BLUE),
  p(960, 474, 'kick', BLUE, { facing: -1 }),
  p(876, 490, 'stand', BLUE),
  p(1080, 548, 'jog', BLUE, { bob: true, facing: -1 }),
  p(946, 604, 'stretch', BLUE),
  // the center referee, near the middle
  p(800, 448, 'stretch', REF),
];

/** Joints per pose (figure units: 100 tall, feet at y 0): each leg hip → knee → foot, each arm elbow → hand. */
const POSES: Record<Pose, { legs: [Leg, Leg]; arms: [Arm, Arm] }> = {
  stand: { legs: [[[-3, -50], [-5, -25], [-7, 0]], [[3, -50], [5, -25], [7, 0]]], arms: [[[-13, -63], [-15, -50]], [[13, -63], [15, -50]]] },
  jog: { legs: [[[-3, -50], [-9, -26], [-18, -10]], [[3, -50], [11, -27], [6, 0]]], arms: [[[-15, -66], [-8, -55]], [[16, -69], [23, -79]]] },
  stretch: { legs: [[[-3, -50], [-9.5, -25], [-16, 0]], [[3, -50], [9.5, -25], [16, 0]]], arms: [[[-19, -91], [-31, -105]], [[19, -91], [31, -105]]] },
  kick: { legs: [[[-3, -50], [-3.5, -25], [-4, 0]], [[3, -50], [15, -27], [29, -22]]], arms: [[[-18, -70], [-27, -61]], [[17, -72], [26, -73]]] },
  'arms-crossed': { legs: [[[-3, -50], [-5, -25], [-7, 0]], [[3, -50], [5, -25], [7, 0]]], arms: [[[-12, -65], [7.5, -63]], [[12, -67], [-7.5, -65]]] },
};

const kitFor = (shirt: string): Kit => (shirt === RED ? KITS.red : shirt === BLUE ? KITS.blue : shirt === REF ? KITS.referee : { shirt, shorts: shirt, socks: shirt });

function Figure({ person }: { person: Person }) {
  const s = (person.coach ? 0.42 : 0.38) * depth(person.y);
  const pose = POSES[person.pose];
  const flip = person.facing ?? 1;
  const kit = kitFor(person.shirt);
  return (
    <g transform={`translate(${person.x} ${person.y})`}>
      {/* long morning shadow, falling away from the low sun on the left */}
      <ellipse cx={16 * s * 3} cy={1} rx={30 * s * 1.6} ry={5 * s} fill="#2f5a2c" opacity="0.32" />
      <g className={person.bob ? 'field-person--bob' : undefined}>
        <g
          transform={`scale(${(s * flip).toFixed(3)} ${s.toFixed(3)})`}
          fill="none"
          stroke={INK}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Legs legs={pose.legs} kit={kit} limb={4.6} fine={2.6} trousers={person.coach ? '#3a3d44' : undefined} />
          <Upper arms={pose.arms} kit={kit} limb={4.6} fine={2.6} coach={person.coach} />
          {/* round head, blank face */}
          <circle cx="0" cy="-93" r="10.5" fill="#fdfcf8" strokeWidth="3" />
        </g>
      </g>
    </g>
  );
}

/* ---------- scenery beyond the sides ---------- */

const SIDE_HILLS = `${smoothPath([
  [-3800, 322], [-3000, 296], [-2200, 312], [-1400, 300], [-700, 318], [-20, 330], [800, 300], [1620, 300],
  [2300, 284], [3000, 304], [3800, 290], [4600, 306], [5400, 298],
])} L 5400 380 L -3800 380 Z`;
const SIDE_TREES_LEFT = treeLine(-3800, 200, 372, 290, 332, [70, 150], 41); // its right end hides behind the left cluster
const SIDE_TREES_RIGHT = treeLine(1300, 5400, 372, 288, 330, [70, 150], 43); // its left end hides behind the right cluster

const VIEWBOX = '-3800 0 9200 900';

/* ---------- the whole view ---------- */

/** Turns a rendered SVG into an image URL of exactly the same drawing. */
function useSnapshot(svg: SVGSVGElement | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!svg) return;
    let made: string | null = null;
    let live = true;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '100%');
    clone.setAttribute('height', '100%');
    made = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.src = made;
    img
      .decode()
      .then(() => live && setUrl(made))
      .catch(() => {}); // keep the live SVG if the image can't be made
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [svg]);
  return url;
}

export default function FieldBackdrop() {
  const [stillSvg, setStillSvg] = useState<SVGSVGElement | null>(null);
  const snapshot = useSnapshot(stillSvg);
  const firstSvg = useRef(true);
  return (
    <div
      className="field-backdrop"
      role="img"
      aria-label="A soccer field in the morning. Stick-figure players in red and blue shirts are warming up, with goals at each end and coaches on the far side."
    >
    {snapshot && <img className="field-backdrop__still" src={snapshot} alt="" aria-hidden="true" draggable={false} />}
    <svg
      className="field-backdrop__still"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={snapshot ? { display: 'none' } : undefined}
      ref={(el) => {
        if (el && firstSvg.current) {
          firstSvg.current = false;
          setStillSvg(el);
        }
      }}
    >
      <defs>
        <linearGradient id="field-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fd0f2" />
          <stop offset="0.6" stopColor="#d6ecf6" />
          <stop offset="1" stopColor="#fbefd2" />
        </linearGradient>
        <radialGradient id="field-sun-glow">
          <stop offset="0.25" stopColor="#fff6d6" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff2c4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="field-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86c47a" />
          <stop offset="1" stopColor="#5ea655" />
        </linearGradient>
        <filter id="field-wobble" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="5" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* sky and sun (the clouds drift on the light layer) */}
      <rect x="-3800" width="9200" height="420" fill="url(#field-sky)" />
      <circle cx="300" cy="120" r="150" fill="url(#field-sun-glow)" />
      <circle cx="300" cy="120" r="44" fill="#fff3c4" stroke="#f2cf72" strokeWidth="3" />
      {/* scenery beyond the edges of the main drawing (seen while turning) */}
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d={SIDE_HILLS} fill="#b9d6b0" />
        <path d={SIDE_TREES_LEFT} fill="#6aa36a" stroke={INK} strokeWidth="2.5" />
        <path d={SIDE_TREES_RIGHT} fill="#6aa36a" stroke={INK} strokeWidth="2.5" />
        <path d="M-3800 366 L 5400 366" stroke="#e8e2d2" strokeWidth="4" />
        <rect x="-3800" y="368" width="9200" height="560" fill="url(#field-grass)" />
        <path d={`M-3800 ${NEAR_Y + 6} L 5400 ${NEAR_Y + 6} L 5400 920 L -3800 920 Z`} fill="#4f9448" opacity="0.55" />
      </g>

      <g filter="url(#field-wobble)" strokeLinejoin="round" strokeLinecap="round">
        {/* distant hills and a line of trees */}
        <path d="M-20 330 C 200 270, 420 300, 640 286 C 860 272, 1080 300, 1300 280 C 1440 268, 1560 290, 1620 300 L 1620 380 L -20 380 Z" fill="#b9d6b0" />
        <g fill="#6aa36a" stroke={INK} strokeWidth="2.5">
          <path d="M-20 360 C -10 300, 60 290, 80 320 C 96 280, 170 280, 180 318 C 200 290, 260 296, 262 330 C 290 300, 350 306, 352 338 C 380 312, 440 316, 444 344 L 444 372 L -20 372 Z" />
          <path d="M1156 344 C 1160 316, 1220 312, 1236 338 C 1250 300, 1320 296, 1334 326 C 1352 296, 1420 292, 1432 324 C 1452 300, 1510 300, 1516 332 C 1540 310, 1600 312, 1622 338 C 1640 356, 1660 366, 1680 376 L 1156 376 Z" />
        </g>
        <g fill="#5b9460" stroke={INK} strokeWidth="2.5">
          <path d="M430 370 C 436 342, 486 336, 500 356 C 512 330, 566 330, 574 356 L 574 372 L 430 372 Z" />
          <path d="M1030 370 C 1036 344, 1086 338, 1098 358 C 1110 334, 1160 334, 1170 358 L 1170 372 L 1030 372 Z" />
        </g>
        {/* low fence behind the far touchline */}
        <path d="M-20 366 L 1620 366" stroke="#e8e2d2" strokeWidth="4" />
        <path d="M-20 366 L 1620 366" stroke={INK} strokeWidth="1.5" opacity="0.4" transform="translate(0 3)" />

        {/* grass */}
        <rect x="-20" y="368" width="1640" height="560" fill="url(#field-grass)" />
        <g fill="#ffffff" opacity="0.08">
          {STRIPES.map((d, i) => <path key={i} d={d} />)}
        </g>

        {/* team benches on the far side */}
        <g fill="#c6a47c" stroke={INK} strokeWidth="2">
          <path d="M590 368 L 700 368 L 700 375 L 590 375 Z" />
          <path d="M900 368 L 1010 368 L 1010 375 L 900 375 Z" />
        </g>

        {/* field markings */}
        <g fill="none" stroke={LINE} strokeWidth="3.5" opacity="0.95">
          <path d={path([[FAR_LEFT, FAR_Y], [FAR_RIGHT, FAR_Y]])} />
          <path d={path([goalLineLeft(FAR_Y), goalLineLeft(920)])} />
          <path d={path([goalLineRight(FAR_Y), goalLineRight(920)])} />
          <path d="M800 380 L 800 920" />
          <ellipse cx="800" cy="522" rx="240" ry="62" />
          <path d={path(PENALTY_LEFT)} />
          <path d={path(mirrorPts(PENALTY_LEFT))} />
          <path d={path(GOAL_AREA_LEFT)} />
          <path d={path(mirrorPts(GOAL_AREA_LEFT))} />
        </g>
        <g fill={LINE}>
          <ellipse cx="800" cy="522" rx="5" ry="2.5" />
        </g>

        {/* corner flags at the far corners */}
        {[FAR_LEFT, FAR_RIGHT].map((x) => (
          <g key={x}>
            <path d={`M${x} ${FAR_Y} L ${x} ${FAR_Y - 30}`} stroke={INK} strokeWidth="2.5" />
            <path d={`M${x} ${FAR_Y - 30} L ${x + 12} ${FAR_Y - 25} L ${x} ${FAR_Y - 20} Z`} fill="#ffd45c" stroke={INK} strokeWidth="1.5" />
          </g>
        ))}

        {/* warm-up cones */}
        <g fill="#ff8a3d" stroke={INK} strokeWidth="1.5">
          {[[500, 452], [540, 452], [580, 452], [1020, 456], [1060, 456], [1100, 456]].map(([x, y]) => (
            <path key={`${x}`} d={`M${x - 5} ${y} L ${x} ${y - 11} L ${x + 5} ${y} Z`} />
          ))}
        </g>
        {/* practice balls */}
        <g fill="#ffffff" stroke={INK} strokeWidth="1.5">
          <circle cx="668" cy="472" r="5" />
          <circle cx="930" cy="476" r="5" />
          <circle cx="602" cy="604" r="6.5" />
        </g>

        <Goal side="left" />
        <Goal side="right" />
      </g>

      {/* the strip of grass right in front of us */}
      <path d={`M-20 ${NEAR_Y + 6} L 1620 ${NEAR_Y + 6} L 1620 920 L -20 920 Z`} fill="#4f9448" opacity="0.55" />
    </svg>
    <svg className="field-backdrop__live" viewBox={VIEWBOX} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#ffffff" stroke="#c9dbe6" strokeWidth="2.5" className="field-clouds">
        <path d="M620 120 C 612 96, 650 84, 668 102 C 680 76, 730 78, 736 108 C 762 102, 778 126, 756 138 L 632 140 C 608 140, 604 126, 620 120 Z" />
        <path d="M1130 80 C 1124 62, 1152 54, 1166 68 C 1176 50, 1214 52, 1218 74 C 1238 70, 1250 88, 1232 96 L 1140 98 C 1122 98, 1118 86, 1130 80 Z" />
        <path d="M1380 170 C 1376 156, 1396 150, 1406 160 C 1414 146, 1440 148, 1444 164 C 1458 162, 1466 174, 1452 180 L 1388 181 C 1374 181, 1372 173, 1380 170 Z" />
        <path d="M1900 110 C 1892 86, 1930 74, 1948 92 C 1960 66, 2010 68, 2016 98 C 2042 92, 2058 116, 2036 128 L 1912 130 C 1888 130, 1884 116, 1900 110 Z" />
        <path d="M2500 190 C 2496 176, 2516 170, 2526 180 C 2534 166, 2560 168, 2564 184 C 2578 182, 2586 194, 2572 200 L 2508 201 C 2494 201, 2492 193, 2500 190 Z" />
        <path d="M-420 150 C -426 132, -398 124, -384 138 C -374 120, -336 122, -332 144 C -312 140, -300 158, -318 166 L -410 168 C -428 168, -432 156, -420 150 Z" />
      </g>

      {/* people, back to front so nearer players overlap farther ones */}
      {[...PEOPLE].sort((a, b) => a.y - b.y).map((person, i) => (
        <Figure key={i} person={person} />
      ))}
    </svg>
    </div>
  );
}

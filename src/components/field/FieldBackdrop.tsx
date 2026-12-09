import './FieldBackdrop.css';

/**
 * The soccer field on match morning, seen from the near sideline (first person).
 * Fills the whole window (1600×900 drawing, cropped at the sides on narrow screens).
 *
 * Perspective: lines that run away from us meet at VANISH (high above the field),
 * and anything drawn at screen height y is scaled by depth(y).
 */
const VANISH = { x: 800, y: 200 };
const FAR_Y = 380; // far touchline
const NEAR_Y = 850; // near touchline (we stand just behind it)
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

/* ---------- people ---------- */

type Pose = 'stand' | 'jog' | 'stretch' | 'kick' | 'arms-crossed';
interface Person {
  x: number;
  y: number; // feet
  pose: Pose;
  shirt: string;
  shorts: string;
  socks: string;
  skin: string;
  hair: string;
  coach?: boolean;
  bob?: boolean; // jogging in place (animated)
  facing?: 1 | -1;
}

const SKIN = ['#f1c7a0', '#c98e64', '#8d5a3b', '#e8b98f', '#6b4430', '#d9a27a'];
const HAIR = ['#2b1d18', '#4a3226', '#1d1b1a', '#7a4b2a', '#2b1d18', '#c8a165'];
const RED = { shirt: '#d9534f', shorts: '#f4f1ea', socks: '#d9534f' };
const BLUE = { shirt: '#4a7fd4', shorts: '#23314f', socks: '#4a7fd4' };
const REF = { shirt: '#22252b', shorts: '#22252b', socks: '#22252b' };

const p = (x: number, y: number, pose: Pose, kit: typeof RED, i: number, extra: Partial<Person> = {}): Person => ({
  x, y, pose, ...kit, skin: SKIN[i % SKIN.length], hair: HAIR[(i * 5) % HAIR.length], ...extra,
});

const PEOPLE: Person[] = [
  // coaches and benches on the far side
  p(648, 384, 'arms-crossed', { shirt: '#3d5a44', shorts: '#2a2d33', socks: '#2a2d33' }, 2, { coach: true }),
  p(962, 384, 'stand', { shirt: '#6a4a3a', shorts: '#2a2d33', socks: '#2a2d33' }, 4, { coach: true, facing: -1 }),
  // red team warming up in the left half
  p(560, 430, 'jog', RED, 0, { bob: true }),
  p(468, 470, 'stretch', RED, 1),
  p(640, 470, 'kick', RED, 2),
  p(728, 486, 'stand', RED, 3, { facing: -1 }),
  p(520, 545, 'jog', RED, 4, { bob: true }),
  p(660, 600, 'stretch', RED, 5),
  // blue team in the right half
  p(1040, 432, 'jog', BLUE, 3, { bob: true, facing: -1 }),
  p(1138, 468, 'stretch', BLUE, 0),
  p(960, 474, 'kick', BLUE, 5, { facing: -1 }),
  p(876, 490, 'stand', BLUE, 1),
  p(1080, 548, 'jog', BLUE, 2, { bob: true, facing: -1 }),
  p(946, 604, 'stretch', BLUE, 4),
  // the center referee, near the middle
  p(800, 448, 'stretch', REF, 1),
];

/** Limb paths per pose, in a 100-unit-tall figure with feet at (0,0). */
const POSES: Record<Pose, { legs: string; arms: string }> = {
  stand: { legs: 'M-5 -48 L -6 0 M 5 -48 L 6 0', arms: 'M-12 -77 L -15 -52 M 12 -77 L 15 -52' },
  jog: { legs: 'M-4 -48 L -8 -24 L -17 -6 M 4 -48 L 12 -26 L 6 -2', arms: 'M-12 -77 L -19 -62 L -12 -55 M 12 -77 L 19 -66 L 23 -75' },
  stretch: { legs: 'M-6 -48 L -16 0 M 6 -48 L 16 0', arms: 'M-11 -78 L -9 -108 M 11 -78 L 9 -108' },
  kick: { legs: 'M-3 -48 L -4 0 M 3 -48 L 16 -22 L 27 -18', arms: 'M-12 -77 L -25 -63 M 12 -77 L 23 -70' },
  'arms-crossed': { legs: 'M-5 -48 L -6 0 M 5 -48 L 6 0', arms: 'M-12 -76 L -4 -62 L 12 -66 M 12 -76 L 4 -62 L -12 -66' },
};

function Figure({ person }: { person: Person }) {
  const s = (person.coach ? 0.42 : 0.38) * depth(person.y);
  const pose = POSES[person.pose];
  const flip = person.facing ?? 1;
  return (
    <g transform={`translate(${person.x} ${person.y})`}>
      {/* long morning shadow, falling away from the low sun on the left */}
      <ellipse cx={16 * s * 3} cy={1} rx={30 * s * 1.6} ry={5 * s} fill="#2f5a2c" opacity="0.32" />
      <g className={person.bob ? 'field-person--bob' : undefined}>
        <g transform={`scale(${(s * flip).toFixed(3)} ${s.toFixed(3)})`} strokeLinecap="round" strokeLinejoin="round">
          {/* legs: long socks, with bare knees and thighs above (dashes restart on each leg);
              coaches wear long trousers */}
          <path d={pose.legs} fill="none" stroke={INK} strokeWidth="11" />
          <path d={pose.legs} fill="none" stroke={person.coach ? person.shorts : person.socks} strokeWidth="7" />
          {!person.coach && (
            <path d={pose.legs} fill="none" stroke={person.skin} strokeWidth="7" strokeLinecap="butt" strokeDasharray="24 300" />
          )}
          {/* arms */}
          <path d={pose.arms} fill="none" stroke={INK} strokeWidth="10" />
          <path d={pose.arms} fill="none" stroke={person.coach ? person.shirt : person.skin} strokeWidth="6" />
          {/* shorts and shirt */}
          {!person.coach && <path d="M-12 -55 L 12 -55 L 13 -42 L 1 -42 L 0 -46 L -1 -42 L -13 -42 Z" fill={person.shorts} stroke={INK} strokeWidth="2.5" />}
          <path
            d={person.coach ? 'M-13 -82 C -6 -86, 6 -86, 13 -82 L 14 -44 L -14 -44 Z' : 'M-13 -82 C -6 -86, 6 -86, 13 -82 L 13 -54 L -13 -54 Z'}
            fill={person.shirt}
            stroke={INK}
            strokeWidth="2.5"
          />
          {/* head */}
          <circle cx="0" cy="-93" r="9.5" fill={person.skin} stroke={INK} strokeWidth="2.5" />
          <path d="M-9.5 -94 C -10 -104, 10 -104, 9.5 -94 C 6 -99, -6 -99, -9.5 -94 Z" fill={person.hair} />
        </g>
      </g>
    </g>
  );
}

/* ---------- the whole view ---------- */

export default function FieldBackdrop() {
  return (
    <svg
      className="field-backdrop"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="A soccer field in the morning, seen from the sideline. Players in red and blue are warming up, with goals at each end and coaches on the far side."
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

      {/* sky, sun, clouds */}
      <rect width="1600" height="420" fill="url(#field-sky)" />
      <circle cx="300" cy="120" r="150" fill="url(#field-sun-glow)" />
      <circle cx="300" cy="120" r="44" fill="#fff3c4" stroke="#f2cf72" strokeWidth="3" />
      <g fill="#ffffff" stroke="#c9dbe6" strokeWidth="2.5" className="field-clouds">
        <path d="M620 120 C 612 96, 650 84, 668 102 C 680 76, 730 78, 736 108 C 762 102, 778 126, 756 138 L 632 140 C 608 140, 604 126, 620 120 Z" />
        <path d="M1130 80 C 1124 62, 1152 54, 1166 68 C 1176 50, 1214 52, 1218 74 C 1238 70, 1250 88, 1232 96 L 1140 98 C 1122 98, 1118 86, 1130 80 Z" />
        <path d="M1380 170 C 1376 156, 1396 150, 1406 160 C 1414 146, 1440 148, 1444 164 C 1458 162, 1466 174, 1452 180 L 1388 181 C 1374 181, 1372 173, 1380 170 Z" />
      </g>

      <g filter="url(#field-wobble)" strokeLinejoin="round" strokeLinecap="round">
        {/* distant hills and a line of trees */}
        <path d="M-20 330 C 200 270, 420 300, 640 286 C 860 272, 1080 300, 1300 280 C 1440 268, 1560 290, 1620 300 L 1620 380 L -20 380 Z" fill="#b9d6b0" />
        <g fill="#6aa36a" stroke={INK} strokeWidth="2.5">
          <path d="M-20 360 C -10 300, 60 290, 80 320 C 96 280, 170 280, 180 318 C 200 290, 260 296, 262 330 C 290 300, 350 306, 352 338 C 380 312, 440 316, 444 344 L 444 372 L -20 372 Z" />
          <path d="M1156 344 C 1160 316, 1220 312, 1236 338 C 1250 300, 1320 296, 1334 326 C 1352 296, 1420 292, 1432 324 C 1452 300, 1510 300, 1516 332 C 1540 310, 1600 312, 1620 340 L 1620 372 L 1156 372 Z" />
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
          <path d={`M-20 ${NEAR_Y} L 1620 ${NEAR_Y}`} strokeWidth="6" />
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

      {/* people, back to front so nearer players overlap farther ones */}
      {[...PEOPLE].sort((a, b) => a.y - b.y).map((person, i) => (
        <Figure key={i} person={person} />
      ))}

      {/* the strip of grass right in front of us */}
      <path d={`M-20 ${NEAR_Y + 6} L 1620 ${NEAR_Y + 6} L 1620 920 L -20 920 Z`} fill="#4f9448" opacity="0.55" />
    </svg>
  );
}

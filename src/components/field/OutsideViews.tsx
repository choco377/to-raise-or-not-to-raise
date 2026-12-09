import { type ReactNode } from 'react';

/**
 * What you see after turning around at the touchline, toward the outside of the field.
 *
 * Both drawings use the same trick so they fit any screen: a very wide viewBox
 * (4000 × 1000) with "slice", so the full height always shows and the sides are
 * cropped. One drawing unit is therefore always 1/1000 of the screen height,
 * and x = 0 is the middle of the screen. The clickable objects are placed in
 * the same units (see FieldScreen.css), so they always line up with the grass.
 */

const INK = '#22301f';

/** Small seeded random numbers, so the scattered grass looks the same every time. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A little V-shaped grass tuft at (x, y), `size` tall. */
const tuft = (x: number, y: number, size: number) =>
  `M${(x - size * 0.45).toFixed(1)} ${(y - size * 0.7).toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + size * 0.1).toFixed(1)} ${(y - size).toFixed(1)} M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + size * 0.5).toFixed(1)} ${(y - size * 0.65).toFixed(1)}`;

function Wobble({ id, scale = 4 }: { id: string; scale?: number }) {
  return (
    <filter id={id} x="-2%" y="-5%" width="104%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="11" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale={scale} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
}

function View({ className, label, children }: { className: string; label?: string; children: ReactNode }) {
  return (
    <svg
      className={`outside-view ${className}`}
      viewBox="-2000 0 4000 1000"
      preserveAspectRatio="xMidYMid slice"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </svg>
  );
}

/* ---------------------------------------------------------------------------
 * 1. Looking straight out, past the touchline (seen while turning around).
 * ------------------------------------------------------------------------ */

const HORIZON = 470;

const TREE_LINE = (() => {
  const rand = seeded(3);
  let d = `M-2050 ${HORIZON + 6} L -2050 420`;
  for (let x = -2050; x < 2050; ) {
    const w = 70 + rand() * 90;
    const top = 360 + rand() * 50;
    d += ` C ${(x + w * 0.1).toFixed(0)} ${top.toFixed(0)}, ${(x + w * 0.9).toFixed(0)} ${top.toFixed(0)}, ${(x + w).toFixed(0)} ${(405 + rand() * 20).toFixed(0)}`;
    x += w;
  }
  return `${d} L 2050 ${HORIZON + 6} Z`;
})();

const CARS: [number, string][] = [
  [-1180, '#e9e2d0'],
  [-1010, '#c75a50'],
  [-560, '#4a6fa5'],
  [-430, '#ece9df'],
  [520, '#f2c14e'],
  [660, '#7d8a96'],
  [1180, '#3f6e5a'],
  [1330, '#e9e2d0'],
];

const car = (x: number) =>
  `M${x - 46} 497 L ${x - 46} 480 L ${x - 30} 477 L ${x - 18} 464 L ${x + 16} 464 L ${x + 28} 477 L ${x + 46} 480 L ${x + 46} 497 Z`;

const HORIZON_TUFTS = (() => {
  const rand = seeded(21);
  const out: string[] = [];
  for (let i = 0; i < 260; i++) {
    const y = 515 + rand() ** 0.8 * 490;
    const k = (y - HORIZON) / (1000 - HORIZON);
    out.push(tuft(-2000 + rand() * 4000, y, 4 + k * 26));
  }
  return out.join(' ');
})();

/** A parent sitting on the bleacher: a stick figure with a blank round head. */
function Sitter({ x, y, shirt }: { x: number; y: number; shirt: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.42)`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-2 -40 L 20 -40 L 22 0 M 2 -40 L 24 -42 L 28 -2" strokeWidth="4.6" />
      <path d="M0 -74 L 0 -40" strokeWidth="4.6" />
      <path d="M-9 -72 C -4 -75, 4 -75, 9 -72 L 10 -46 L -10 -46 Z" fill={shirt} strokeWidth="2.6" />
      <path d="M-3 -68 L -11 -52 L 4 -46 M 3 -68 L 12 -54 L 16 -46" strokeWidth="4.6" />
      <circle cx="0" cy="-85" r="10.5" fill="#fdfcf8" strokeWidth="3" />
    </g>
  );
}

export function HorizonView() {
  return (
    <View className="outside-view--horizon">
      <defs>
        <linearGradient id="out-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fd0f2" />
          <stop offset="1" stopColor="#e2f0f2" />
        </linearGradient>
        <linearGradient id="out-grass-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3cb85" />
          <stop offset="1" stopColor="#86ba6a" />
        </linearGradient>
        <pattern id="out-chainlink" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 L 0 14 M 0 0 L 14 0" stroke="#8b9098" strokeWidth="1.2" />
        </pattern>
        <Wobble id="out-wobble" />
      </defs>

      <rect x="-2000" y="0" width="4000" height={HORIZON + 10} fill="url(#out-sky)" />
      <g fill="#ffffff" stroke="#c9dbe6" strokeWidth="2.5">
        <path d="M-720 150 C -728 126, -690 114, -672 132 C -660 106, -610 108, -604 138 C -578 132, -562 156, -584 168 L -708 170 C -732 170, -736 156, -720 150 Z" />
        <path d="M380 96 C 374 78, 402 70, 416 84 C 426 66, 464 68, 468 90 C 488 86, 500 104, 482 112 L 390 114 C 372 114, 368 102, 380 96 Z" />
        <path d="M1260 200 C 1256 186, 1276 180, 1286 190 C 1294 176, 1320 178, 1324 194 C 1338 192, 1346 204, 1332 210 L 1268 211 C 1254 211, 1252 203, 1260 200 Z" />
      </g>

      <g filter="url(#out-wobble)" strokeLinejoin="round" strokeLinecap="round">
        {/* trees beyond the parking lot */}
        <path d={TREE_LINE} fill="#6aa36a" stroke={INK} strokeWidth="2.5" />
        {/* parking lot and cars */}
        <path d="M-2050 470 L 2050 470 L 2050 500 L -2050 500 Z" fill="#c4bfb1" stroke={INK} strokeWidth="2" />
        {CARS.map(([x, color]) => (
          <g key={x} stroke={INK} strokeWidth="2.2">
            <path d={car(x)} fill={color} />
            <path d={`M${x - 14} 468 L ${x + 12} 468 L ${x + 22} 478 L ${x - 24} 478 Z`} fill="#cfe6f2" strokeWidth="1.6" />
            <circle cx={x - 26} cy="497" r="7" fill="#2b2e33" />
            <circle cx={x + 26} cy="497" r="7" fill="#2b2e33" />
          </g>
        ))}
        {/* chain-link fence */}
        <rect x="-2050" y="452" width="4100" height="56" fill="url(#out-chainlink)" opacity="0.55" />
        <path d="M-2050 452 L 2050 452" stroke="#8b9098" strokeWidth="4" />
        <path d={Array.from({ length: 35 }, (_, i) => `M${-2040 + i * 120} 450 L ${-2040 + i * 120} 510`).join(' ')} stroke="#7d828a" strokeWidth="4" />
        {/* grass outside the field, coming toward us */}
        <rect x="-2050" y="506" width="4100" height="500" fill="url(#out-grass-far)" />
        <path d="M-2050 507 L 2050 507" stroke={INK} strokeWidth="1.5" opacity="0.35" />
        {/* a small bleacher with two early parents */}
        <g stroke={INK} strokeWidth="2.5" fill="#c99a63">
          <path d="M-60 544 L 300 544 L 300 552 L -60 552 Z" />
          <path d="M-40 530 L 280 530 L 280 537 L -40 537 Z" />
          <path d="M-20 516 L 260 516 L 260 522 L -20 522 Z" />
          <path d="M-50 552 L -50 566 M 290 552 L 290 566 M -30 537 L -30 544 M 270 537 L 270 544" fill="none" stroke="#5b5f66" strokeWidth="4" />
        </g>
      </g>
      <Sitter x={40} y={530} shirt="#e9a03b" />
      <Sitter x={170} y={516} shirt="#8a6aa8" />

      <path d={HORIZON_TUFTS} fill="none" stroke="#5f9a4e" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    </View>
  );
}

/* ---------------------------------------------------------------------------
 * 2. Looking down at about 45°: the touchline, and the grass just outside it.
 * ------------------------------------------------------------------------ */

/** Lines running away from us meet far above the top of the screen. */
const VP_Y = -600;
/** How big something on the grass looks at screen height y (1 at the bottom edge). */
export const groundScale = (y: number) => (y - VP_Y) / (1000 - VP_Y);

/** The touchline's centre, in screen units (of 1000). */
export const TOUCHLINE_Y = 700;
const LINE_HALF = 17;

const GROUND = (() => {
  const rand = seeded(9);
  const outside: string[] = [];
  const inside: string[] = [];
  for (let i = 0; i < 420; i++) {
    const y = 10 + rand() * (TOUCHLINE_Y - LINE_HALF - 18);
    outside.push(tuft(-2000 + rand() * 4000, y, 9 + groundScale(y) * 20 * (0.6 + rand() * 0.6)));
  }
  for (let i = 0; i < 140; i++) {
    const y = TOUCHLINE_Y + LINE_HALF + 16 + rand() * (1000 - TOUCHLINE_Y - LINE_HALF - 10);
    inside.push(tuft(-2000 + rand() * 4000, y, 6 + groundScale(y) * 11));
  }
  const clovers: [number, number, number][] = [];
  for (let i = 0; i < 70; i++) {
    const y = 20 + rand() * (TOUCHLINE_Y - 80);
    clovers.push([-1900 + rand() * 3800, y, groundScale(y) * (6 + rand() * 4)]);
  }
  const daisies: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const y = 30 + rand() * (TOUCHLINE_Y - 110);
    daisies.push([-1900 + rand() * 3800, y, groundScale(y) * 9]);
  }
  // mowing stripes inside the field, running toward us
  const stripes: string[] = [];
  const k = groundScale(TOUCHLINE_Y);
  for (let x = -2400; x < 2400; x += 560) {
    const x2 = x + 280;
    stripes.push(`M${x * k} ${TOUCHLINE_Y} L ${x2 * k} ${TOUCHLINE_Y} L ${x2} 1000 L ${x} 1000 Z`);
  }
  return { outside: outside.join(' '), inside: inside.join(' '), clovers, daisies, stripes };
})();

export function GroundView() {
  const top = TOUCHLINE_Y - LINE_HALF;
  const bottom = TOUCHLINE_Y + LINE_HALF;
  return (
    <View
      className="outside-view--ground"
      label="Looking down at the grass just outside the field, past the white touchline at your feet."
    >
      <defs>
        <linearGradient id="ground-out" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86ba6a" />
          <stop offset="1" stopColor="#77ad5d" />
        </linearGradient>
        <linearGradient id="ground-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86c47a" />
          <stop offset="1" stopColor="#7cbb70" />
        </linearGradient>
        <Wobble id="ground-wobble" scale={7} />
      </defs>

      {/* outside the field: longer, unmown grass */}
      <rect x="-2000" y="0" width="4000" height={TOUCHLINE_Y} fill="url(#ground-out)" />
      {/* inside the field (where you stand): mown, with stripes */}
      <rect x="-2000" y={TOUCHLINE_Y} width="4000" height={1000 - TOUCHLINE_Y} fill="url(#ground-in)" />
      <g fill="#ffffff" opacity="0.09">
        {GROUND.stripes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>

      {/* texture */}
      <g fill="#5f9e52" opacity="0.75">
        {GROUND.clovers.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x - r * 0.55} cy={y} r={r * 0.6} />
            <circle cx={x + r * 0.55} cy={y} r={r * 0.6} />
            <circle cx={x} cy={y - r * 0.55} r={r * 0.6} />
          </g>
        ))}
      </g>
      <path d={GROUND.outside} fill="none" stroke="#5a944b" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
      <path d={GROUND.inside} fill="none" stroke="#6aa85d" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      {GROUND.daisies.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1 0.7)`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy={-r * 0.75} rx={r * 0.34} ry={r * 0.62} fill="#fdfcf6" transform={`rotate(${a})`} />
          ))}
          <circle r={r * 0.36} fill="#f2c14e" />
        </g>
      ))}

      {/* the touchline, right in front of your feet */}
      <g filter="url(#ground-wobble)">
        <path d={`M-2050 ${bottom + 3} L 2050 ${bottom + 3}`} stroke="#3f7a38" strokeWidth="5" opacity="0.25" />
        <path d={`M-2050 ${top} L 2050 ${top} L 2050 ${bottom} L -2050 ${bottom} Z`} fill="#f6f8f0" />
      </g>
      {/* a few blades leaning over the line's edges */}
      <path
        d={Array.from({ length: 60 }, (_, i) => {
          const x = -1960 + i * 66 + ((i * 37) % 23);
          return i % 2 ? `M${x} ${top + 6} l -4 -14` : `M${x} ${bottom - 4} l 5 12`;
        }).join(' ')}
        stroke="#76b067"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </View>
  );
}

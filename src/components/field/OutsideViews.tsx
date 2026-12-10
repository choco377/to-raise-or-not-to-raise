import { seeded, smoothPath, treeLine, tuft, wobblyBand } from './sketch';

/**
 * What you see after turning around at the touchline: ONE continuous drawing,
 * from the horizon (looking straight out) down to the grass at your feet.
 * Tilting the camera down = sliding this drawing up, so there is never a seam.
 *
 * Units: 1000 = one screen height; x = 0 is the middle of the view.
 * - y 0–1000: looking straight out (horizon at 40.7%, the same height as the field's).
 * - y 1007–2007: looking down at about 45°, the final, interactive view.
 * Everything on the ground follows one perspective: things shrink toward the
 * horizon, sized by groundScale(y) (1 at the bottom edge).
 */

export const OUT = {
  width: 6000,
  height: 2007,
  horizon: 407,
  /** Where the final view starts (its top edge). */
  finalTop: 1007,
};

/** How big something on the grass looks at height y (1 at the bottom of the final view). */
export const groundScale = (y: number) => (y - OUT.horizon) / (OUT.height - OUT.horizon);

/** The touchline's centre, in the final view's units (0–1000 from its top). */
export const TOUCHLINE_Y = 700;
const LINE_HALF = 17;
const LINE = OUT.finalTop + TOUCHLINE_Y;

const INK = '#22301f';
const X0 = -3000;
const X1 = 3000;

/* ---------- far away: trees, cars, fence, bleacher ---------- */

const FAR_TREES = treeLine(X0, X1, 432, 292, 344, [80, 170], 3);
const FAR_HILLS = `${smoothPath([[X0, 330], [-1800, 316], [-700, 336], [400, 318], [1500, 334], [X1, 320]])} L ${X1} 440 L ${X0} 440 Z`;

const CARS: [number, string][] = [
  [-1500, '#e9e2d0'], [-1330, '#c75a50'], [-860, '#4a6fa5'], [-700, '#ece9df'],
  [-260, '#7d8a96'], [640, '#f2c14e'], [800, '#7d8a96'], [1340, '#3f6e5a'], [1500, '#e9e2d0'], [2100, '#c75a50'],
];
/** A side-on car (4.5 m long, 1.5 m tall at about 35 m away), wheels resting on y = 466. */
const car = (x: number) =>
  `M${x - 68} 466 L ${x - 68} 443 L ${x - 46} 439 L ${x - 28} 421 L ${x + 24} 421 L ${x + 42} 439 L ${x + 68} 443 L ${x + 68} 466 Z`;

/** A parent sitting on the bleacher: a stick figure with a blank round head. */
function Sitter({ x, y, shirt }: { x: number; y: number; shirt: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.85)`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-2 -40 L 20 -40 L 22 0 M 2 -40 L 24 -42 L 28 -2" strokeWidth="4.6" />
      <path d="M0 -74 L 0 -40" strokeWidth="4.6" />
      <path d="M-9 -72 C -4 -75, 4 -75, 9 -72 L 10 -46 L -10 -46 Z" fill={shirt} strokeWidth="2.6" />
      <path d="M-3 -68 L -11 -52 L 4 -46 M 3 -68 L 12 -54 L 16 -46" strokeWidth="4.6" />
      <circle cx="0" cy="-85" r="10.5" fill="#fdfcf8" strokeWidth="3" />
    </g>
  );
}

/* ---------- the grass, all the way down ---------- */

const GRASS = (() => {
  const rand = seeded(9);
  const outside: string[] = [];
  const inside: string[] = [];
  const clovers: [number, number, number][] = [];
  const daisies: [number, number, number][] = [];
  // more tufts nearer to you (where the ground takes up more of the picture)
  for (let i = 0; i < 1100; i++) {
    const y = 482 + rand() ** 0.55 * (LINE - LINE_HALF - 20 - 482);
    const s = groundScale(y);
    outside.push(tuft(X0 + rand() * (X1 - X0), y, (3 + s * 28) * (0.6 + rand() * 0.6)));
  }
  for (let i = 0; i < 160; i++) {
    const y = LINE + LINE_HALF + 16 + rand() * (OUT.height - LINE - LINE_HALF - 10);
    inside.push(tuft(X0 + rand() * (X1 - X0), y, 6 + groundScale(y) * 11));
  }
  for (let i = 0; i < 150; i++) {
    const y = 520 + rand() ** 0.6 * (LINE - 80 - 520);
    clovers.push([X0 + 100 + rand() * (X1 - X0 - 200), y, groundScale(y) * (6 + rand() * 4) * 1.4]);
  }
  for (let i = 0; i < 60; i++) {
    const y = 540 + rand() ** 0.6 * (LINE - 110 - 540);
    daisies.push([X0 + 100 + rand() * (X1 - X0 - 200), y, groundScale(y) * 10]);
  }
  // mowing stripes inside the field, running toward you (they meet at the horizon)
  const stripes: string[] = [];
  const k = groundScale(LINE) / groundScale(OUT.height);
  for (let x = -3400; x < 3400; x += 560) {
    const x2 = x + 280;
    stripes.push(`M${x * k} ${LINE} L ${x2 * k} ${LINE} L ${x2} ${OUT.height} L ${x} ${OUT.height} Z`);
  }
  return { outside: outside.join(' '), inside: inside.join(' '), clovers, daisies, stripes };
})();

const TOUCHLINE = wobblyBand(X0 - 20, X1 + 20, LINE - LINE_HALF, LINE + LINE_HALF, 17, 70, 2.6);

export function OutView() {
  return (
    <svg
      className="outside-view"
      viewBox={`${X0} 0 ${OUT.width} ${OUT.height}`}
      preserveAspectRatio="xMidYMin slice"
      role="img"
      aria-label="Looking down at the grass just outside the field, past the white touchline at your feet."
    >
      <defs>
        <linearGradient id="out-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fd0f2" />
          <stop offset="0.6" stopColor="#d6ecf6" />
          <stop offset="1" stopColor="#f4efd9" />
        </linearGradient>
        <linearGradient id="out-grass" gradientUnits="userSpaceOnUse" x1="0" y1="440" x2="0" y2={LINE}>
          <stop offset="0" stopColor="#a6cc88" />
          <stop offset="0.3" stopColor="#8fc070" />
          <stop offset="1" stopColor="#77ad5d" />
        </linearGradient>
        <linearGradient id="out-pitch" gradientUnits="userSpaceOnUse" x1="0" y1={LINE} x2="0" y2={OUT.height}>
          <stop offset="0" stopColor="#86c47a" />
          <stop offset="1" stopColor="#7cbb70" />
        </linearGradient>
        <pattern id="out-chainlink" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 L 0 16 M 0 0 L 16 0" stroke="#8b9098" strokeWidth="1.4" />
        </pattern>
      </defs>

      {/* sky (the sun is behind you now) */}
      <rect x={X0} y="0" width={OUT.width} height={OUT.horizon + 40} fill="url(#out-sky)" />
      <g fill="#ffffff" stroke="#c9dbe6" strokeWidth="2.5">
        <path d="M-720 150 C -728 126, -690 114, -672 132 C -660 106, -610 108, -604 138 C -578 132, -562 156, -584 168 L -708 170 C -732 170, -736 156, -720 150 Z" />
        <path d="M380 96 C 374 78, 402 70, 416 84 C 426 66, 464 68, 468 90 C 488 86, 500 104, 482 112 L 390 114 C 372 114, 368 102, 380 96 Z" />
        <path d="M1260 200 C 1256 186, 1276 180, 1286 190 C 1294 176, 1320 178, 1324 194 C 1338 192, 1346 204, 1332 210 L 1268 211 C 1254 211, 1252 203, 1260 200 Z" />
        <path d="M-1700 110 C -1706 92, -1678 84, -1664 98 C -1654 80, -1616 82, -1612 104 C -1592 100, -1580 118, -1598 126 L -1690 128 C -1708 128, -1712 116, -1700 110 Z" />
      </g>

      <g strokeLinejoin="round" strokeLinecap="round">
        {/* far away: hills, trees, the parking lot */}
        <path d={FAR_HILLS} fill="#b9d6b0" />
        <path d={FAR_TREES} fill="#6aa36a" stroke={INK} strokeWidth="2.5" />
        <path d={`M${X0} 432 L ${X1} 432 L ${X1} 470 L ${X0} 470 Z`} fill="#c4bfb1" stroke={INK} strokeWidth="2" />
        {CARS.map(([x, color]) => (
          <g key={x} stroke={INK} strokeWidth="2.4">
            <path d={car(x)} fill={color} />
            <path d={`M${x - 24} 426 L ${x + 20} 426 L ${x + 36} 440 L ${x - 40} 440 Z`} fill="#cfe6f2" strokeWidth="1.8" />
            <circle cx={x - 40} cy="466" r="10" fill="#2b2e33" />
            <circle cx={x + 40} cy="466" r="10" fill="#2b2e33" />
          </g>
        ))}

        {/* the grass outside the field, coming toward you */}
        <rect x={X0} y="468" width={OUT.width} height={LINE - 468} fill="url(#out-grass)" />
        {/* chain-link fence (about 25 m away) */}
        <rect x={X0} y="428" width={OUT.width} height="50" fill="url(#out-chainlink)" opacity="0.55" />
        <path d={`M${X0} 428 L ${X1} 428`} stroke="#8b9098" strokeWidth="4" />
        <path d={Array.from({ length: 48 }, (_, i) => `M${X0 + 20 + i * 127} 426 L ${X0 + 20 + i * 127} 480`).join(' ')} stroke="#7d828a" strokeWidth="4.5" />
        <path d={`M${X0} 479 L ${X1} 479`} stroke={INK} strokeWidth="1.5" opacity="0.3" />

        {/* a small bleacher (about 12 m away) with two early parents */}
        <g stroke={INK} strokeWidth="3" fill="#c99a63">
          <path d="M260 548 L 860 548 L 860 562 L 260 562 Z" />
          <path d="M290 520 L 830 520 L 830 532 L 290 532 Z" />
          <path d="M320 492 L 800 492 L 800 503 L 320 503 Z" />
          <path d="M276 562 L 276 592 M 844 562 L 844 592 M 306 532 L 306 548 M 814 532 L 814 548 M 336 503 L 336 520 M 784 503 L 784 520" fill="none" stroke="#5b5f66" strokeWidth="6" />
        </g>
      </g>
      <Sitter x={400} y={520} shirt="#e9a03b" />
      <Sitter x={640} y={492} shirt="#8a6aa8" />

      {/* texture: clover, tufts, daisies, all shrinking with distance */}
      <g fill="#5f9e52" opacity="0.75">
        {GRASS.clovers.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x - r * 0.55} cy={y} r={r * 0.6} />
            <circle cx={x + r * 0.55} cy={y} r={r * 0.6} />
            <circle cx={x} cy={y - r * 0.55} r={r * 0.6} />
          </g>
        ))}
      </g>
      <path d={GRASS.outside} fill="none" stroke="#5a944b" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
      {GRASS.daisies.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1 0.7)`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy={-r * 0.75} rx={r * 0.34} ry={r * 0.62} fill="#fdfcf6" transform={`rotate(${a})`} />
          ))}
          <circle r={r * 0.36} fill="#f2c14e" />
        </g>
      ))}

      {/* inside the field, where you stand: mown, with stripes */}
      <rect x={X0} y={LINE} width={OUT.width} height={OUT.height - LINE} fill="url(#out-pitch)" />
      <g fill="#ffffff" opacity="0.09">
        {GRASS.stripes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d={GRASS.inside} fill="none" stroke="#6aa85d" strokeWidth="2" strokeLinecap="round" opacity="0.7" />

      {/* the touchline, right in front of your feet */}
      <path d={`M${X0} ${LINE + LINE_HALF + 3} L ${X1} ${LINE + LINE_HALF + 3}`} stroke="#3f7a38" strokeWidth="5" opacity="0.25" />
      <path d={TOUCHLINE} fill="#f6f8f0" />
      <path
        d={Array.from({ length: 90 }, (_, i) => {
          const x = X0 + 40 + i * 66 + ((i * 37) % 23);
          return i % 2 ? `M${x} ${LINE - LINE_HALF + 6} l -4 -14` : `M${x} ${LINE + LINE_HALF - 4} l 5 12`;
        }).join(' ')}
        stroke="#76b067"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

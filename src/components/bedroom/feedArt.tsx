import type { ReactNode } from 'react';
import type { AvatarKey, PostArtKey } from '../../story/scenes/nightBefore.feed';

/*
 * Illustrations and icons for the phone's social feed.
 * Small inline SVGs: no image files to load, crisp at any size.
 * Every post appears twice in the looping feed, so the illustrations never define ids
 * themselves: shared gradients/filters live in <FeedArtDefs />, rendered once by the feed.
 */

const INK = '#1d1d1b';

/* ---------- profile pictures (viewBox 0 0 40 40) ---------- */

function Person({ bg, skin, hair, shirt }: { bg: string; skin: string; hair: string; shirt: string }) {
  return (
    <>
      <rect width="40" height="40" fill={bg} />
      <path d="M8 40 C 9 30, 31 30, 32 40 Z" fill={shirt} />
      <circle cx="20" cy="18" r="7.5" fill={skin} />
      <path d="M12.5 17 C 12 9, 28 9, 27.5 17 C 25 13, 16 13, 12.5 17 Z" fill={hair} />
    </>
  );
}

const AVATARS: Record<AvatarKey, ReactNode> = {
  you: <Person bg="#a9d6f5" skin="#e8b98f" hair="#3a2a22" shirt="#ffe08a" />,
  jules: <Person bg="#f4a38c" skin="#c98e64" hair="#2b1d18" shirt="#6b4a8a" />,
  milo: <Person bg="#ffd45c" skin="#f1c7a0" hair="#8a5a2b" shirt="#d9553e" />,
  ocean: (
    <>
      <rect width="40" height="40" fill="#5fb3c9" />
      <circle cx="28" cy="13" r="5" fill="#ffe08a" />
      <path d="M0 26 C 7 21, 13 31, 20 26 S 33 21, 40 26 V40 H0 Z" fill="#2f7f9e" />
    </>
  ),
  kickoff: (
    <>
      <rect width="40" height="40" fill="#5f9e5a" />
      <circle cx="20" cy="20" r="11" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <path d="M20 15 L 24.5 18.5 L 23 23.5 L 17 23.5 L 15.5 18.5 Z" fill={INK} />
    </>
  ),
  whiskers: (
    <>
      <rect width="40" height="40" fill="#b9a5e0" />
      <path d="M10 30 C 10 18, 30 18, 30 30 Z M 11 22 L 12 12 L 18 18 Z M 29 22 L 28 12 L 22 18 Z" fill="#3a3346" />
      <circle cx="16.5" cy="24" r="1.6" fill="#ffd45c" />
      <circle cx="23.5" cy="24" r="1.6" fill="#ffd45c" />
    </>
  ),
  latte: (
    <>
      <rect width="40" height="40" fill="#c99a72" />
      <circle cx="20" cy="21" r="11" fill="#f6f1ea" />
      <circle cx="20" cy="21" r="8" fill="#9a6a47" />
      <path d="M20 25 C 14 20, 16 16, 20 19 C 24 16, 26 20, 20 25 Z" fill="#f3e6d3" />
    </>
  ),
};

export function Avatar({ which }: { which: AvatarKey }) {
  return (
    <svg className="feed-avatar__img" viewBox="0 0 40 40" aria-hidden="true">
      {AVATARS[which]}
    </svg>
  );
}

/* ---------- post illustrations (viewBox 0 0 100 100, square) ---------- */

// Pizza: [x, y, radius] of each pepperoni, spaced so none overlap or touch the crust.
/* Pepperoni, placed by hand: uneven gaps, mixed sizes, a few overlapping. Every
   slice sits fully inside the cheese (the clip below is only a safety net).
   [x, y, radius, colour] — later slices sit on top of earlier ones. */
const PEPPERONI: [number, number, number, string][] = [
  [41, 50.2, 3.9, '#c8553d'],
  [47.2, 47.6, 3.3, '#c24e37'],
  [60.3, 51.2, 4.3, '#c8553d'],
  [65.6, 47.3, 2.8, '#cd5a40'],
  [50.8, 57, 2.6, '#c24e37'],
  [45.6, 59.3, 3.4, '#cd5a40'],
  [55, 64.4, 3.1, '#c8553d'],
  [51.7, 71.2, 2.4, '#c24e37'],
];

const ART: Record<PostArtKey, ReactNode> = {
  sunset: (
    <>
      {/* one smooth sky gradient instead of colour bands, plus a soft glow around the sun */}
      <rect width="100" height="100" fill="url(#feedart-sky)" />
      <circle cx="50" cy="62" r="40" fill="url(#feedart-sun-glow)" />
      <circle cx="50" cy="62" r="17" fill="#ffe08a" stroke={INK} strokeWidth="1.2" />
      <path d="M0 68 C 18 56, 32 66, 50 64 C 68 62, 82 54, 100 62 V100 H0 Z" fill="#8a5a9e" stroke={INK} strokeWidth="1.2" />
      <path d="M0 82 C 22 72, 44 84, 64 78 C 80 74, 90 76, 100 79 V100 H0 Z" fill="#5d3f78" stroke={INK} strokeWidth="1.2" />
      <path d="M16 30 q4 -3 8 0 q4 -3 8 0 M 66 24 q3 -2 6 0 q3 -2 6 0" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  pizza: (
    <>
      <rect width="100" height="100" fill="#f2b155" />
      <path d="M0 70 L 100 62 L 100 100 L 0 100 Z" fill="#c98543" />
      <circle cx="50" cy="56" r="34" fill="#f7efe3" stroke={INK} strokeWidth="1.2" />
      <path d="M26 40 C 40 32, 62 32, 76 40 L 52 82 Z" fill="#f6c453" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M26 40 C 40 32, 62 32, 76 40 L 74 45 C 60 38, 42 38, 28 45 Z" fill="#d98b3a" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      {/* toppings are clipped to the cheese, so nothing can sit on the crust or past the edge */}
      <g clipPath="url(#feedart-pizza-cheese)">
        {PEPPERONI.map(([cx, cy, r, fill], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill={fill} stroke={INK} strokeWidth="1" />
        ))}
      </g>
    </>
  ),
  cat: (
    <>
      <rect width="100" height="100" fill="#34436b" />
      <path d="M14 10 L 86 8 L 88 70 L 12 72 Z" fill="#4a5f8f" stroke={INK} strokeWidth="1.4" />
      <path d="M50 9 L 50 71 M 13 40 L 87 39" stroke={INK} strokeWidth="1.4" />
      <circle cx="70" cy="24" r="7" fill="#f3e9b5" />
      <path d="M0 72 L 100 70 L 100 100 L 0 100 Z" fill="#6b5a4e" stroke={INK} strokeWidth="1.2" />
      <path d="M30 74 C 28 58, 34 48, 44 46 C 54 44, 62 52, 62 64 C 62 70, 60 74, 58 74 Z" fill="#1f2130" />
      <circle cx="47" cy="40" r="11" fill="#1f2130" />
      <path d="M38 34 L 38 23 L 45 30 Z M 56 34 L 56 23 L 49 30 Z" fill="#1f2130" />
      <path d="M60 72 C 72 72, 76 62, 70 56" fill="none" stroke="#1f2130" strokeWidth="4" strokeLinecap="round" />
      <circle cx="43" cy="40" r="1.8" fill="#ffd45c" />
      <circle cx="51" cy="40" r="1.8" fill="#ffd45c" />
    </>
  ),
  soccer: (
    <>
      <rect width="100" height="100" fill="#5f9e5a" />
      <path d="M0 0 L 30 0 L 0 30 Z M 0 50 L 50 0 L 70 0 L 0 70 Z M 0 90 L 90 0 L 100 0 L 100 10 L 10 100 L 0 100 Z M 50 100 L 100 50 L 100 70 L 70 100 Z" fill="#6aab63" />
      <path d="M-5 80 C 30 68, 70 68, 105 80" fill="none" stroke="#f4f4ee" strokeWidth="2" opacity="0.8" />
      {/* simple flat shadow under the ball */}
      <ellipse cx="53" cy="72" rx="17" ry="3.6" fill="#2f5a2c" opacity="0.5" />
      <SoccerBall />
    </>
  ),
  latte: (
    <>
      <rect width="100" height="100" fill="#8a6a52" />
      <path d="M0 30 L 100 26 M 0 64 L 100 60" stroke="#7a5c46" strokeWidth="3" />
      <circle cx="50" cy="52" r="36" fill="#efe6da" stroke={INK} strokeWidth="1.2" />
      <path d="M84 46 C 96 44, 96 60, 84 58" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M84 46 C 96 44, 96 60, 84 58" fill="none" stroke="#f6f1ea" strokeWidth="3" />
      <circle cx="50" cy="52" r="27" fill="#f6f1ea" stroke={INK} strokeWidth="1.2" />
      <LatteSurface />
    </>
  ),
  waves: (
    <>
      <rect width="100" height="100" fill="#9fd3e6" />
      <circle cx="76" cy="22" r="9" fill="#ffe08a" stroke={INK} strokeWidth="1.2" />
      <path d="M0 44 L 100 42 L 100 100 L 0 100 Z" fill="#3a8fb0" stroke={INK} strokeWidth="1.2" />
      <path d="M0 56 C 12 50, 22 60, 34 54 S 56 50, 68 56 S 90 60, 100 54 V100 H0 Z" fill="#4aa3c0" />
      <path d="M0 74 C 14 68, 26 78, 40 72 S 64 66, 78 72 S 94 76, 100 72 V100 H0 Z" fill="#e8d3a5" stroke={INK} strokeWidth="1.2" />
      <path d="M0 74 C 14 68, 26 78, 40 72 S 64 66, 78 72 S 94 76, 100 72" fill="none" stroke="#fff" strokeWidth="2.5" opacity="0.85" />
      <path d="M14 30 q4 -3 8 0 q4 -3 8 0" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
};

export function PostArt({ which }: { which: PostArtKey }) {
  return (
    <svg className="feed-post__art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ART[which]}
    </svg>
  );
}

/* ---------- shared definitions (rendered ONCE by the feed; posts point at these ids) ---------- */

/** Gradients, filters and clip shapes used by the post illustrations. */
export function FeedArtDefs() {
  return (
    <svg className="feed__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="feedart-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8679b" />
          <stop offset="0.3" stopColor="#d9768f" />
          <stop offset="0.55" stopColor="#ef9180" />
          <stop offset="0.8" stopColor="#f6ad72" />
          <stop offset="1" stopColor="#f8c37a" />
        </linearGradient>
        <radialGradient id="feedart-sun-glow">
          <stop offset="0.35" stopColor="#ffe6a3" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>

        <clipPath id="feedart-pizza-cheese" clipPathUnits="userSpaceOnUse">
          <path d="M30 46 C 42 41, 60 41, 72 46 L 52 79 Z" />
        </clipPath>

        {/* only a hint of shading, to keep the ball flat and illustrated */}
        <radialGradient id="feedart-ball-base" cx="0.38" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f7f7f3" />
          <stop offset="1" stopColor="#e4e6df" />
        </radialGradient>
        <radialGradient id="feedart-ball-shade" cx="0.36" cy="0.3" r="0.82">
          <stop offset="0.6" stopColor="#0c140c" stopOpacity="0" />
          <stop offset="1" stopColor="#0c140c" stopOpacity="0.12" />
        </radialGradient>
        <clipPath id="feedart-ball-clip" clipPathUnits="userSpaceOnUse">
          <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} />
        </clipPath>

        <radialGradient id="feedart-coffee" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#b47f53" />
          <stop offset="0.62" stopColor="#a06a42" />
          <stop offset="0.86" stopColor="#8a5733" />
          <stop offset="1" stopColor="#6e4325" />
        </radialGradient>
        <radialGradient id="feedart-milk" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#fdf7ee" />
          <stop offset="0.6" stopColor="#f5e8d5" />
          <stop offset="1" stopColor="#e2c6a1" />
        </radialGradient>
        {/* roughens and softens the milk edges so the foam looks poured, not pasted on,
            then adds a faint mottled microfoam texture inside */}
        <filter id="feedart-foam" x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feGaussianBlur in="rough" stdDeviation="0.6" result="soft" />
          <feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="1" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.66  0 0 0 0 0.5  0 0 0 0 0.34  0 0 0 0.6 -0.2" result="speckle" />
          <feComposite in="speckle" in2="soft" operator="in" result="speckleInside" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="speckleInside" />
          </feMerge>
        </filter>
        {/* very soft blur for the milk halo that blends the heart into the coffee */}
        <filter id="feedart-halo" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.7" />
        </filter>
        {/* subtle light/dark mottling for the crema */}
        <filter id="feedart-crema" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.85  0 0 0 0 0.62  0 0 0 0 0.42  0 0 0 0.55 -0.24" result="flecks" />
          <feComposite in="flecks" in2="SourceAlpha" operator="in" result="flecksInside" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="flecksInside" />
          </feMerge>
        </filter>
        <filter id="feedart-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.8" />
        </filter>
      </defs>
    </svg>
  );
}

/* ---------- soccer ball: a pentagon facing us, five hexagons, five pentagons round the edge ---------- */

const BALL = { cx: 50, cy: 51, r: 20 };

type Pt = [number, number];
const at = (cx: number, cy: number, r: number, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const fmt = ([x, y]: Pt) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const poly = (pts: Pt[]) => `M${pts.map(fmt).join(' L ')} Z`;

const PANEL_R = 6.3; // pentagon size
const RING = 16.8; // distance from the centre to the outer pentagons
const SQUASH = 0.55; // outer pentagons are foreshortened as the ball curves away

const centerPentagon: Pt[] = [0, 1, 2, 3, 4].map((k) => at(BALL.cx, BALL.cy, PANEL_R, -90 + 72 * k));
const outerPentagons: Pt[][] = [0, 1, 2, 3, 4].map((k) => {
  const a = -90 + 72 * k;
  const [ox, oy] = at(BALL.cx, BALL.cy, RING, a);
  const u: Pt = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; // towards the edge
  const t: Pt = [-u[1], u[0]]; // around the ball
  return [0, 1, 2, 3, 4].map((j) => {
    const b = ((a + 180 + 72 * j) * Math.PI) / 180; // vertex 0 points back at the centre
    const lx = PANEL_R * Math.cos(b);
    const ly = PANEL_R * Math.sin(b);
    const radial = (lx * u[0] + ly * u[1]) * SQUASH;
    const tangential = lx * t[0] + ly * t[1];
    return [ox + u[0] * radial + t[0] * tangential, oy + u[1] * radial + t[1] * tangential] as Pt;
  });
});
const ballSeams = [0, 1, 2, 3, 4]
  .map((k) => {
    const o = outerPentagons[k];
    const next = outerPentagons[(k + 1) % 5];
    const out2 = at(o[2][0], o[2][1], 8, -90 + 72 * k - 24);
    const out3 = at(o[3][0], o[3][1], 8, -90 + 72 * k + 24);
    return [
      `M${fmt(centerPentagon[k])} L ${fmt(o[0])}`, // centre pentagon → outer pentagon
      `M${fmt(o[4])} L ${fmt(next[1])}`, // between neighbouring outer pentagons
      `M${fmt(o[2])} L ${fmt(out2)}`, // on towards the far side
      `M${fmt(o[3])} L ${fmt(out3)}`,
    ].join(' ');
  })
  .join(' ');

/** Ball panel geometry (100-unit box, ball at BALL), shared with the ball on the soccer field. */
export const ballGeometry = { BALL, centerPentagon, outerPentagons, ballSeams, poly };

function SoccerBall() {
  return (
    <g>
      <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} fill="url(#feedart-ball-base)" />
      <g clipPath="url(#feedart-ball-clip)">
        <path d={ballSeams} fill="none" stroke="#6d716a" strokeWidth="0.9" strokeLinecap="round" />
        <path d={poly(centerPentagon)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        {outerPentagons.map((pts, k) => (
          <path key={k} d={poly(pts)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        ))}
        {/* a very light shade towards the lower right */}
        <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} fill="url(#feedart-ball-shade)" />
      </g>
      <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} fill="none" stroke={INK} strokeWidth="1.5" />
    </g>
  );
}

/* ---------- latte: coffee with crema, a poured milk heart and tiny bubbles ---------- */

// Tiny bubbles, scattered irregularly (a fixed pseudo-random pattern, the same every time).
function scatter(count: number, seed: number, rMin: number, rMax: number, sizeMin: number, sizeMax: number) {
  let n = seed;
  const rand = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: count }, () => {
    const angle = rand() * Math.PI * 2;
    const dist = rMin + (rMax - rMin) * Math.sqrt(rand());
    return [50 + dist * Math.cos(angle), 52 + dist * Math.sin(angle), sizeMin + (sizeMax - sizeMin) * rand() ** 2] as const;
  });
}
const CREMA_BUBBLES = scatter(34, 7, 15.5, 21, 0.18, 0.62); // mostly near the rim
const FOAM_BUBBLES = scatter(9, 3, 2, 9, 0.15, 0.32); // a few in the milk

const HEART =
  'M50 69 C 37 61, 33.5 52, 37.5 46.5 C 41 41.8, 47 43, 50 48 C 53 43, 59 41.8, 62.5 46.5 C 66.5 52, 63 61, 50 69 Z';

function LatteSurface() {
  return (
    <g>
      <circle cx="50" cy="52" r="22" fill="url(#feedart-coffee)" filter="url(#feedart-crema)" />
      {/* faint milk ring where the foam meets the cup */}
      <circle cx="50" cy="52" r="21" fill="none" stroke="#d6b28a" strokeWidth="1.4" opacity="0.5" filter="url(#feedart-foam)" />
      {/* the heart is drawn around y≈55.7; shift it up so it sits in the centre of the cup (y = 52) */}
      <g transform="translate(0 -3.7)">
      {/* milk spreading into the coffee around the heart, so its edge feathers out */}
      <path d={HEART} fill="#d9b78f" opacity="0.7" transform="translate(50 56) scale(1.12) translate(-50 -56)" filter="url(#feedart-halo)" />
      {/* the poured heart: soft fuzzy edges, whiter in the middle, faint microfoam texture */}
      <path d={HEART} fill="url(#feedart-milk)" filter="url(#feedart-foam)" />
      {/* an inner layer of the pour */}
      <path
        d="M50 64.5 C 41.5 59, 39.5 53, 42 49.5 C 44.5 46.5, 48 47.8, 50 51.5 C 52 47.8, 55.5 46.5, 58 49.5 C 60.5 53, 58.5 59, 50 64.5"
        fill="none"
        stroke="#e3c9a6"
        strokeWidth="1.1"
        opacity="0.6"
        filter="url(#feedart-soft)"
      />
      {/* the pour line, drawn through the heart and trailing out of its tip */}
      <path d="M49.6 45 C 50.3 52, 49.8 60, 50.4 67 C 50.7 70.5, 51.2 72.5, 51.8 74" fill="none" stroke="#b07c52" strokeWidth="0.75" opacity="0.7" filter="url(#feedart-soft)" />
      <g fill="none" stroke="#d8bf9e" strokeWidth="0.22" opacity="0.7">
        {FOAM_BUBBLES.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y + 3} r={r} />
        ))}
      </g>
      </g>
      <g fill="none" stroke="#e9d3b4" strokeWidth="0.28" opacity="0.6">
        {CREMA_BUBBLES.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
    </g>
  );
}

/* ---------- interface icons (viewBox 0 0 24 24, drawn with currentColor) ---------- */

const ICONS = {
  heart: <path d="M12 20 C 5 15, 3 11.5, 3 8.5 C 3 5.8, 5 4, 7.4 4 C 9.4 4, 11 5.2, 12 7 C 13 5.2, 14.6 4, 16.6 4 C 19 4, 21 5.8, 21 8.5 C 21 11.5, 19 15, 12 20 Z" />,
  comment: <path d="M20.5 11.5 C 20.5 16, 16.6 19.5, 12 19.5 C 10.6 19.5, 9.3 19.2, 8.2 18.7 L 3.5 20 L 4.8 16 C 4 14.7, 3.5 13.2, 3.5 11.5 C 3.5 7, 7.4 3.5, 12 3.5 C 16.6 3.5, 20.5 7, 20.5 11.5 Z" />,
  share: <path d="M21 3.5 L 10.5 13.5 M 21 3.5 L 14.5 20.5 L 10.5 13.5 L 3 9.8 Z" />,
  bookmark: <path d="M6 3.5 H 18 V 20.5 L 12 15.8 L 6 20.5 Z" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  home: <path d="M3.5 11 L 12 3.8 L 20.5 11 V 20 H 14.5 V 14.5 H 9.5 V 20 H 3.5 Z" fill="currentColor" />,
  search: <path d="M10.5 17.5 C 14.4 17.5, 17.5 14.4, 17.5 10.5 C 17.5 6.6, 14.4 3.5, 10.5 3.5 C 6.6 3.5, 3.5 6.6, 3.5 10.5 C 3.5 14.4, 6.6 17.5, 10.5 17.5 Z M 15.5 15.5 L 20.5 20.5" />,
  create: <path d="M7 3.5 H 17 C 19 3.5, 20.5 5, 20.5 7 V 17 C 20.5 19, 19 20.5, 17 20.5 H 7 C 5 20.5, 3.5 19, 3.5 17 V 7 C 3.5 5, 5 3.5, 7 3.5 Z M 12 8 V 16 M 8 12 H 16" />,
  reels: <path d="M7 3.5 H 17 C 19 3.5, 20.5 5, 20.5 7 V 17 C 20.5 19, 19 20.5, 17 20.5 H 7 C 5 20.5, 3.5 19, 3.5 17 V 7 C 3.5 5, 5 3.5, 7 3.5 Z M 3.5 8.5 H 20.5 M 9 3.8 L 11.5 8.5 M 14.5 3.8 L 17 8.5 M 10.5 11.5 L 15 14.3 L 10.5 17 Z" />,
  bell: <path d="M6 16 C 7 14, 7 12, 7 10 C 7 7, 9 5, 12 5 C 15 5, 17 7, 17 10 C 17 12, 17 14, 18 16 Z M10 18.5 C 10.5 19.8, 13.5 19.8, 14 18.5" />,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={['ui-icon', className].filter(Boolean).join(' ')}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

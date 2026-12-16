import './RefereeFlag.css';

interface RefereeFlagProps {
  className?: string;
  /** 'tilted': 45° as on the title screen (default). 'lying': flat on the grass, seen from above at about 45°.
   *  'held': held low at your side, the pole pointing straight down and the cloth hanging along it.
   *  'up': raised straight up (the pole vertical), the cloth flying; just the flag, as in the match.
   *  'raised': the same, with your arm reaching up to the grip (the ending's drawing).
   *  'raised-first-person': the same, held up high in your own hand during the match: your arm a plain
   *  stick from the grip down past the bottom of the view (drawn outside the viewBox, which frames just the flag). */
  pose?: 'tilted' | 'lying' | 'held' | 'up' | 'raised' | 'raised-first-person';
  /** Hide from screen readers when a surrounding control already names it. */
  decorative?: boolean;
}

/**
 * The hand-drawn assistant referee flag (black pole and grip, orange/yellow diamond checks),
 * drawn in SVG: on the title screen, the field, in your hand during the match, and at the end.
 */
const LYING_TRANSFORM = 'translate(150 170) scale(1 0.68) rotate(-74) translate(-150 -170)';
/** The pole as drawn leans 1.47° (tip at 86,30, butt at 93,302); this turns it exactly vertical. */
const UPRIGHT = 'rotate(1.47 150 165)';
/** Pointing straight down: upright, turned half a circle. */
const DOWN = 'rotate(181.47 150 165)';

export default function RefereeFlag({ className, pose = 'tilted', decorative = false }: RefereeFlagProps) {
  const lying = pose === 'lying';
  const held = pose === 'held';
  const raised = pose === 'raised';
  const inHand = pose === 'raised-first-person';
  const up = pose === 'up' || raised || inHand;
  return (
    <svg
      className={['ref-flag', lying && 'ref-flag--lying', held && 'ref-flag--held', up && 'ref-flag--up', raised && 'ref-flag--raised', className].filter(Boolean).join(' ')}
      viewBox={lying ? '-10 90 280 156' : held ? '140 20 100 370' : raised ? '40 14 230 336' : up ? '74 18 182 288' : '-12 14 314 238'}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'A hand-drawn assistant referee flag'}
      aria-hidden={decorative || undefined}
    >
      <defs>
        {/* Wobbles every line slightly so it looks drawn by hand. */}
        <filter id="ref-flag-wobble" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* Orange/yellow checkerboard turned 45° so the squares read as diamonds. */}
        <pattern
          id="ref-flag-checks"
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
          patternTransform="translate(90 38) rotate(45)"
        >
          <rect width="48" height="48" fill="#ffd45c" />
          <rect width="24" height="24" fill="#ff7900" />
          <rect x="24" y="24" width="24" height="24" fill="#ff7900" />
        </pattern>
      </defs>

      <g filter="url(#ref-flag-wobble)" strokeLinecap="round" strokeLinejoin="round">
        {/* mint grass scribble under the end of the handle (stays level; not when lying on real grass) */}
        {!lying && !held && !up && (
        <path
          d="M52 312 C 78 302, 120 302, 150 309 C 122 316, 86 317, 62 312"
          transform="translate(-57 -73)"
          fill="none"
          stroke="var(--mint)"
          strokeWidth="9"
        />
        )}

        {/* held: the cloth hangs straight down beside the pole, past its tip, in a few soft folds */}
        {held && (
          <g className="ref-flag__cloth">
            <path
              d="M209 182 C 197 186, 183 191, 173 198 C 167 248, 161 312, 157 368 C 167 378, 177 370, 187 378 C 195 384, 203 376, 212 372 L 212 182 Z"
              fill="url(#ref-flag-checks)"
              stroke="var(--ink)"
              strokeWidth="4"
            />
            <path d="M185 194 C 182 250, 179 312, 177 374 M 199 188 C 198 250, 198 312, 200 378" fill="none" stroke="var(--ink)" strokeWidth="1.8" opacity="0.45" />
          </g>
        )}

        {/* the whole flag: tilted 45° clockwise so the pole points up and to the right, lying flat, straight up or straight down */}
        <g transform={lying ? LYING_TRANSFORM : held ? DOWN : up ? UPRIGHT : 'rotate(45 150 165)'}>
        {/* pole */}
        <path d="M86 30 C 87 120, 89 210, 93 302" fill="none" stroke="var(--ink)" strokeWidth="8" />
        {/* grip */}
        <path
          d="M84 218 C 90 215, 97 215, 102 218 L 104 298 C 97 302, 89 302, 82 298 Z"
          fill="var(--ink)"
          stroke="var(--ink)"
          strokeWidth="3.5"
        />

        {/* cloth (this group gently waves); held: drawn hanging, above */}
        {!held && (
        <g className="ref-flag__cloth">
          <path
            d="M90 40 C 120 30, 148 52, 180 42 C 198 36, 212 38, 226 44 C 221 74, 228 106, 222 142 C 194 152, 166 136, 136 148 C 118 155, 102 152, 92 148 Z"
            fill="url(#ref-flag-checks)"
            stroke="var(--ink)"
            strokeWidth="4"
          />
          {/* second, lighter pass of the outline for a sketchy marker feel */}
          <path
            d="M92 37 C 122 29, 150 49, 181 39 C 199 34, 213 37, 228 42 C 224 76, 230 108, 224 140"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.6"
            opacity="0.55"
          />
        </g>
        )}

        {/* motion lines (not when it's lying still) */}
        {!lying && !held && (
        <g className="ref-flag__motion" fill="none" stroke="var(--ink)" strokeWidth="2.5">
          <path d="M238 66 C 246 72, 246 82, 240 90" />
          <path d="M240 104 C 247 110, 247 118, 242 124" />
        </g>
        )}
        </g>
        {/* raised: your arm, a plain stick reaching up from below and ending on the grip */}
        {raised && (
          <g className="ref-flag__hand">
            <path d="M91 256 C 122 290, 158 316, 204 352" fill="none" stroke="var(--ink)" strokeWidth="13" />
          </g>
        )}
        {/* held at your side: your arm, a plain stick coming down from above and ending on the grip */}
        {held && (
          <g className="ref-flag__hand">
            <path d="M209 68 C 246 30, 330 -56, 540 -250" fill="none" stroke="var(--ink)" strokeWidth="13" />
          </g>
        )}
      </g>
      {/* raised high in your own hand: your arm, a plain stick from the grip down out of the view
          (a smooth stroke like the players' limbs: the wobble filter gets lumpy on a stroke this long) */}
      {inHand && (
        <path className="ref-flag__hand" d="M91 262 C 96 430, 116 700, 160 1100" fill="none" stroke="var(--ink)" strokeWidth="13" strokeLinecap="round" />
      )}
    </svg>
  );
}

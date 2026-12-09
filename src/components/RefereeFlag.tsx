import './RefereeFlag.css';

interface RefereeFlagProps {
  className?: string;
  /** Standing straight up (used on the soccer field). Default: tilted 45° as on the title screen. */
  upright?: boolean;
  /** Hide from screen readers when a surrounding control already names it. */
  decorative?: boolean;
}

/**
 * Placeholder hand-drawn assistant referee flag, drawn in SVG.
 *
 * To swap in your own artwork later: put the image in src/assets/
 * (e.g. src/assets/my-flag.png), then replace this component's body with
 *
 *   import flagUrl from '../assets/my-flag.png';
 *   return <img src={flagUrl} alt="Assistant referee flag" className={className} />;
 *
 * Importing the file (rather than writing a "/my-flag.png" path) keeps it
 * working when the site is hosted in a GitHub Pages subdirectory.
 */
export default function RefereeFlag({ className, upright = false, decorative = false }: RefereeFlagProps) {
  return (
    <svg
      className={['ref-flag', className].filter(Boolean).join(' ')}
      viewBox={upright ? '48 14 210 306' : '-12 14 314 238'}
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
        {/* mint grass scribble under the end of the handle (stays level) */}
        <path
          d="M52 312 C 78 302, 120 302, 150 309 C 122 316, 86 317, 62 312"
          transform={upright ? undefined : 'translate(-57 -73)'}
          fill="none"
          stroke="var(--mint)"
          strokeWidth="9"
        />

        {/* the whole flag, tilted 45° clockwise so the pole points up and to the right (unless upright) */}
        <g transform={upright ? undefined : 'rotate(45 150 165)'}>
        {/* pole */}
        <path d="M86 30 C 87 120, 89 210, 93 302" fill="none" stroke="var(--ink)" strokeWidth="8" />
        {/* grip */}
        <path
          d="M84 218 C 90 215, 97 215, 102 218 L 104 298 C 97 302, 89 302, 82 298 Z"
          fill="var(--ink)"
          stroke="var(--ink)"
          strokeWidth="3.5"
        />

        {/* cloth (this group gently waves) */}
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

        {/* motion lines */}
        <g className="ref-flag__motion" fill="none" stroke="var(--ink)" strokeWidth="2.5">
          <path d="M238 66 C 246 72, 246 82, 240 90" />
          <path d="M240 104 C 247 110, 247 118, 242 124" />
        </g>
        </g>
      </g>
    </svg>
  );
}

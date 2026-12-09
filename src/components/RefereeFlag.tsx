import './RefereeFlag.css';

interface RefereeFlagProps {
  className?: string;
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
export default function RefereeFlag({ className }: RefereeFlagProps) {
  return (
    <svg
      className={['ref-flag', className].filter(Boolean).join(' ')}
      viewBox="48 14 210 306"
      role="img"
      aria-label="A hand-drawn assistant referee flag"
    >
      <defs>
        {/* Wobbles every line slightly so it looks drawn by hand. */}
        <filter id="ref-flag-wobble" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern
          id="ref-flag-checks"
          width="68"
          height="68"
          patternUnits="userSpaceOnUse"
          patternTransform="translate(90 38) rotate(-3)"
        >
          <rect width="68" height="68" fill="var(--yellow)" />
          <rect width="34" height="34" fill="var(--sky)" />
          <rect x="34" y="34" width="34" height="34" fill="var(--sky)" />
        </pattern>
      </defs>

      <g filter="url(#ref-flag-wobble)" strokeLinecap="round" strokeLinejoin="round">
        {/* mint grass scribble under the flag */}
        <path
          d="M52 312 C 78 302, 120 302, 150 309 C 122 316, 86 317, 62 312"
          fill="none"
          stroke="var(--mint)"
          strokeWidth="9"
        />

        {/* pole */}
        <path d="M86 30 C 87 120, 89 210, 93 302" fill="none" stroke="var(--ink)" strokeWidth="8" />
        {/* grip */}
        <path
          d="M84 218 C 90 215, 97 215, 102 218 L 104 298 C 97 302, 89 302, 82 298 Z"
          fill="var(--mint)"
          stroke="var(--ink)"
          strokeWidth="3.5"
        />
        <path d="M86 238 L 101 236 M 86 258 L 102 256 M 85 278 L 102 276" stroke="var(--ink)" strokeWidth="2" />
        {/* cap */}
        <circle cx="86" cy="28" r="7" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" />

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
    </svg>
  );
}

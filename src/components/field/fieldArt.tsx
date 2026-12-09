import { ballGeometry } from '../bedroom/feedArt';

/*
 * Objects lying on the grass just outside the touchline, seen from above at about 45°.
 * Flat things are drawn from straight above, turned a little, then squashed
 * vertically (FORESHORTEN) so they lie on the same tilted ground as everything else.
 * Their contact shadows come from FieldScreen.css (a soft drop shadow, up and left,
 * away from the low sun behind you).
 */

const INK = '#1d1d1b';
export const FORESHORTEN = 0.68;

/** The match clipboard, face up on the grass. */
export function GroundClipboard() {
  return (
    <svg className="field-object__art" viewBox="-160 -125 320 250" aria-hidden="true">
      <g transform={`scale(1 ${FORESHORTEN}) rotate(-14)`} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        {/* board */}
        <path
          d="M-100 -150 L 100 -152 C 108 -152, 112 -148, 112 -140 L 114 142 C 114 150, 110 154, 102 154 L -100 156 C -108 156, -112 152, -112 144 L -114 -138 C -114 -146, -108 -150, -100 -150 Z"
          fill="#b98352"
          strokeWidth="5"
        />
        {/* paper */}
        <path d="M-92 -122 L 94 -124 L 96 140 L -90 142 Z" fill="#fbf8f1" strokeWidth="3.5" />
        {/* the match sheet, too small to read from here */}
        <circle cx="-56" cy="-82" r="9" fill="#d9534f" strokeWidth="3" />
        <circle cx="58" cy="-83" r="9" fill="#4a7fd4" strokeWidth="3" />
        <path d="M-30 -84 L 30 -84" strokeWidth="6" />
        <g strokeWidth="4" opacity="0.7">
          <path d="M-66 -48 L 62 -49 M -66 -30 L 20 -31" />
          <path d="M-66 4 L 68 3 M -66 22 L 70 21 M -66 40 L 64 39 M -66 58 L 70 57 M -66 76 L 40 75" />
        </g>
        {/* metal clip */}
        <path d="M-42 -170 L 44 -172 L 46 -126 L -40 -124 Z" fill="#b8bcc4" strokeWidth="4.5" />
        <path d="M-26 -150 L 28 -151" strokeWidth="3" opacity="0.6" />
        <circle cx="2" cy="-160" r="6" fill="#fbf8f1" strokeWidth="3" />
      </g>
    </svg>
  );
}

/** The match ball resting on the grass, with its contact shadow. */
export function GroundBall() {
  const { BALL, centerPentagon, outerPentagons, ballSeams, poly } = ballGeometry;
  const { cx, cy, r } = BALL;
  return (
    <svg className="field-object__art" viewBox={`${cx - r * 2} ${cy - r * 1.15} ${r * 3.15} ${r * 2.3}`} aria-hidden="true">
      <defs>
        <clipPath id="ground-ball-clip" clipPathUnits="userSpaceOnUse">
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      {/* shadow falling away from you (up and left), and the dark spot where it touches */}
      <ellipse cx={cx - r * 0.55} cy={cy + r * 0.05} rx={r * 0.95} ry={r * 0.55} fill="#2f5a2c" opacity="0.3" transform={`rotate(14 ${cx} ${cy})`} />
      <ellipse cx={cx - r * 0.1} cy={cy + r * 0.86} rx={r * 0.62} ry={r * 0.18} fill="#1f3d1d" opacity="0.4" />
      <circle cx={cx} cy={cy} r={r} fill="#fbfbf6" />
      <g clipPath="url(#ground-ball-clip)">
        <path d={ballSeams} fill="none" stroke="#6d716a" strokeWidth="0.9" strokeLinecap="round" />
        <path d={poly(centerPentagon)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        {outerPentagons.map((pts, k) => (
          <path key={k} d={poly(pts)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        ))}
        {/* a hint of shade on the side away from the sun */}
        <path d={`M${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${r * 1.3} ${r * 1.3} 0 0 1 ${cx - r} ${cy} Z`} fill="#0c140c" opacity="0.1" />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth="1.5" />
    </svg>
  );
}

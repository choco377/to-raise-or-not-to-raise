import { ballGeometry } from '../bedroom/feedArt';

/* Foreground objects on the soccer field. Each is a small inline SVG. */

const INK = '#1d1d1b';

/** The near team bench, seen from the side of the pitch. Decorative. */
export function Bench() {
  return (
    <svg className="field-bench__art" viewBox="0 0 400 170" aria-hidden="true">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {/* shadow on the grass */}
        <ellipse cx="205" cy="158" rx="190" ry="10" fill="#2f5a2c" opacity="0.3" stroke="none" />
        {/* legs */}
        <path d="M44 100 L 40 156 M 356 100 L 360 156 M 70 100 L 74 150 M 330 100 L 326 150" fill="none" stroke="#5b5f66" strokeWidth="7" />
        {/* backrest */}
        <path d="M30 26 L 370 22 L 372 46 L 28 50 Z" fill="#c99a63" />
        <path d="M30 56 L 370 52 L 371 72 L 29 76 Z" fill="#b98a55" />
        <path d="M60 48 L 60 56 M 340 44 L 340 52 M 60 74 L 60 92 M 340 70 L 340 92" fill="none" stroke="#5b5f66" strokeWidth="6" />
        {/* seat */}
        <path d="M14 92 L 386 88 L 392 108 L 10 112 Z" fill="#d6a86f" />
        <path d="M60 98 L 140 97 M 220 96 L 300 95" fill="none" strokeWidth="1.5" opacity="0.35" />
        {/* a water bottle and a folded towel on the seat */}
        <path d="M300 92 L 300 52 C 300 46, 316 46, 316 52 L 316 92 Z" fill="#a9d6f5" />
        <path d="M303 52 L 313 52 L 313 44 L 303 44 Z" fill="#4a7fd4" />
        <path d="M330 90 L 330 76 C 340 72, 360 72, 372 76 L 372 89 Z" fill="#bfe9d3" />
      </g>
    </svg>
  );
}

/** The coach's clipboard, propped against the bench: a team sheet, red vs blue. */
export function Clipboard() {
  return (
    <svg className="field-object__art" viewBox="0 0 110 140" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-6 55 70)">
        <path d="M14 14 L 96 12 C 101 12, 104 15, 104 20 L 106 128 C 106 133, 103 136, 98 136 L 16 138 C 11 138, 8 135, 8 130 L 6 22 C 6 17, 9 14, 14 14 Z" fill="#b98352" />
        <path d="M18 26 L 94 24 L 96 128 L 20 130 Z" fill="#fbf8f1" strokeWidth="2.5" />
        {/* the clip */}
        <path d="M38 6 L 72 5 L 74 22 L 36 23 Z" fill="#b8bcc4" />
        <circle cx="55" cy="13" r="3.5" fill="#fbf8f1" strokeWidth="2" />
        {/* team sheet: red column, blue column */}
        <circle cx="34" cy="40" r="5" fill="#d9534f" strokeWidth="2" />
        <circle cx="72" cy="39" r="5" fill="#4a7fd4" strokeWidth="2" />
        <path d="M51 34 L 55 46 M 55 34 L 51 46" strokeWidth="2" />
        <g strokeWidth="2.2" opacity="0.75">
          <path d="M26 56 L 46 56 M 26 66 L 44 66 M 26 76 L 47 76 M 26 86 L 42 86 M 26 96 L 45 96 M 26 106 L 43 106" />
          <path d="M64 55 L 86 55 M 64 65 L 83 65 M 64 75 L 86 75 M 64 85 L 82 85 M 64 95 L 85 95 M 64 105 L 81 105" />
        </g>
      </g>
    </svg>
  );
}

/** A match ball on the grass, in the same flat style as the ball in the phone's feed. */
export function FieldBall() {
  const { BALL, centerPentagon, outerPentagons, ballSeams, poly } = ballGeometry;
  return (
    <svg className="field-object__art" viewBox="27 28 46 50" aria-hidden="true">
      <defs>
        <clipPath id="field-ball-clip" clipPathUnits="userSpaceOnUse">
          <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} />
        </clipPath>
      </defs>
      <ellipse cx={BALL.cx + 3} cy={BALL.cy + BALL.r + 1} rx={BALL.r * 0.85} ry="2.6" fill="#2f5a2c" opacity="0.45" />
      <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} fill="#fbfbf6" />
      <g clipPath="url(#field-ball-clip)">
        <path d={ballSeams} fill="none" stroke="#6d716a" strokeWidth="0.9" strokeLinecap="round" />
        <path d={poly(centerPentagon)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        {outerPentagons.map((pts, k) => (
          <path key={k} d={poly(pts)} fill="#1f2120" stroke="#1f2120" strokeWidth="0.8" strokeLinejoin="round" />
        ))}
        {/* a hint of shade, lower right */}
        <path d={`M${BALL.cx + BALL.r} ${BALL.cy} A ${BALL.r} ${BALL.r} 0 0 1 ${BALL.cx} ${BALL.cy + BALL.r} A ${BALL.r * 1.3} ${BALL.r * 1.3} 0 0 0 ${BALL.cx + BALL.r} ${BALL.cy} Z`} fill="#0c140c" opacity="0.1" />
      </g>
      <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} fill="none" stroke={INK} strokeWidth="1.5" />
    </svg>
  );
}

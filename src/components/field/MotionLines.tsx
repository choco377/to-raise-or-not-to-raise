import type { RefObject } from 'react';

/**
 * A few hand-drawn movement lines near the edges of the screen, shown only while
 * the camera pans: horizontal ones (top and bottom edges) for the sideways pan,
 * vertical ones (left and right edges) for the downward pan. fieldCamera.ts sets
 * their opacity from the speed of each pan.
 */
const H = [
  'M6 5 Q 14 4.6, 22 5.2', 'M30 9 Q 36 8.7, 41 9.1', 'M64 4 Q 74 3.6, 83 4.3', 'M88 10 Q 93 9.8, 97 10.2',
  'M4 92 Q 12 91.6, 19 92.2', 'M27 96 Q 33 95.7, 39 96.1', 'M58 94 Q 67 93.6, 75 94.2', 'M82 90 Q 89 89.7, 95 90.1',
];
const V = [
  'M4 8 Q 3.6 16, 4.2 24', 'M8.5 40 Q 8.2 46, 8.6 52', 'M3.5 66 Q 3.1 75, 3.7 84', 'M9 86 Q 8.8 91, 9.2 96',
  'M96 6 Q 95.6 13, 96.2 20', 'M91.5 30 Q 91.2 37, 91.6 43', 'M95.5 58 Q 95.1 67, 95.7 76', 'M91 82 Q 90.8 88, 91.2 94',
];

export default function MotionLines({ hRef, vRef }: { hRef: RefObject<SVGGElement>; vRef: RefObject<SVGGElement> }) {
  return (
    <svg className="field-motion-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g ref={hRef} style={{ opacity: 0 }}>
        {H.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g ref={vRef} style={{ opacity: 0 }}>
        {V.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}

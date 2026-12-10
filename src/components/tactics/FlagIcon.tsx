/** A small assistant referee flag: raised (straight up) or kept down (pointing to the ground). */
export function FlagIcon({ up }: { up: boolean }) {
  return (
    <svg className={`flag-icon flag-icon--${up ? 'up' : 'down'}`} viewBox="0 0 40 40" aria-hidden="true">
      <g transform={up ? undefined : 'rotate(150 20 20)'} strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 36 L 14 4" stroke="#1d1d1b" strokeWidth="3" />
        <path d="M14 30 L 14 37" stroke="#1d1d1b" strokeWidth="5" />
        <path d="M15 5 L 33 6 L 32 19 L 15 18 Z" fill="#ff7900" stroke="#1d1d1b" strokeWidth="2" />
        <path d="M15 5 L 24 5.5 L 23.5 12 L 15 11.5 Z M 24 12 L 32.5 12.5 L 32 19 L 23.5 18.5 Z" fill="#ffd45c" />
      </g>
    </svg>
  );
}

import { setMuted, useMuted } from '../audio/sound';
import './SoundToggle.css';

/** A small, quiet sound on/off button for scenes with sound. */
export default function SoundToggle({ className }: { className?: string }) {
  const muted = useMuted();
  return (
    <button
      type="button"
      className={['sound-toggle', className].filter(Boolean).join(' ')}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={muted}
      data-muted={muted || undefined}
      onClick={() => setMuted(!muted)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 9.5 H 8 L 13 5 V 19 L 8 14.5 H 4 Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        {muted ? (
          <path d="M16 9.5 L 21 14.5 M 21 9.5 L 16 14.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M16 9 C 17.6 10.4, 17.6 13.6, 16 15 M 18.5 6.8 C 21.4 9.4, 21.4 14.6, 18.5 17.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

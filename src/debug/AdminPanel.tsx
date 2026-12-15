/**
 * DEVELOPMENT ONLY: the admin / scene selection panel. Shown only when the URL has
 * ?debug=true. To remove before submission: delete src/debug/ and the few lines
 * marked "admin panel" in src/App.tsx (see README).
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ScreenId } from '../screens/types';
import type { GameState } from '../story/gameState';
import { SCENE_GROUPS, sceneName, type SceneEntry } from './scenes';
import { getSpeed, installTimeControl, isPaused, onTimeChange, setPaused, setSpeed } from './timeControl';
import { ADMIN_ENABLED } from './config';
import './AdminPanel.css';

/** Whether the panel is on (see ./config.ts). */
export function debugEnabled() {
  return ADMIN_ENABLED;
}

if (ADMIN_ENABLED) {
  installTimeControl();
  // lets scenes nudge their own top-right controls down a little to make room for the button
  document.documentElement.classList.add('admin-on');
}

const SPEEDS = [0.25, 0.5, 1, 2];

interface Props {
  screen: ScreenId;
  start?: string;
  /** The entry last opened from this panel (if the player hasn't moved on since). */
  entryId?: string;
  game: GameState;
  onJump: (entry: SceneEntry) => void;
  onRestart: () => void;
  onReset: () => void;
}

export default function AdminPanel({ screen, start, entryId, game, onJump, onRestart, onReset }: Props) {
  const [open, setOpen] = useState(false);
  const time = useSyncExternalStore(onTimeChange, () => `${isPaused()}|${getSpeed()}`);
  const [pausedNow, speedNow] = [time.startsWith('true'), getSpeed()];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const m = game.match1;
  const c = game.confrontation;
  const sc = game.match2?.score ?? m?.score;
  const score = sc ? `Red ${sc.red} – ${sc.blue} Blue` : 'Red 0 – 0 Blue (no match yet)';

  return (
    <div className="admin" data-open={open || undefined} data-sfx="none">
      <button type="button" className="admin__toggle" aria-expanded={open} aria-controls="admin-panel" onClick={() => setOpen((o) => !o)}>
        Admin
      </button>
      {open && (
        <div className="admin__panel" id="admin-panel" role="dialog" aria-label="Admin: scene selection">
          <div className="admin__head">
            <strong>Admin</strong>
            <span className="admin__hint">Shift + D</span>
            <button type="button" className="admin__close" aria-label="Close admin panel" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>

          <div className="admin__state">
            <div>
              <b>Now:</b> {sceneName(screen, start, entryId, game)} <code>{screen}{start ? ` · ${start}` : ''}</code>
            </div>
            <div>
              <b>Score:</b> {score}
            </div>
            <div>
              <b>Bedtime:</b> {game.nightBefore ?? '—'} · <b>Field intro seen:</b> {game.fieldIntroSeen ? 'yes' : 'no'}
            </div>
            <div>
              <b>First call:</b> {m ? `${m.decision === 'raise' ? 'flag raised' : 'flag kept down'}${m.timedOut ? ' (time ran out)' : ''} · ${m.correct ? 'correct' : 'incorrect'}` : '—'}
            </div>
            <div>
              <b>Second call:</b> {game.match2 ? `${game.match2.decision === 'raise' ? 'flag raised' : 'flag kept down'}${game.match2.timedOut ? ' (time ran out)' : ` after ${(game.match2.responseMs / 1000).toFixed(1)} s`} · ${game.match2.correct ? 'correct' : 'incorrect'}` : '—'}
            </div>
            <div>
              <b>Confrontation:</b> {c ? `${c.team} team · looked away: ${c.lookedAway ? 'yes' : 'no'} · response: ${c.response ?? '—'}` : '—'}
            </div>
            <div>
              <b>Second confrontation:</b> {game.confrontation2 ? `outcome ${game.confrontation2.outcome} · response: ${game.confrontation2.response ?? '—'}` : '—'}
            </div>
            <div>
              <b>Ending:</b> {game.epilogue ? `remembered: ${game.epilogue.remembered ?? '—'} · judged by a moment: ${game.epilogue.judged ?? '—'}` : '—'}
            </div>
          </div>

          <div className="admin__controls">
            <button type="button" onClick={onRestart}>
              ↺ Restart scene
            </button>
            <button type="button" onClick={() => setPaused(!pausedNow)} aria-pressed={pausedNow}>
              {pausedNow ? '▶ Resume' : '❚❚ Pause'}
            </button>
            <span className="admin__speeds" role="group" aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <button key={s} type="button" aria-pressed={speedNow === s} onClick={() => setSpeed(s)}>
                  {s}×
                </button>
              ))}
            </span>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                setSpeed(1);
                onReset();
                setOpen(false);
              }}
            >
              Reset game
            </button>
          </div>

          <div className="admin__groups">
            {SCENE_GROUPS.map((g) => (
              <section key={g.title} className="admin__group">
                <h2>{g.title}</h2>
                <div className="admin__entries">
                  {g.entries.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      data-scene={e.id}
                      data-current={(entryId ? entryId === e.id : screen === e.screen && start === e.start) || undefined}
                      onClick={() => {
                        setPaused(false);
                        onJump(e);
                        setOpen(false);
                      }}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

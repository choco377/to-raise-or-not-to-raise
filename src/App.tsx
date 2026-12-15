import { useEffect, useRef, useState } from 'react';
import { FIRST_SCENE, FIRST_SCREEN, SCREENS, type ScreenId } from './screens';
import { INITIAL_GAME_STATE, type GameState } from './story/gameState';
// admin panel (development only; remove with src/debug/ before submission)
import AdminPanel, { debugEnabled } from './debug/AdminPanel';
import type { SceneEntry } from './debug/scenes';

const DEBUG = debugEnabled();

/**
 * App holds which screen is showing and the player's choices (game state).
 * That is the whole "engine": screens call goTo() to move and updateGame()
 * to record choices.
 */
export default function App() {
  const [screen, setScreen] = useState<ScreenId>(FIRST_SCREEN);
  const [game, setGame] = useState<GameState>(INITIAL_GAME_STATE);
  /** Where inside the next screen to begin (only the admin panel sets this). */
  const [start, setStart] = useState<string | undefined>(undefined);
  /** Bumped to replay the current screen from the beginning. */
  const [run, setRun] = useState(0);
  /** (Admin panel) the scene entry last opened from the panel, for its label. */
  const [entryId, setEntryId] = useState<string | undefined>(undefined);
  const frameRef = useRef<HTMLDivElement>(null);
  const hasNavigated = useRef(false);

  const goTo = (next: ScreenId) => {
    hasNavigated.current = true;
    setStart(undefined);
    setEntryId(undefined);
    setScreen(next);
  };

  // admin panel: open any scene with the choices it needs
  const jump = (e: SceneEntry) => {
    hasNavigated.current = true;
    setGame({ ...INITIAL_GAME_STATE, ...e.game });
    setStart(e.start);
    setEntryId(e.id);
    setScreen(e.screen);
    setRun((r) => r + 1);
  };

  const updateGame = (changes: Partial<GameState>) => setGame((g) => ({ ...g, ...changes }));

  const newGame = () => {
    setGame(INITIAL_GAME_STATE);
    goTo(FIRST_SCENE);
  };

  // After moving between screens, put keyboard / screen-reader focus on the
  // new screen's heading so the user lands at the top of the new content.
  useEffect(() => {
    if (!hasNavigated.current) return;
    window.scrollTo(0, 0);
    frameRef.current?.querySelector<HTMLElement>('[data-screen-heading]')?.focus({ preventScroll: true });
  }, [screen, run]);

  const Screen = SCREENS[screen];

  // key={screen} remounts the screen on every visit, so a scene always starts fresh.
  return (
    // data-match1 / data-confrontation mirror the saved results (no visible effect; handy for checking it was saved)
    <>
      <div className="screen-frame" ref={frameRef} key={`${screen}:${run}`} data-match1={game.match1 ? JSON.stringify(game.match1) : undefined} data-confrontation={game.confrontation ? JSON.stringify(game.confrontation) : undefined} data-match2={game.match2 ? JSON.stringify(game.match2) : undefined} data-confrontation2={game.confrontation2 ? JSON.stringify(game.confrontation2) : undefined} data-epilogue={game.epilogue ? JSON.stringify(game.epilogue) : undefined}>
        <Screen goTo={goTo} game={game} updateGame={updateGame} newGame={newGame} start={start} />
      </div>
      {DEBUG && (
        <AdminPanel
          screen={screen}
          start={start}
          entryId={entryId}
          game={game}
          onJump={jump}
          onRestart={() => setRun((r) => r + 1)}
          onReset={() => {
            setGame(INITIAL_GAME_STATE);
            setStart(undefined);
            setEntryId(undefined);
            setScreen(FIRST_SCREEN);
            setRun((r) => r + 1);
          }}
        />
      )}
    </>
  );
}

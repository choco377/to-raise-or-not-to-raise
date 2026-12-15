import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ambienceForScreen } from './audio/screenAmbience';
import { FIRST_SCENE, FIRST_SCREEN, SCREENS, type ScreenId } from './screens';
import { INITIAL_GAME_STATE, type GameState } from './story/gameState';
// admin panel: local development only (see src/debug/config.ts); not part of the published build
import { ADMIN_ENABLED } from './debug/config';
import type { SceneEntry } from './debug/scenes';

const DEBUG = ADMIN_ENABLED;

/** A direct link to the "What I Left Out" page (…/#what-i-left-out), for checking edits to reflection.md. */
const LEFT_OUT_LINK = '#what-i-left-out';
const AdminPanel = ADMIN_ENABLED ? lazy(() => import('./debug/AdminPanel')) : null;

/**
 * App holds which screen is showing and the player's choices (game state).
 * That is the whole "engine": screens call goTo() to move and updateGame()
 * to record choices.
 */
export default function App() {
  const [screen, setScreen] = useState<ScreenId>(() => (window.location.hash === LEFT_OUT_LINK ? 'left-out' : FIRST_SCREEN));
  const [game, setGame] = useState<GameState>(INITIAL_GAME_STATE);
  /** Where inside the next screen to begin (the admin panel, or a screen returning to a finished state). */
  const [start, setStart] = useState<string | undefined>(undefined);
  /** Bumped to replay the current screen from the beginning. */
  const [run, setRun] = useState(0);
  /** (Admin panel) the scene entry last opened from the panel, for its label. */
  const [entryId, setEntryId] = useState<string | undefined>(undefined);
  const frameRef = useRef<HTMLDivElement>(null);
  const hasNavigated = useRef(false);

  const goTo = (next: ScreenId, at?: string) => {
    hasNavigated.current = true;
    // once you move on from a direct link, a reload starts the game as usual
    if (window.location.hash === LEFT_OUT_LINK) history.replaceState(null, '', window.location.pathname + window.location.search);
    setStart(at);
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

  // the background sounds of the new screen (crossfading from the last); before the
  // screen's own effects, so a screen can change it straight away
  useLayoutEffect(() => ambienceForScreen(screen), [screen, run]);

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
      <div className="screen-frame" ref={frameRef} key={`${screen}:${run}`} {...(DEBUG ? savedState(game) : {})}>
        <Screen goTo={goTo} game={game} updateGame={updateGame} newGame={newGame} start={start} />
      </div>
      {DEBUG && AdminPanel && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}
    </>
  );
}

/** (Admin panel / testing) the saved choices as data attributes on the frame; no visible effect. */
function savedState(game: GameState) {
  const j = (v: unknown) => (v ? JSON.stringify(v) : undefined);
  return {
    'data-match1': j(game.match1),
    'data-confrontation': j(game.confrontation),
    'data-match2': j(game.match2),
    'data-confrontation2': j(game.confrontation2),
    'data-epilogue': j(game.epilogue),
  };
}

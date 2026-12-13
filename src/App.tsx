import { useEffect, useRef, useState } from 'react';
import { FIRST_SCENE, FIRST_SCREEN, SCREENS, type ScreenId } from './screens';
import { INITIAL_GAME_STATE, type GameState } from './story/gameState';

/**
 * App holds which screen is showing and the player's choices (game state).
 * That is the whole "engine": screens call goTo() to move and updateGame()
 * to record choices.
 */
export default function App() {
  const [screen, setScreen] = useState<ScreenId>(FIRST_SCREEN);
  const [game, setGame] = useState<GameState>(INITIAL_GAME_STATE);
  const frameRef = useRef<HTMLDivElement>(null);
  const hasNavigated = useRef(false);

  const goTo = (next: ScreenId) => {
    hasNavigated.current = true;
    setScreen(next);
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
  }, [screen]);

  const Screen = SCREENS[screen];

  // key={screen} remounts the screen on every visit, so a scene always starts fresh.
  return (
    // data-match1 / data-confrontation mirror the saved results (no visible effect; handy for checking it was saved)
    <div className="screen-frame" ref={frameRef} key={screen} data-match1={game.match1 ? JSON.stringify(game.match1) : undefined} data-confrontation={game.confrontation ? JSON.stringify(game.confrontation) : undefined}>
      <Screen goTo={goTo} game={game} updateGame={updateGame} newGame={newGame} />
    </div>
  );
}

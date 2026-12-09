import type { GameState } from '../story/gameState';

/**
 * Every screen in the game has an id listed here.
 * To add a screen: add its id to this union, create the component,
 * and register it in ./index.ts.
 */
export type ScreenId =
  | 'title'
  | 'night-before' // scene 1
  | 'next-morning' // "The next morning…" card; routes by game.nightBefore
  | 'woke-late' // branch: kept scrolling
  | 'field' // branch: went to sleep
  | 'how-to-play' // temporary stop before the tutorial ("What is offsides?")
  | 'kickoff'; // temporary stop before the match ("Skip")

/** Props every screen receives from App. */
export interface ScreenProps {
  /** Move to another screen. */
  goTo: (screen: ScreenId) => void;
  /** The player's choices so far. */
  game: GameState;
  /** Record one or more choices, e.g. updateGame({ nightBefore: 'sleep' }). */
  updateGame: (changes: Partial<GameState>) => void;
  /** Clear all choices and go to the first scene. */
  newGame: () => void;
}

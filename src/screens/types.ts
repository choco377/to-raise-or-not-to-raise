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
  | 'offside-tutorial' // "What is offside?": the visual tutorial
  | 'offside-practice' // "Try it yourself": four practice examples
  | 'match' // the first match decision ("Skip", "Start Match")
  | 'confrontation' // after the first call: the players and coaches, and your response
  | 'memory' // "Try to remember what happened.": the memory of the first call, and its aftermath
  | 'minute88' // the time skip to the 88th minute, then on to:
  | 'match2' // the second decision (Blue attacks)
  | 'confrontation2' // after the second call: shaped by both calls
  | 'fulltime' // the final whistle, the field emptying, your flag
  | 'later' // later that night: the bedroom, "What do you remember more clearly?"
  | 'narrative' // the personal narrative, the audience reflection, the final question
  | 'ending' // the flag and the six-word memoir; Play Again / What I Left Out
  | 'left-out'; // "What I Left Out": a separate page that scrolls like an ordinary web page

/** Props every screen receives from App. */
export interface ScreenProps {
  /** Move to another screen (optionally to a point inside it, e.g. the ending's finished state). */
  goTo: (screen: ScreenId, start?: string) => void;
  /** The player's choices so far. */
  game: GameState;
  /** Record one or more choices, e.g. updateGame({ nightBefore: 'sleep' }). */
  updateGame: (changes: Partial<GameState>) => void;
  /** Clear all choices and go to the first scene. */
  newGame: () => void;
  /** (Admin panel only) where inside this screen to begin; normally undefined. */
  start?: string;
}

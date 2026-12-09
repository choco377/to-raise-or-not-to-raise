/**
 * Everything the game remembers about the player's choices.
 * App owns one copy of this; screens read it and record choices into it.
 * Starting a new game (the title screen's Begin button) resets it.
 */

/** Scene 1, "The night before". */
export type NightBeforeChoice =
  | 'sleep' // "Put your phone aside and try to sleep."  -> later: arrives at the soccer field
  | 'scroll'; // "Scroll for a bit, then go to bed."      -> later: wakes up late

export interface GameState {
  /** null until the player chooses in scene 1. */
  nightBefore: NightBeforeChoice | null;
}

export const INITIAL_GAME_STATE: GameState = {
  nightBefore: null,
};

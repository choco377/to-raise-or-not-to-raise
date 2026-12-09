/**
 * Everything the game remembers about the player's choices.
 * App owns one copy of this; screens read it and record choices into it.
 * Starting a new game (the title screen's Begin button) resets it.
 */

/** Scene 1, "The night before". */
export type NightBeforeChoice =
  | 'sleep' // "Put your phone aside and try to sleep."  -> arrives at the soccer field
  | 'scroll'; // "Scroll for a bit, then go to bed."      -> wakes up late (dead end, try again)

export interface GameState {
  /** null until the player chooses in scene 1. */
  nightBefore: NightBeforeChoice | null;
  /** The field's opening (fade in + pause) has played, so coming back from "How to play" skips it. */
  fieldIntroSeen: boolean;
}

export const INITIAL_GAME_STATE: GameState = {
  nightBefore: null,
  fieldIntroSeen: false,
};

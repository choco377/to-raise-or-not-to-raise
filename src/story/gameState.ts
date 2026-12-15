/**
 * Everything the game remembers about the player's choices.
 * App owns one copy of this; screens read it and record choices into it.
 * Starting a new game (the title screen's Begin button) resets it.
 */

/** Scene 1, "The night before". */
export type NightBeforeChoice =
  | 'sleep' // "Put your phone aside and try to sleep."  -> arrives at the soccer field
  | 'scroll'; // "Scroll for a bit, then go to bed."      -> wakes up late (dead end, try again)

/** The first match incident (a through ball; the receiver was offside). */
export interface Match1Result {
  decision: 'raise' | 'down';
  /** The decision window ran out and the flag stayed down automatically. */
  timedOut: boolean;
  /** Matches the offside call made from the positions at the pass. */
  correct: boolean;
  score: { red: number; blue: number };
}

/** The second incident (88th minute): a very close call. */
export interface Match2Result {
  decision: 'raise' | 'down';
  timedOut: boolean;
  /** Matches the offside call made from the positions at the pass. */
  correct: boolean;
  /** From the pass to your call (ms); the whole window if time ran out. */
  responseMs: number;
  /** The score after both decisions. */
  score: { red: number; blue: number };
}

/** After the first call: who came at you, and how you responded. */
export interface ConfrontationResult {
  /** The team that confronted you (red if the flag went up, blue if it stayed down). */
  team: 'red' | 'blue';
  /** You looked toward the other team at least once. */
  lookedAway: boolean;
  /** null until you choose. */
  response: 'explain' | 'ignore' | null;
}

/** After the second call: which of the four outcomes, and how you responded. */
export interface Confrontation2Result {
  outcome: 'A' | 'B' | 'C' | 'D';
  response: 'explain' | 'ignore' | null;
}

/** The ending: what you remembered more clearly, and the audience's answer to the reflection. */
export interface EpilogueResult {
  remembered: 'positions' | 'dialogue' | null;
  judged: 'yes' | 'unsure' | null;
}

export interface GameState {
  /** null until the player chooses in scene 1. */
  nightBefore: NightBeforeChoice | null;
  /** The field's opening (fade in + pause) has played, so coming back from "How to play" skips it. */
  fieldIntroSeen: boolean;
  /** null until the first match decision is made. */
  match1: Match1Result | null;
  /** null until the confrontation after the first call begins. */
  confrontation: ConfrontationResult | null;
  /** null until the second decision is made. */
  match2: Match2Result | null;
  /** null until the second confrontation begins. */
  confrontation2: Confrontation2Result | null;
  /** null until the ending's first choice. */
  epilogue: EpilogueResult | null;
}

export const INITIAL_GAME_STATE: GameState = {
  nightBefore: null,
  fieldIntroSeen: false,
  match1: null,
  confrontation: null,
  match2: null,
  confrontation2: null,
  epilogue: null,
};

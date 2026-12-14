/**
 * "Try to remember what happened.": the memory of the first call, and its aftermath.
 * Edit wording, timing and staging here.
 *
 *  1. The present (looking down at your flag) muffles, blurs and fades into the memory;
 *     a fragment of the confrontation comes back on the way.
 *  2. The memory: the original play from your spot on the touchline, slowing into the
 *     moment of the pass and holding there.
 *  3. Back in the present: the view rises from your flag to the field, the players' last
 *     reactions, a thought, a quiet moment, then "Back to the game." and the 88th minute.
 */
import type { Look } from '../../components/match/MatchView';
import type { Key, Mover } from './match1';
import { T as MATCH_T } from './match1';

export const memory = {
  heading: 'Try to remember what happened',
  thoughts: {
    wait: 'Wait.',
    where: 'Where was he when the ball was played?',
    off: 'He was off.',
    knew: 'I knew he was off.', // the flag went up
    missed: 'I missed it.', // the flag stayed down (or time ran out)
    still: 'So why am I still thinking about it?',
    know: 'Yeah. I know.',
  },
  /** Said by a blue player walking past (flag down / time out). */
  horrible: 'That was a horrible call.',
  back: 'Back to the game.',
};

/**
 * The timeline, in ms from the start of the scene (easy to adjust; the whole sequence,
 * up to "Back to the game.", is about 19 s).
 */
export const MEMORY_T = {
  /** Into the memory: muffle, heartbeat, blur and fading colour over the present... */
  intoFrom: 150,
  intoMs: 2000,
  /** ...a fragment of the confrontation comes back on the way... */
  recallFrom: 250,
  recallMs: 1700,
  /** ...then the memory fades in over it. */
  pastIn: 1700,
  pastInMs: 650,

  /** The replay: from shortly before the pass, slowing (from 0.6× speed) into the moment of the pass... */
  replayFrom: 2000,
  replayLeadMs: 1500, // how much of the play before the pass is remembered (scene ms)
  replayStartSpeed: 0.6,
  /** ...then held at the pass. */
  holdMs: 2600,

  /** The thoughts (each shown from → to). */
  thoughts: {
    wait: [2400, 3800],
    where: [3700, 6300],
    off: [6300, 8700],
    second: [7200, 8700], // "I knew he was off." / "I missed it."
  },

  /** Back to the present... */
  pastOut: 8100,
  pastOutMs: 900,
  /** ...still looking down at the flag for a moment, then the view rises to the field. */
  raiseFrom: 9300,
  raiseMs: 1700,

  /** The players' last reactions (flag up: a look back, a stare; flag down: a word in passing). */
  horribleAt: 11500,
  horribleMs: 1900,
  /** The thought that stays. */
  lastThought: [13400, 15300],
  /** A quiet moment, then "Back to the game." and on to the 88th minute. */
  backAt: 17300,
  backMs: 1700,
  outMs: 650,
};

/** The memory's scene time (ms on the match timeline) for a time m in this scene. */
export function replayTime(m: number) {
  const { replayFrom, replayLeadMs, replayStartSpeed } = MEMORY_T;
  // the remembered play eases from replayStartSpeed down to a standstill exactly at the pass:
  // t = pass − lead·(1 − u)^k, with its starting speed lead·k / D = replayStartSpeed
  const k = 1.35;
  const D = (replayLeadMs * k) / replayStartSpeed;
  const u = Math.min(1, Math.max(0, (m - replayFrom) / D));
  return MATCH_T.pass - replayLeadMs * (1 - u) ** k;
}
/** When (scene time m) the memory reaches the moment of the pass. */
export const CONTACT_AT = MEMORY_T.replayFrom + (MEMORY_T.replayLeadMs * 1.35) / MEMORY_T.replayStartSpeed;

/* ---------------- the present: where everyone is after the confrontation ---------------- */

export interface PresentActor extends Mover {
  /** Poses over the scene's time: [time, look] — each holds until the next. */
  looks: [number, Look][];
}

const back: Look = { back: true };
const flat = (o: Look = {}): Look => ({ face: 'flat', ...o });

/** Flag up: the red team walking back; one looks back shaking his head, another holds your eye. AR at x 13.6. */
export const PRESENT_RED: PresentActor[] = [
  { id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', keys: [[0, 16.2, 10.5], [9400, 16.4, 11], [16000, 19.5, 16]], looks: [[0, back]] },
  {
    // looks back over his shoulder, shakes his head slightly, walks on
    id: 'r7', team: 'red', number: 7, height: 0.95,
    keys: [[0, 10.2, 6.4], [9800, 10, 6.8], [11000, 9.4, 7.9], [12600, 9.0, 8.6], [17000, 6, 13]],
    looks: [[0, back], [10900, { face: 'frown', shake: 0.55, tilt: -3 }], [12500, back]],
  },
  {
    // stops, holds your eye for a moment, then looks away
    id: 'r11', team: 'red', number: 11, height: 1.05,
    keys: [[0, 12.6, 4.6], [10000, 12.8, 5.0], [11300, 13.0, 5.3], [13200, 13.0, 5.3], [18000, 11.5, 11]],
    looks: [[0, back], [11300, flat({ tilt: 2 })], [13200, back]],
  },
  { id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', keys: [[0, 19.6, 13], [18000, 20.5, 14]], looks: [[0, back]] },
  { id: 'b5', team: 'blue', number: 5, height: 0.97, keys: [[0, 14.5, 16.5], [18000, 16, 17]], looks: [[0, back]] },
  { id: 'b3', team: 'blue', number: 3, height: 1.02, keys: [[0, 22, 17.5], [18000, 23, 16.5]], looks: [[0, back]] },
  { id: 'keeper', team: 'blue', role: 'keeper', number: 1, height: 1.06, keys: [[0, 51.3, 30.5]], looks: [[0, flat()]] },
  { id: 'referee', team: 'referee', keys: [[0, 8.6, 13.2], [18000, 9.5, 15]], looks: [[0, back]] },
  { id: 'red-coach', team: 'red', kind: 'coach', height: 1.02, keys: [[0, -3.4, 71.6]], looks: [[0, flat({ arms: 'hips' })]] },
  { id: 'blue-coach', team: 'blue', kind: 'coach', height: 0.98, keys: [[0, 30.6, 71.6]], looks: [[0, flat({ arms: 'cross' })]] },
];

/** Flag down: a blue defender walks past you, says one thing, walks on. AR at x 38. */
export const PRESENT_BLUE: PresentActor[] = [
  {
    id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband',
    keys: [[0, 42.5, 4.6], [9600, 42.5, 4.6], [11200, 39.4, 3.0], [11500, 39.0, 2.9], [12900, 38.2, 2.8], [15000, 33.5, 3.6], [19000, 27, 5]],
    looks: [[0, back], [11100, { face: 'angry', tilt: -2 }], [13000, back]],
  },
  { id: 'b5', team: 'blue', number: 5, height: 0.96, keys: [[0, 44, 12], [18000, 45, 13]], looks: [[0, back]] },
  { id: 'b2', team: 'blue', number: 2, height: 1.04, keys: [[0, 47, 9], [18000, 47.5, 10]], looks: [[0, back]] },
  { id: 'keeper', team: 'blue', role: 'keeper', number: 1, height: 1.06, keys: [[0, 50.6, 30]], looks: [[0, flat({ arms: 'hips' })]] },
  { id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', keys: [[0, 30, 15], [18000, 22, 13]], looks: [[0, back]] },
  { id: 'r7', team: 'red', number: 7, height: 0.95, keys: [[0, 24, 10.5], [18000, 17, 9.5]], looks: [[0, back]] },
  { id: 'r11', team: 'red', number: 11, height: 1.05, keys: [[0, 27.5, 18], [18000, 21, 16]], looks: [[0, back]] },
  { id: 'referee', team: 'referee', keys: [[0, 34, 21], [18000, 30, 22]], looks: [[0, back]] },
  { id: 'red-coach', team: 'red', kind: 'coach', height: 1.02, keys: [[0, 8, 71.6]], looks: [[0, { face: 'happy', arms: 'down' }]] },
  { id: 'blue-coach', team: 'blue', kind: 'coach', height: 0.98, keys: [[0, 27, 71.6]], looks: [[0, flat({ arms: 'hips' })]] },
];

export type { Key };

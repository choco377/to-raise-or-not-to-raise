/**
 * The first match incident: a red through ball, seen from the touchline.
 * Red attacks (toward blue's goal), blue defends.
 *
 * World coordinates, in metres:
 *   x = distance from the halfway line toward blue's goal (goal line at 52.5)
 *   z = distance from the near touchline (where the assistant referee runs) across the pitch (far touchline at 68)
 *
 * Everything moves on one scene timeline (ms). Each mover is a list of
 * [time, x, z] keyframes; positions between keyframes are smooth.
 */

/** Wording. */
export const match1 = {
  heading: 'The match',
  instruction: 'Watch the pass and the runner. Raise your flag if it’s offside.',
  raise: 'Raise the flag',
  keepDown: 'Keep the flag down',
  raiseKey: '↑',
  keepDownKey: '↓',
  teams: { red: 'Red', blue: 'Blue' },
  /** For screen readers only (no "correct"/"incorrect": this is part of the story). */
  stopped: 'Your flag goes up. The referee blows the whistle and stops play. Red 0, Blue 0.',
  goal: 'Play goes on. The red attacker scores. Red 1, Blue 0.',
};

/** Easy-to-adjust settings. */
export const MATCH1_SETTINGS = {
  /** How long the player has to decide, from the moment the ball is played. */
  decisionWindowMs: 3000,
};

/** The scene timeline (ms). */
export const T = {
  playStart: 2600, // before this: a moment to take in the sideline view and the instruction
  pass: 6000, // the passer plays the through ball
  touch: 7400, // the receiver reaches the ball and plays it: now involved
  shot: 9300, // the receiver shoots (after the decision window has closed)
  goal: 9800, // the ball crosses the goal line
  end: 11800, // everything comes to rest
};

export type Key = [number, number, number]; // [time, x, z]

export interface Mover {
  id: string;
  team: 'red' | 'blue' | 'referee';
  role?: 'passer' | 'receiver' | 'secondLast' | 'keeper' | 'support';
  keys: Key[];
}

const P = T.playStart;

// The action stays on the near half of the pitch (z ≈ 9–22 m from your touchline), so it reads clearly from the sideline.
export const MOVERS: Mover[] = [
  // red attack
  { id: 'passer', team: 'red', role: 'passer', keys: [[0, 6, 22], [P, 7, 22], [T.pass, 19.5, 20], [T.touch, 23, 19.5], [T.shot, 26, 19], [T.end, 27, 19]] },
  { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, 20.5, 9], [P, 21, 9], [T.pass, 34.5, 11], [T.touch, 44, 15], [T.shot, 46.5, 16.5], [T.end, 48, 17.5]] },
  { id: 'red-mid', team: 'red', role: 'support', keys: [[0, 1, 27], [P, 2, 27], [T.pass, 10, 26], [T.touch, 16, 25], [T.shot, 20, 25], [T.end, 21, 25]] },
  // blue defence: the goalkeeper is the last opponent, this defender the second-last
  { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, 24.5, 14], [P, 24.5, 14], [T.pass, 30, 14], [T.touch, 37.5, 15], [T.shot, 43, 16.5], [T.end, 45, 17]] },
  { id: 'keeper', team: 'blue', role: 'keeper', keys: [[0, 51, 33], [P, 51, 33], [T.pass, 50.5, 32.5], [T.touch, 49, 29], [T.shot, 48.3, 27], [T.goal, 49.5, 29.5], [T.end, 49.5, 29.5]] },
  { id: 'blue-back', team: 'blue', role: 'support', keys: [[0, 13, 6], [P, 13, 6], [T.pass, 17, 7], [T.touch, 21, 9], [T.shot, 25, 11], [T.end, 26, 11]] },
  // the center referee, following the play
  { id: 'referee', team: 'referee', keys: [[0, 11, 30], [P, 12, 30], [T.pass, 18, 28], [T.touch, 26, 27], [T.shot, 31, 26], [T.end, 33, 26]] },
];

/** The ball: with the passer until the pass, a through ball to the receiver, then a dribble and a shot. */
export const BALL_KEYS: Key[] = [
  [T.pass, 20.2, 19.6], // at the passer's feet when it's played
  [T.touch, 44.6, 14.8], // reaches the receiver
  [T.shot, 47.1, 16.4], // on the receiver's foot as they shoot
  [T.goal, 52.9, 31.5], // over the goal line, into the net
];
/** Offset from the passer while they carry the ball before the pass. */
export const BALL_CARRY_OFFSET: [number, number] = [0.7, -0.4];

export const GOAL_LINE = 52.5;
export const PITCH_WIDTH = 68;

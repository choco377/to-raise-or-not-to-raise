/**
 * The second incident, in the 88th minute. Edit wording, timing and staging here.
 *
 * The teams have changed ends: Blue now attacks toward x = +52.5 (Red's goal, at the
 * same end as before), so your touchline view is the same. A blue player dribbles
 * forward; a teammate makes a diagonal run; the red defender tracking him steps up just
 * as the runner accelerates past, and the through ball is played at almost the exact
 * moment they cross. At the pass the receiver is 0.15 m beyond the defender (a very
 * close call; the game never says which way it was).
 */
import type { Incident, Mover, Shot } from './match1';

export const match2 = {
  heading: 'The 88th minute',
  /** Shown shortly before the pass, only if your first call was wrong. */
  pressure: 'You made the wrong call last time.',
};

export const MATCH2_SETTINGS = {
  /** A little longer than the first time. */
  decisionWindowMs: 4500,
  /** "You made the wrong call last time.": when it shows (ms on the live timeline). */
  pressureFrom: 3700,
  pressureTo: 5350,
};

/** The live timeline (ms). */
export const T2 = {
  playStart: 2600,
  pass: 5600,
  touch: 7000,
  end: 10600, // the window closes at pass + 4500 = 10100
};

const P = T2.playStart;

export const LIVE2: Mover[] = [
  // blue attack (toward x = +52.5)
  { id: 'passer', team: 'blue', role: 'passer', keys: [[0, -12, 15], [P, -11.5, 15], [T2.pass, -0.5, 13], [T2.touch, 2.5, 12.5], [T2.end, 6, 12]] },
  // the diagonal run, from inside toward your touchline, accelerating past the defender at the pass
  { id: 'receiver', team: 'blue', role: 'receiver', keys: [[0, 1, 14], [P, 1.5, 14], [T2.pass, 9.85, 8.2], [T2.touch, 16.5, 6.0], [T2.end, 26, 5.6]] },
  { id: 'blue-mid', team: 'blue', role: 'support', keys: [[0, -16, 20], [P, -15.5, 20], [T2.pass, -6, 18], [T2.touch, -3, 17.5], [T2.end, 1, 17]] },
  // red defence: the keeper is last; this defender (tracking the runner, then stepping up) is second-last
  { id: 'defender', team: 'red', role: 'secondLast', keys: [[0, 13, 9.2], [P, 13, 9.2], [T2.pass - 900, 10.9, 8.7], [T2.pass, 9.7, 8.5], [T2.touch, 13.5, 7.6], [T2.end, 18, 7]] },
  { id: 'red-back', team: 'red', role: 'support', keys: [[0, 5, 17], [P, 5, 17], [T2.pass, 4, 15.5], [T2.touch, 6, 15], [T2.end, 10, 15]] },
  { id: 'keeper', team: 'red', role: 'keeper', keys: [[0, 46.5, 34], [T2.pass, 46, 33.6], [T2.end, 45, 33]] },
  // the center referee
  { id: 'referee', team: 'referee', keys: [[0, -14, 24], [P, -13.5, 24], [T2.pass, -5, 22], [T2.touch, -1, 21], [T2.end, 4, 20]] },
];

export const LIVE2_BALL = {
  carryOffset: [0.7, -0.4] as [number, number],
  pass: [0.2, 12.6] as [number, number],
  touch: [17.1, 6.1] as [number, number],
};

/** Flag up: the receiver reaches the ball, your flag goes up, the whistle; he turns to you; a red defender, relieved. */
export const STOP_SHOT2: Shot = {
  camera: { x: 9.5, z: -6, h: 1.9, lookX: 14.5, lookZ: 12.5, hfov: 62, portrait: { x: 12.5, z: -3, h: 1.8, lookX: 17.5, lookZ: 11, hfov: 54 } },
  duration: 4400,
  showGoal: true,
  movers: [
    { id: 'receiver', team: 'blue', role: 'receiver', keys: [[0, 13.7, 6.7], [600, 16.5, 6.0], [1300, 18.8, 5.7], [2100, 19.7, 5.6], [2900, 19.9, 5.6], [4400, 19.9, 5.6]] },
    { id: 'defender', team: 'red', role: 'secondLast', keys: [[0, 12, 7.9], [600, 13.5, 7.5], [1400, 15.6, 7.2], [2200, 16.3, 7.1], [4400, 16.4, 7.1]] },
    { id: 'passer', team: 'blue', role: 'passer', keys: [[0, 1.5, 12.6], [1500, 4.6, 12.2], [2400, 5.2, 12], [4400, 5.3, 12]] },
    { id: 'referee', team: 'referee', keys: [[0, 5.5, 18.5], [1500, 10.4, 14.6], [2400, 11.4, 13.8], [4400, 11.5, 13.7]] },
    { id: 'red-back', team: 'red', role: 'support', keys: [[0, 5.2, 15.3], [1500, 7.5, 14.8], [2400, 8, 14.7], [4400, 8.1, 14.7]] },
    { id: 'keeper', team: 'red', role: 'keeper', keys: [[0, 45.5, 33.3], [4400, 46.5, 33.8]] },
  ],
  ball: [[0, 13.8, 6.9], [600, 17.1, 6.1], [1300, 19.4, 5.8], [2100, 20.4, 5.7], [2700, 20.7, 5.7], [4400, 20.7, 5.7]],
};
export const FLAG_UP_AT2 = 850;
export const WHISTLE_AT2 = 1500;

/** Flag down (or time out): the attacker carries on, the red keeper dives, Blue scores and celebrates; a red defender turns to you. */
export const GOAL_SHOT2: Shot = {
  camera: { x: 35, z: 8, h: 2.1, lookX: 50, lookZ: 29, hfov: 52, portrait: { x: 35, z: 8, h: 2.1, lookX: 49.5, lookZ: 28, hfov: 44 } },
  duration: 5600,
  showGoal: true,
  movers: [
    { id: 'receiver', team: 'blue', role: 'receiver', keys: [[0, 41, 12.5], [1500, 43.8, 18.2], [1900, 44.4, 19.6], [2600, 45.6, 20.2], [3600, 46.8, 18], [5600, 47.2, 17.4]] }, // wheels away toward the corner
    { id: 'defender', team: 'red', role: 'secondLast', keys: [[0, 39.2, 11.8], [1500, 42, 16.4], [2200, 42.6, 18.6], [4200, 42.5, 19.5], [5600, 42.5, 19.5]] },
    // the keeper comes off his line, then dives toward the far post
    { id: 'keeper', team: 'red', role: 'keeper', keys: [[0, 51, 31], [1500, 50, 28.5], [1950, 49.9, 28.2], [2450, 50.4, 31.2], [5600, 50.4, 31.2]] },
    // a teammate running in to celebrate
    { id: 'blue-mid', team: 'blue', role: 'support', keys: [[0, 36.5, 15.5], [2500, 41.8, 15], [3700, 45.4, 16.3], [5600, 46, 16.6]] },
  ],
  ball: [[0, 41.7, 13.3], [1500, 44.4, 19], [1900, 45, 20.4], [2500, 52.9, 35.5], [4200, 53.6, 36], [5600, 53.6, 36]],
  ballHeight: [[0, 0], [1900, 0], [2200, 0.9], [2500, 1.2], [2700, 0.4], [4200, 0]],
};
export const GOAL_AT2 = 2500;

export const MATCH2: Incident = {
  id: 'match2',
  T: T2,
  movers: LIVE2,
  ball: LIVE2_BALL,
  attackers: 'blue',
  defenders: 'red',
  decisionWindowMs: MATCH2_SETTINGS.decisionWindowMs,
  maxYawGoal: 5,
  stopShot: STOP_SHOT2,
  flagUpAt: FLAG_UP_AT2,
  whistleAt: WHISTLE_AT2,
  goalShot: GOAL_SHOT2,
  goalAt: GOAL_AT2,
};

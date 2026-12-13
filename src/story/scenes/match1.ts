/**
 * The first match incident: a red through ball, judged from the touchline.
 * Red attacks (toward blue's goal), blue defends.
 *
 * World coordinates, in metres:
 *   x = distance from the halfway line toward blue's goal (goal line at 52.5)
 *   z = distance from the near touchline (where the assistant referee runs) across the pitch (far touchline at 68)
 *
 * Two parts:
 *  - LIVE: the playable part (build-up, through ball, the receiver's run, your decision),
 *    in real time on one scene timeline. Only the area between halfway and the edge of
 *    the penalty area is in view; the goalkeeper exists (for the offside call) but isn't shown.
 *  - A short cutscene once your call is locked in and the receiver has played the ball:
 *    the referee stopping play (flag up), or the attacker scoring (flag down / time out).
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
  /** Dip to black between the live play and the cutscene (ms, each way). */
  cutFadeMs: 320,
  /** With the flag up, how long you see your raised flag before the cutscene (ms). */
  flagHoldMs: 900,
  /** In the cutscene: when "This action will have consequences…" fades in (ms into the shot)... */
  consequenceAt: { stop: 1700, goal: 3300 },
  /** ...how long it stays before the view fades out to the touchline... */
  consequenceHoldMs: 2800,
  /** ...and that fade to black (ms). */
  exitFadeMs: 600,
};

/** The live timeline (ms). */
export const T = {
  playStart: 2600, // before this: a moment to take in the sideline view and the instruction
  pass: 5400, // the passer plays the through ball
  touch: 6700, // the receiver reaches the ball and plays it: now involved
  end: 9700, // the live part never runs past this (the window closes at 8400; a late raise then holds the flag ~1.2 s)
};

export type Key = [number, number, number]; // [time, x, z]

export interface Mover {
  id: string;
  team: 'red' | 'blue' | 'referee';
  role?: 'passer' | 'receiver' | 'secondLast' | 'keeper' | 'support';
  keys: Key[];
  /** Exists in the world (e.g. for the offside call) but isn't drawn. */
  hidden?: boolean;
  /** Shirt number (shown on the shirt when the scene draws faces and details). */
  number?: number;
  /** Relative height (1 = 1.8 m). */
  height?: number;
  /** A coach: jacket and cap instead of a kit. */
  kind?: 'player' | 'coach';
}

const P = T.playStart;

/*
 * LIVE: the action is concentrated on your side of the pitch (z ≈ 4–16 m from your
 * touchline), so the players are close and large. At the pass, the receiver is about
 * 1.4 m (1.5 yards) beyond the second-last defender, and well beyond the ball.
 */
export const LIVE_MOVERS: Mover[] = [
  // red attack
  { id: 'passer', team: 'red', role: 'passer', keys: [[0, 11.5, 13], [P, 12, 13], [T.pass, 23.5, 12], [T.touch, 26.5, 11.5], [T.end, 29.8, 10.85]] },
  { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, 23.6, 4.5], [P, 24, 4.6], [T.pass, 31.4, 6], [T.touch, 38, 6.4], [T.end, 47.1, 9.1]] },
  { id: 'red-mid', team: 'red', role: 'support', keys: [[0, 7.5, 17], [P, 8, 17], [T.pass, 17, 16], [T.touch, 21, 15.5], [T.end, 26.2, 14.85]] },
  // blue defence: the goalkeeper (out of view) is the last opponent; this defender is second-last
  { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, 24.5, 8], [P, 24.5, 8], [T.pass, 30, 8], [T.touch, 35.5, 7.6], [T.end, 42.7, 8.65]] },
  { id: 'keeper', team: 'blue', role: 'keeper', hidden: true, keys: [[0, 51, 33], [T.pass, 50, 32], [T.end, 48.2, 27.2]] },
  { id: 'blue-back', team: 'blue', role: 'support', keys: [[0, 14, 15], [P, 14, 15], [T.pass, 20, 15], [T.touch, 23.5, 14.5], [T.end, 28.1, 13.85]] },
  // the center referee, following the play
  { id: 'referee', team: 'referee', keys: [[0, 12, 23], [P, 12.5, 23], [T.pass, 21, 21], [T.touch, 26, 20], [T.end, 32.5, 18.7]] },
];

/** LIVE ball: carried by the passer until the pass, a through ball to the receiver, then at the receiver's feet. */
export const LIVE_BALL = {
  carryOffset: [0.7, -0.4] as [number, number],
  pass: [24.2, 11.6] as [number, number], // at the passer's feet when it's played
  touch: [38.6, 6.2] as [number, number], // reaches the receiver
};

/*
 * CUTSCENES: their own timelines (ms from the cut), cameras and positions.
 */
export interface ShotCamera {
  x: number;
  z: number;
  h: number;
  lookX: number;
  lookZ: number;
  hfov: number;
}

export interface Shot {
  /** Camera: where it stands and where it looks (static for the whole cutscene). */
  camera: ShotCamera & {
    /** Tall (phone) screens: a closer, narrower view of the same moment. */
    portrait?: ShotCamera;
  };
  duration: number;
  movers: Mover[];
  ball: Key[]; // [time, x, z]
  /** Ball height keyframes [time, metres] (for the shot). */
  ballHeight?: [number, number][];
  showGoal: boolean;
}

/** Flag down (or time out): the attacker runs on and scores. The goal and the goalkeeper are seen here. */
export const GOAL_SHOT: Shot = {
  // just behind the attacker's shoulder, looking toward the goal
  camera: { x: 35, z: 8, h: 2.1, lookX: 50, lookZ: 29, hfov: 52, portrait: { x: 35, z: 8, h: 2.1, lookX: 49.5, lookZ: 28, hfov: 44 } },
  duration: 4200,
  showGoal: true,
  movers: [
    { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, 41, 12.5], [1500, 43.8, 18.2], [1900, 44.4, 19.6], [2600, 45.2, 21], [4200, 45.6, 21.6]] },
    { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, 39.2, 11.8], [1500, 42, 16.4], [2200, 42.8, 18], [4200, 43, 18.4]] },
    { id: 'keeper', team: 'blue', role: 'keeper', keys: [[0, 51, 31], [1500, 50, 28.5], [2200, 50.3, 27.8], [4200, 50.3, 27.8]] },
  ],
  // at the attacker's feet, then the shot: across the keeper into the far side of the net
  ball: [[0, 41.7, 13.3], [1500, 44.4, 19], [1900, 45, 20.4], [2500, 52.9, 35.5], [4200, 53.6, 36]],
  ballHeight: [[0, 0], [1900, 0], [2200, 0.9], [2500, 1.2], [2700, 0.4], [4200, 0]],
};
/** When the ball crosses the goal line in GOAL_SHOT (ms). */
export const GOAL_AT = 2500;

/** Flag up: play stops. The referee raises an arm and whistles; everyone pulls up. */
export const STOP_SHOT: Shot = {
  camera: { x: 31, z: -6, h: 1.9, lookX: 36, lookZ: 13, hfov: 62, portrait: { x: 34, z: -3, h: 1.8, lookX: 39, lookZ: 12, hfov: 52 } },
  duration: 2600,
  showGoal: false,
  movers: [
    { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, 38.5, 6.6], [700, 40.3, 7.1], [1500, 40.8, 7.3], [2600, 40.8, 7.3]] },
    { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, 36, 7.7], [700, 37.8, 7.9], [1500, 38.3, 8], [2600, 38.3, 8]] },
    { id: 'passer', team: 'red', role: 'passer', keys: [[0, 27, 11.4], [900, 28.4, 11.2], [1600, 28.7, 11.1], [2600, 28.7, 11.1]] },
    { id: 'referee', team: 'referee', keys: [[0, 30, 18.6], [700, 31.6, 17.4], [1200, 32.3, 16.8], [2600, 32.5, 16.6]] },
    { id: 'blue-back', team: 'blue', role: 'support', keys: [[0, 24, 14.4], [900, 25.2, 14.2], [1600, 25.5, 14.1], [2600, 25.5, 14.1]] },
  ],
  ball: [[0, 39.2, 6.4], [700, 41, 6.9], [1500, 41.6, 7.1], [2600, 41.6, 7.1]],
};
/** When the referee's whistle goes in STOP_SHOT (ms). */
export const WHISTLE_AT = 250;

export const GOAL_LINE = 52.5;
export const PITCH_WIDTH = 68;

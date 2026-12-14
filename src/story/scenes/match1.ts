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
  confirmRaise: 'You raised the flag.',
  confirmDown: 'You kept the flag down.',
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
  /**
   * The moment you decide (all ms), over the held frame:
   * 1. "You raised the flag." / "You kept the flag down." (the chosen button emphasised, the other fading)
   * 2. that fades, a short pause, then "This action will have consequences…"
   * 3. that fades, then the dip to black into the outcome.
   */
  decision: { confirmMs: 1300, confirmFadeMs: 350, pauseMs: 300, messageMs: 2000, messageFadeMs: 500 },
  /** Dip to black between the held frame and the cutscene (ms, each way). */
  cutFadeMs: 320,
  /** At the end of the cutscene: the fade to black before the touchline (ms). */
  exitFadeMs: 600,
};

/** The live timeline (ms). */
export const T = {
  playStart: 2600, // before this: a moment to take in the sideline view and the instruction
  pass: 5400, // the passer plays the through ball
  touch: 6700, // the receiver reaches the ball and plays it: now involved
  end: 8600, // the live part stops at your decision (the window closes at 8400)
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
  /** Something that makes a recurring player recognisable (in the scenes that show details). */
  mark?: 'headband' | 'armband';
}

const P = T.playStart;

/*
 * LIVE: the play develops between the halfway line (x = 0) and the edge of the penalty
 * area (x = 36), on your side of the pitch (z ≈ 4–16 m from your touchline), so the
 * players are close and large. The penalty area and the goal are there, just out of
 * frame to the right. At the pass, the receiver is about 1.4 m (1.5 yards) beyond the
 * second-last defender, and well beyond the ball.
 */
export const LIVE_MOVERS: Mover[] = [
  // red attack
  { id: 'passer', team: 'red', role: 'passer', keys: [[0, -13.5, 13], [P, -13, 13], [T.pass, -1.5, 12], [T.touch, 1.5, 11.5], [T.end, 3.6, 11.1]] },
  { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, -1.4, 4.5], [P, -1, 4.6], [T.pass, 6.4, 6], [T.touch, 13, 6.4], [T.end, 18.8, 8.1]] },
  { id: 'red-mid', team: 'red', role: 'support', keys: [[0, -17.5, 17], [P, -17, 17], [T.pass, -8, 16], [T.touch, -4, 15.5], [T.end, -0.7, 15.1]] },
  // blue defence: the goalkeeper (in front of his goal) is the last opponent; this defender is second-last
  { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, -0.5, 8], [P, -0.5, 8], [T.pass, 5, 8], [T.touch, 10.5, 7.6], [T.end, 15.1, 8.3]] },
  { id: 'keeper', team: 'blue', role: 'keeper', keys: [[0, 46.5, 34], [T.pass, 46, 33.6], [T.end, 45, 33]] },
  { id: 'blue-back', team: 'blue', role: 'support', keys: [[0, -11, 15], [P, -11, 15], [T.pass, -5, 15], [T.touch, -1.5, 14.5], [T.end, 1.4, 14.1]] },
  // the center referee, following the play
  { id: 'referee', team: 'referee', keys: [[0, -13, 23], [P, -12.5, 23], [T.pass, -4, 21], [T.touch, 1, 20], [T.end, 5.1, 19.2]] },
];

/** LIVE ball: carried by the passer until the pass, a through ball to the receiver, then at the receiver's feet. */
export const LIVE_BALL = {
  carryOffset: [0.7, -0.4] as [number, number],
  pass: [-0.8, 11.6] as [number, number], // at the passer's feet when it's played
  touch: [13.6, 6.2] as [number, number], // reaches the receiver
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

/** Flag down (or time out): the attacker carries on toward goal and scores. The goal, penalty area and goalkeeper are seen here. */
export const GOAL_SHOT: Shot = {
  // just behind the attacker's shoulder, looking toward the goal
  camera: { x: 35, z: 8, h: 2.1, lookX: 50, lookZ: 29, hfov: 52, portrait: { x: 35, z: 8, h: 2.1, lookX: 49.5, lookZ: 28, hfov: 44 } },
  duration: 5200,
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

/**
 * Flag up: the receiver reaches the through ball (now involved), your flag goes up, the
 * referee whistles and everyone pulls up. Begins just before the receiver's touch.
 */
export const STOP_SHOT: Shot = {
  camera: { x: 6, z: -6, h: 1.9, lookX: 11, lookZ: 12.5, hfov: 62, portrait: { x: 9, z: -3, h: 1.8, lookX: 14, lookZ: 11, hfov: 54 } },
  duration: 4200,
  showGoal: true,
  movers: [
    { id: 'receiver', team: 'red', role: 'receiver', keys: [[0, 10.3, 6.2], [600, 13, 6.4], [1300, 15.3, 6.9], [2100, 16.2, 7.2], [2900, 16.4, 7.3], [4200, 16.4, 7.3]] },
    { id: 'defender', team: 'blue', role: 'secondLast', keys: [[0, 8, 7.8], [600, 10.5, 7.6], [1400, 12.6, 7.8], [2200, 13.3, 7.9], [4200, 13.4, 7.9]] },
    { id: 'passer', team: 'red', role: 'passer', keys: [[0, 0.1, 11.8], [1500, 3.2, 11.3], [2400, 3.8, 11.1], [4200, 3.9, 11.1]] },
    { id: 'referee', team: 'referee', keys: [[0, 2.5, 18.5], [1500, 7.4, 14.6], [2400, 8.4, 13.8], [4200, 8.5, 13.7]] },
    { id: 'blue-back', team: 'blue', role: 'support', keys: [[0, -3.1, 14.8], [1500, -0.2, 14.3], [2400, 0.4, 14.1], [4200, 0.5, 14.1]] },
    { id: 'keeper', team: 'blue', role: 'keeper', keys: [[0, 45.5, 33.3], [4200, 46.5, 33.8]] },
  ],
  // the through ball arriving, then at the receiver's feet as he pulls up
  ball: [[0, 9.4, 7.8], [600, 13.6, 6.2], [1300, 15.9, 6.8], [2100, 16.9, 7.1], [2700, 17.2, 7.15], [4200, 17.2, 7.15]],
};
/** In STOP_SHOT: the receiver has played the ball (600); your flag goes up, then the whistle (ms). */
export const FLAG_UP_AT = 850;
export const WHISTLE_AT = 1500;

export const GOAL_LINE = 52.5;
export const PITCH_WIDTH = 68;

/* ---------------- an offside incident, as the match screen plays it ---------------- */

/** Everything the match screen needs to play one offside incident from the touchline. */
export interface Incident {
  id: 'match1' | 'match2';
  T: { playStart: number; pass: number; touch: number; end: number };
  movers: Mover[];
  /** Carried by the 'passer' until the pass, played through to the 'receiver'. */
  ball: { carryOffset: [number, number]; pass: [number, number]; touch: [number, number] };
  /** Who attacks (toward x = +52.5) and who defends that goal. */
  attackers: 'red' | 'blue';
  defenders: 'red' | 'blue';
  decisionWindowMs: number;
  /** How far the head may turn toward the goal (degrees): keeps the penalty area just out of frame. */
  maxYawGoal?: number;
  stopShot: Shot;
  flagUpAt: number;
  whistleAt: number;
  goalShot: Shot;
  goalAt: number;
}

export const MATCH1: Incident = {
  id: 'match1',
  T,
  movers: LIVE_MOVERS,
  ball: LIVE_BALL,
  attackers: 'red',
  defenders: 'blue',
  decisionWindowMs: MATCH1_SETTINGS.decisionWindowMs,
  stopShot: STOP_SHOT,
  flagUpAt: FLAG_UP_AT,
  whistleAt: WHISTLE_AT,
  goalShot: GOAL_SHOT,
  goalAt: GOAL_AT,
};

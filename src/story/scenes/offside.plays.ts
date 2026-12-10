/**
 * The offside demonstrations and practice examples, as stored positions.
 *
 * Coordinates are metres on Blue's half of the field:
 *   a = distance from the halfway line toward Blue's goal (the goal line is at 52.5)
 *   l = across the field (touchlines at −34 and 34)
 *
 * Every player has four positions: before the pass (pre), AT THE PASS (pass),
 * when the ball arrives (recv) and at the end (end). The animation moves through
 * these, and the call is made ONLY from the positions at the pass, never from
 * where the receiver ends up.
 */

export type P = [number, number];
export interface Track {
  pre: P;
  pass: P;
  recv: P;
  end: P;
}

export interface Play {
  id: string;
  passer: Track;
  receiver: Track;
  goalkeeper: Track;
  /** Blue outfield players. Which one is the second-last opponent is worked out, not stored. */
  defenders: Track[];
  /** Ball position at the moment of the pass, when it reaches the receiver, and at the end. */
  ball: { pass: P; recv: P; end: P };
}

/** Times within a play, in milliseconds. */
export const PLAY_TIMES = {
  pass: 900, // the passer's foot meets the ball
  recv: 2100, // the ball reaches the receiver
  end: 2800, // the receiver has played it on
};

export const GOAL_LINE = 52.5;

/* ---------- the call, from the positions at the pass ---------- */

export interface OffsideCall {
  offside: boolean;
  /** Where the offside line is (a), and what set it. */
  line: number;
  lineBy: 'defender' | 'ball';
  /** Index into play.defenders of the second-last opponent, or −1 if it's the goalkeeper. */
  secondLastIndex: number;
  secondLastA: number;
  receiverA: number;
  ballA: number;
  level: boolean;
  behindBall: boolean;
}

export function offsideCall(play: Play): OffsideCall {
  const blue = [
    { i: -1, a: play.goalkeeper.pass[0] },
    ...play.defenders.map((d, i) => ({ i, a: d.pass[0] })),
  ].sort((x, y) => y.a - x.a); // nearest the goal first
  const secondLast = blue[1];
  const ballA = play.ball.pass[0];
  const receiverA = play.receiver.pass[0];
  const lineBy = ballA > secondLast.a ? 'ball' : 'defender';
  const line = Math.max(secondLast.a, ballA);
  const inOpponentsHalf = receiverA > 0;
  // Every example ends with the receiver playing the ball, so they're always involved.
  return {
    offside: inOpponentsHalf && receiverA > line,
    line,
    lineBy,
    secondLastIndex: secondLast.i,
    secondLastA: secondLast.a,
    receiverA,
    ballA,
    level: receiverA === secondLast.a,
    behindBall: receiverA <= ballA,
  };
}

/* ---------- tutorial demonstrations ---------- */

const GK: Track = { pre: [50, 0], pass: [50, 0.5], recv: [49, 2], end: [48.5, 3] };
const MIDFIELDER: Track = { pre: [21, -4], pass: [22, -5.5], recv: [23, -7.5], end: [23.5, -8.5] };

/** Demo 1: the receiver is beyond the line when the ball is played → offside. */
export const DEMO_OFFSIDE: Play = {
  id: 'demo-offside',
  passer: { pre: [16.5, -14], pass: [18.5, -13], recv: [19.5, -12.5], end: [20, -12] },
  receiver: { pre: [35, 10], pass: [36.5, 9], recv: [41, 6.5], end: [43.5, 5.5] },
  goalkeeper: GK,
  defenders: [{ pre: [30.5, 3], pass: [31, 2.5], recv: [33, 3.5], end: [34.5, 4.5] }, MIDFIELDER],
  ball: { pass: [19.3, -12.4], recv: [40.6, 6.4], end: [44.6, 5.2] },
};

/** Demo 2: the receiver is behind the line at the pass, then runs beyond it → onside. */
export const DEMO_ONSIDE: Play = {
  id: 'demo-onside',
  passer: { pre: [16.5, -14], pass: [18.5, -13], recv: [19.5, -12.5], end: [20, -12] },
  receiver: { pre: [26.5, 10], pass: [29, 9], recv: [40, 6.5], end: [42.5, 5.5] },
  goalkeeper: GK,
  defenders: [{ pre: [30.5, 3], pass: [31, 2.5], recv: [33, 3.5], end: [34.5, 4.5] }, MIDFIELDER],
  ball: { pass: [19.3, -12.4], recv: [39.6, 6.4], end: [43.6, 5.2] },
};

/* ---------- practice examples ---------- */

export interface PracticeExample {
  play: Play;
  /** Short explanation shown after the player's call. */
  explain: string;
}

export const PRACTICE: PracticeExample[] = [
  {
    // clearly offside
    play: {
      id: 'practice-1',
      passer: { pre: [13.5, 7], pass: [16, 5.5], recv: [17, 5], end: [17.5, 4.5] },
      receiver: { pre: [36, -10], pass: [37.5, -9], recv: [42, -6.5], end: [44.5, -5] },
      goalkeeper: { pre: [50, 0], pass: [50, -0.5], recv: [48.8, -2], end: [48.2, -3] },
      defenders: [
        { pre: [32, -1], pass: [32.5, -2], recv: [34, -3.5], end: [35.5, -4] },
        { pre: [18, 1], pass: [19, 2], recv: [20, 1], end: [20.5, 0] },
      ],
      ball: { pass: [16.8, 5], recv: [41.6, -6.3], end: [45.6, -4.6] },
    },
    explain: 'At the pass, the receiver was beyond the second-last opponent and the ball, then played the ball. Raise the flag.',
  },
  {
    // onside at the pass, then runs beyond the defenders
    play: {
      id: 'practice-2',
      passer: { pre: [19, -16], pass: [21.5, -14.5], recv: [22.5, -14], end: [23, -13.5] },
      receiver: { pre: [25.5, 5], pass: [28.5, 3.5], recv: [41, 0.5], end: [43.5, 0] },
      goalkeeper: { pre: [50, 1], pass: [50, 0.5], recv: [49, 0.5], end: [48.5, 0.5] },
      defenders: [
        { pre: [31, 1.5], pass: [31.5, 1.5], recv: [33.5, 1], end: [35, 1] },
        { pre: [24, -9], pass: [25, -10], recv: [26, -11], end: [26.5, -11.5] },
      ],
      ball: { pass: [22.3, -14], recv: [40.6, 0.4], end: [44.6, 0] },
    },
    explain: 'At the pass, the receiver was behind the second-last opponent. Running past the defenders afterward is allowed. Keep the flag down.',
  },
  {
    // level with the second-last opponent
    play: {
      id: 'practice-3',
      passer: { pre: [17, 12], pass: [19.5, 10.5], recv: [20.5, 10], end: [21, 9.5] },
      receiver: { pre: [31, -13], pass: [33, -12], recv: [41, -9], end: [43.5, -8] },
      goalkeeper: { pre: [50, 0], pass: [50, -0.5], recv: [48.8, -2.5], end: [48.2, -3.5] },
      defenders: [
        { pre: [33, -2], pass: [33, -2], recv: [34.5, -4], end: [36, -5] },
        { pre: [22, 4], pass: [23, 5], recv: [24, 4], end: [24.5, 3] },
      ],
      ball: { pass: [20.3, 10], recv: [40.6, -8.8], end: [44.6, -7.6] },
    },
    explain: 'At the pass, the receiver was exactly level with the second-last opponent. Level is onside. Keep the flag down.',
  },
  {
    // behind the ball, though beyond the second-last opponent
    play: {
      id: 'practice-4',
      passer: { pre: [38.5, -17], pass: [41, -15.5], recv: [41.5, -15], end: [41.5, -14.5] },
      receiver: { pre: [37, 8], pass: [38.5, 6.5], recv: [38.5, 4.5], end: [40.5, 3.5] },
      goalkeeper: { pre: [50, -3], pass: [50, -3.5], recv: [49.5, -2], end: [49, -1] },
      defenders: [
        { pre: [34, -4], pass: [34, -5], recv: [35, -2], end: [36, -0.5] },
        { pre: [29, -12], pass: [30, -12.5], recv: [31, -12], end: [31.5, -11.5] },
      ],
      ball: { pass: [41.6, -14.8], recv: [38.9, 4.2], end: [41.6, 3.1] },
    },
    explain: 'The ball was nearer the goal than the second-last opponent, so the ball set the line. At the pass, the receiver was behind the ball. Keep the flag down.',
  },
];

/** For "Good to know": the receiver exactly level with the second-last opponent at the pass. */
export const DEMO_LEVEL: Play = {
  ...DEMO_ONSIDE,
  id: 'demo-level',
  receiver: { pre: [29, 10], pass: [31, 9], recv: [40, 6.5], end: [42.5, 5.5] },
};

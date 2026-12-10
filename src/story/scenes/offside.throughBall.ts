/**
 * The guided explanation's plays (blue attacks, red defends), drawn on the same
 * field as practice. Coordinates are metres on red's half:
 *   a = distance from the halfway line toward red's goal (goal line at 52.5)
 *   l = across the field
 *
 * Each mover has three stored positions: at the start, AT THE PASS, and when the
 * ball is received. The line is judged only from the positions at the pass.
 */
import type { P } from './offside.plays';

export interface Mover {
  start: P;
  pass: P;
  recv: P;
}

export interface GuidedPlay {
  id: 'offside' | 'onside' | 'ball';
  /** Story times (ms) of the pass and the reception; playback slows and holds around them. */
  times: { pass: number; recv: number };
  passer: Mover;
  receiver: Mover;
  defender: Mover; // the red outfield defender: the second-last opponent
  keeper: Mover; // red goalkeeper, closest to the goal
  /** Where the ball is at the pass and when it's received. */
  ball: { pass: P; recv: P };
  /** true: the passer dribbles the ball up to the pass; false: the ball waits for the passer. */
  dribble: boolean;
}

const THROUGH = { pass: 1500, recv: 2800 };
const passer: Mover = { start: [19, -12], pass: [23, -10], recv: [24.5, -9.4] };
const defender: Mover = { start: [33, 1], pass: [33, 1], recv: [35, 2.6] };
const keeper: Mover = { start: [50, 0], pass: [50, 0.4], recv: [49.2, 1.6] };
const throughBall = { pass: [23.9, -9.6] as P, recv: [42.6, 2.8] as P };

export const GUIDED: Record<'offside' | 'onside' | 'ball', GuidedPlay> = {
  // the receiver has already run beyond the defender when the ball is played
  offside: {
    id: 'offside', times: THROUGH, passer, defender, keeper, ball: throughBall, dribble: false,
    receiver: { start: [31.5, 8], pass: [37, 6.5], recv: [42, 3.1] },
  },
  // the receiver waits behind the defender, then runs past once the ball is played
  onside: {
    id: 'onside', times: THROUGH, passer, defender, keeper, ball: throughBall, dribble: false,
    receiver: { start: [24.5, 8.5], pass: [29.5, 7], recv: [42, 3.1] },
  },
  // the passer dribbles past the defender, then passes back across: the ball sets the line
  ball: {
    id: 'ball', times: { pass: 3000, recv: 4200 }, dribble: true,
    passer: { start: [27, -12], pass: [44, -11], recv: [44.6, -10.6] },
    defender: { start: [33, -1], pass: [34, -3], recv: [35.5, -1.5] },
    keeper: { start: [50, 0], pass: [50, -2.4], recv: [49.4, -1] },
    receiver: { start: [33.5, 10], pass: [39, 7.5], recv: [39.3, 5.2] },
    ball: { pass: [44.8, -10.6], recv: [39.8, 4.8] },
  },
};

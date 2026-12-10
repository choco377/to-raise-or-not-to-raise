/**
 * The guided explanation's two through balls (blue attacks, red defends).
 *
 * Coordinates are metres on a small section of the field:
 *   a = distance toward the goal (the goal and goalkeeper are off the diagram, past a = 30)
 *   l = across the field
 *
 * Both examples share the passer, the pass, the defender and where the ball is
 * received. Only the timing of the receiver's run changes. Each mover has three
 * stored positions: at the start, AT THE PASS, and when the ball is received.
 */
import type { P } from './offside.plays';

export interface Mover {
  start: P;
  pass: P;
  recv: P;
}

export interface ThroughBall {
  id: 'offside' | 'onside';
  passer: Mover;
  receiver: Mover;
  defender: Mover;
  /** The ball sits at `pass` until it's played, then travels to `recv`. */
  ball: { pass: P; recv: P };
}

/** Story times in milliseconds (the playback slows down and holds around these). */
export const TB_TIMES = { pass: 1500, recv: 2800 };

export const FIELD = { a0: 0, a1: 30, l: 13 };

const passer: Mover = { start: [4, -6.5], pass: [8, -4.6], recv: [9.6, -4] };
const defender: Mover = { start: [17.5, 1], pass: [17.5, 1], recv: [19.6, 2.4] };
const ball = { pass: [8.9, -4.2] as P, recv: [24.9, 3.1] as P };

export const THROUGH_BALLS: Record<'offside' | 'onside', ThroughBall> = {
  // the receiver has already run beyond the defender when the ball is played
  offside: { id: 'offside', passer, defender, ball, receiver: { start: [15.5, 7.5], pass: [21, 6], recv: [24.3, 3.4] } },
  // the receiver waits behind the defender, then runs past once the ball is played
  onside: { id: 'onside', passer, defender, ball, receiver: { start: [9.5, 8], pass: [14.5, 6.5], recv: [24.3, 3.4] } },
};

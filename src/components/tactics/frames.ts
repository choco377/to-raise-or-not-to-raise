import type { P, Play } from '../../story/scenes/offside.plays';
import { PLAY_TIMES, offsideCall } from '../../story/scenes/offside.plays';
import type { GuidedPlay } from '../../story/scenes/offside.throughBall';
import { guidedBallAt, moverAt } from './guidedPlayback';
import { ballAt, trackAt } from './playback';

/**
 * Everything the board needs to draw one moment of a play. Both the guided
 * explanation and practice turn their stored positions into a frame, so they
 * are drawn by exactly the same board.
 */
export interface BoardFrame {
  passer: P;
  receiver: P;
  keeper: P;
  defenders: P[];
  ball: P;
  /** Index into defenders of the second-last opponent, or −1 if it's the keeper. */
  secondLastIndex: number;
  /** The reference line (toward the goal = larger a): up to the pass it follows the
      players and ball; from the pass on it stays where it was at the pass. */
  lineA: number;
  lineBy: 'defender' | 'ball';
  secondLastLineA: number;
  /** Strength of the soft glow around the ball at the moment of the pass (0–1). */
  kick: number;
  receiverAtPass: P;
  ballAtPass: P;
  passed: boolean;
}

/** Glow: on just as the foot meets the ball, fading soon after. */
const glow = (sincePass: number, fade: number) => (sincePass < -40 ? 0 : sincePass <= 0 ? 1 : Math.max(0, 1 - sincePass / fade));

function line(secondLastA: number, ballA: number) {
  return ballA > secondLastA
    ? { lineA: ballA, lineBy: 'ball' as const, secondLastLineA: secondLastA }
    : { lineA: secondLastA, lineBy: 'defender' as const, secondLastLineA: secondLastA };
}

/** A practice play at play time t. */
export function frameFromPlay(play: Play, t: number): BoardFrame {
  const call = offsideCall(play);
  const tLine = Math.min(t, PLAY_TIMES.pass);
  const secondLastTrack = call.secondLastIndex === -1 ? play.goalkeeper : play.defenders[call.secondLastIndex];
  return {
    passer: trackAt(play.passer, t),
    receiver: trackAt(play.receiver, t),
    keeper: trackAt(play.goalkeeper, t),
    defenders: play.defenders.map((d) => trackAt(d, t)),
    ball: ballAt(play, t),
    secondLastIndex: call.secondLastIndex,
    ...line(trackAt(secondLastTrack, tLine)[0], ballAt(play, tLine)[0]),
    kick: 0, // practice: the ball stays a plain white dot (the glow is only for the guided explanation)
    receiverAtPass: play.receiver.pass,
    ballAtPass: play.ball.pass,
    passed: t > PLAY_TIMES.pass,
  };
}

/** A guided play at story time tau. Its keeper is closest to the goal, so the defender is second-last. */
export function frameFromGuided(gp: GuidedPlay, tau: number): BoardFrame {
  const tLine = Math.min(tau, gp.times.pass);
  return {
    passer: moverAt(gp.passer, tau, gp.times),
    receiver: moverAt(gp.receiver, tau, gp.times),
    keeper: moverAt(gp.keeper, tau, gp.times),
    defenders: [moverAt(gp.defender, tau, gp.times)],
    ball: guidedBallAt(gp, tau),
    secondLastIndex: 0,
    ...line(moverAt(gp.defender, tLine, gp.times)[0], guidedBallAt(gp, tLine)[0]),
    kick: glow(tau - gp.times.pass, 150),
    receiverAtPass: gp.receiver.pass,
    ballAtPass: gp.ball.pass,
    passed: tau > gp.times.pass,
  };
}

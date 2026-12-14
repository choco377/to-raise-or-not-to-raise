import { GOAL_AT, MATCH1, type Incident, type Key, type Mover, type Shot } from '../../story/scenes/match1';

export type V2 = [number, number]; // [x, z] in metres

/**
 * Smooth path through [time, x, z] keyframes (cubic Hermite with time-aware
 * tangents). Exactly on each keyframe at its time; holds still outside them.
 */
export function along(keys: Key[], t: number): V2 {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return [last[1], last[2]];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const k0 = keys[i];
  const k1 = keys[i + 1];
  const h = k1[0] - k0[0];
  const u = (t - k0[0]) / h;
  const same = (a: Key, b: Key) => a[1] === b[1] && a[2] === b[2];
  const slope = (j: number): V2 => {
    if (j <= 0 || j >= keys.length - 1) return [0, 0];
    const a = keys[j - 1];
    const b = keys[j + 1];
    // arriving at (or leaving) a hold: come to rest exactly, with no drift or overshoot
    if (same(a, keys[j]) || same(b, keys[j])) return [0, 0];
    return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])];
  };
  const m0 = slope(i);
  const m1 = slope(i + 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return [
    h00 * k0[1] + h10 * h * m0[0] + h01 * k1[1] + h11 * h * m1[0],
    h00 * k0[2] + h10 * h * m0[1] + h01 * k1[2] + h11 * h * m1[1],
  ];
}

export const moverAt = (m: Mover, t: number) => along(m.keys, t);
const role = (inc: Incident, r: Mover['role']) => inc.movers.find((m) => m.role === r)!;

/* ---------- the live play ---------- */

/** The ball: carried by the passer, played through, then at the receiver's feet. */
export function liveBallAt(t: number, inc: Incident = MATCH1): V2 {
  const { T, ball } = inc;
  if (t <= T.pass) {
    const p = moverAt(role(inc, 'passer'), t);
    return [p[0] + ball.carryOffset[0], p[1] + ball.carryOffset[1]];
  }
  if (t <= T.touch) {
    // a through ball: quick off the foot, slowing a little as it rolls
    const u = (t - T.pass) / (T.touch - T.pass);
    const k = 1 - (1 - u) ** 1.6;
    const [a, b] = [ball.pass, ball.touch];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  // at the receiver's feet, just ahead of them
  const rec = role(inc, 'receiver');
  const r = moverAt(rec, t);
  const r0 = moverAt(rec, T.touch);
  return [r[0] + (ball.touch[0] - r0[0]), r[1] + (ball.touch[1] - r0[1])];
}

/* ---------- a cutscene ---------- */

export const shotBallAt = (shot: Shot, t: number): V2 => along(shot.ball, t);

export function shotBallHeightAt(shot: Shot, t: number): number {
  const hs = shot.ballHeight;
  if (!hs) return 0;
  if (t <= hs[0][0]) return hs[0][1];
  for (let i = 0; i < hs.length - 1; i++) {
    const [t0, h0] = hs[i];
    const [t1, h1] = hs[i + 1];
    if (t <= t1) {
      const u = (t - t0) / (t1 - t0);
      return h0 + (h1 - h0) * (0.5 - Math.cos(Math.PI * u) / 2);
    }
  }
  return hs[hs.length - 1][1];
}

export const goalScoredAt = (t: number) => t >= GOAL_AT;

/* ---------- the offside call, from the WORLD positions at the pass ---------- */

export interface OffsideCall {
  offside: boolean;
  receiverX: number;
  ballX: number;
  secondLastX: number;
  secondLastId: string;
}

export function offsideAtPass(inc: Incident = MATCH1): OffsideCall {
  const t = inc.T.pass;
  // every defender counts, including the goalkeeper
  const defenders = inc.movers.filter((m) => m.team === inc.defenders)
    .map((m) => ({ id: m.id, x: moverAt(m, t)[0] }))
    .sort((a, b) => b.x - a.x); // nearest their goal (x = +52.5) first
  const secondLast = defenders[1];
  const receiverX = moverAt(role(inc, 'receiver'), t)[0];
  const ballX = liveBallAt(t, inc)[0];
  return {
    // the receiver then plays the ball (T.touch), so they are involved
    offside: receiverX > 0 && receiverX > Math.max(ballX, secondLast.x),
    receiverX,
    ballX,
    secondLastX: secondLast.x,
    secondLastId: secondLast.id,
  };
}

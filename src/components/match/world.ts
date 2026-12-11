import { BALL_CARRY_OFFSET, BALL_KEYS, GOAL_LINE, MOVERS, T, type Key, type Mover } from '../../story/scenes/match1';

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
  const slope = (j: number): V2 => {
    if (j <= 0 || j >= keys.length - 1) return [0, 0];
    const a = keys[j - 1];
    const b = keys[j + 1];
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
const byId = (id: string) => MOVERS.find((m) => m.id === id)!;

/** The ball: carried by the passer, then played, received, dribbled and shot. */
export function ballAt(t: number): V2 {
  if (t <= T.pass) {
    const p = moverAt(byId('passer'), t);
    return [p[0] + BALL_CARRY_OFFSET[0], p[1] + BALL_CARRY_OFFSET[1]];
  }
  if (t <= T.touch) {
    // a through ball: quick off the foot, slowing a little as it rolls
    const u = (t - T.pass) / (T.touch - T.pass);
    const k = 1 - (1 - u) ** 1.6;
    const a = BALL_KEYS[0];
    const b = BALL_KEYS[1];
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  if (t <= T.shot) {
    // at the receiver's feet
    const r = moverAt(byId('receiver'), t);
    const u = (t - T.touch) / (T.shot - T.touch);
    const off0: V2 = [BALL_KEYS[1][1] - moverAt(byId('receiver'), T.touch)[0], BALL_KEYS[1][2] - moverAt(byId('receiver'), T.touch)[1]];
    const off1: V2 = [BALL_KEYS[2][1] - moverAt(byId('receiver'), T.shot)[0], BALL_KEYS[2][2] - moverAt(byId('receiver'), T.shot)[1]];
    return [r[0] + off0[0] + (off1[0] - off0[0]) * u, r[1] + off0[1] + (off1[1] - off0[1]) * u];
  }
  const a = BALL_KEYS[2];
  const b = BALL_KEYS[3];
  const u = Math.min(1, (t - T.shot) / (T.goal - T.shot));
  return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

/** The ball's height while shot (a gentle arc into the net); on the ground otherwise. */
export function ballHeightAt(t: number): number {
  if (t <= T.shot || t >= T.goal) return t >= T.goal ? 0.6 : 0;
  const u = (t - T.shot) / (T.goal - T.shot);
  return 1.4 * Math.sin(Math.PI * u * 0.8);
}

/** Has the ball crossed the goal line (between the posts)? */
export const isGoalAt = (t: number) => t >= T.goal && ballAt(t)[0] > GOAL_LINE;

/* ---------- the offside call, from the WORLD positions at the pass ---------- */

export interface OffsideCall {
  offside: boolean;
  receiverX: number;
  ballX: number;
  secondLastX: number;
  secondLastId: string;
}

export function offsideAtPass(): OffsideCall {
  const t = T.pass;
  const blue = MOVERS.filter((m) => m.team === 'blue')
    .map((m) => ({ id: m.id, x: moverAt(m, t)[0] }))
    .sort((a, b) => b.x - a.x); // nearest blue's goal first
  const secondLast = blue[1];
  const receiverX = moverAt(byId('receiver'), t)[0];
  const ballX = ballAt(t)[0];
  const inOpponentsHalf = receiverX > 0;
  return {
    // the receiver then plays the ball (T.touch), so they are involved
    offside: inOpponentsHalf && receiverX > Math.max(ballX, secondLast.x),
    receiverX,
    ballX,
    secondLastX: secondLast.x,
    secondLastId: secondLast.id,
  };
}

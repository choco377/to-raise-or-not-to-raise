import { MOVERS } from '../../story/scenes/match1';
import { ballAt, moverAt } from './world';

/**
 * The assistant referee's eyes: a real perspective camera standing just outside
 * the near touchline at eye level, looking across the pitch.
 *
 * It keeps level with the second-last defender (smooth sideways tracking) and
 * turns its head a little toward the ball, with a very small running bob.
 * No roll, no zoom: the lens never changes during the scene.
 */
export interface CamState {
  x: number; // along the touchline (m)
  z: number; // across: negative = outside the near touchline (m)
  h: number; // eye height (m)
  yaw: number; // radians; + = looking toward blue's goal
}

export interface Lens {
  W: number;
  H: number;
  f: number; // focal length in px
  pitch: number; // radians; + = looking down
}

const EYE = 1.7;
const STAND_Z = -5; // 5 m outside the near touchline: the touchline shows along the bottom of the view
const MAX_YAW = (12 * Math.PI) / 180;

const defender = MOVERS.find((m) => m.role === 'secondLast')!;
const receiver = MOVERS.find((m) => m.role === 'receiver')!;

/** Where the camera is and where it looks, at scene time t. */
export function cameraAt(t: number, reducedMotion: boolean): CamState {
  if (reducedMotion) {
    // no tracking, no bob: one steady view that holds the whole play
    return { x: 33, z: STAND_Z - 3, h: EYE, yaw: (4 * Math.PI) / 180 };
  }
  // keep level with the second-last defender (a short lag reads as running alongside)
  const x = moverAt(defender, t - 220)[0];
  // turn the head gently toward the action: midway between the ball and the runner (slightly lagged)
  const ball = ballAt(t - 300);
  const runner = moverAt(receiver, t - 300);
  const aimX = (ball[0] + runner[0]) / 2;
  const yaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, Math.atan2(aimX - x, 18 - STAND_Z)));
  // a very small bob while moving (≈ 2 cm), scaled by how fast the camera travels
  const speed = Math.abs(moverAt(defender, t - 170)[0] - moverAt(defender, t - 270)[0]) * 10; // m/s
  const bob = 0.02 * Math.min(1, speed / 5) * Math.sin((t / 1000) * Math.PI * 2 * 2.6);
  return { x, z: STAND_Z, h: EYE + bob, yaw };
}

/** The lens for a screen size: same field of view through the whole scene. */
export function lensFor(W: number, H: number, reducedMotion: boolean): Lens {
  const aspect = W / H;
  let hfov = aspect >= 1.3 ? 60 : aspect >= 0.9 ? 62 : 68; // tall screens: a little wider, so the ball, the runner and the defender all stay in view
  if (reducedMotion) hfov += 14; // the steady view is wider, so nothing leaves it
  const f = W / 2 / Math.tan(((hfov / 2) * Math.PI) / 180);
  // tilt so the near touchline (straight ahead) sits near the bottom of the screen
  const target = H * (aspect >= 1 ? 0.84 : 0.54); // wide screens: just above the buttons; tall screens: higher, so the play isn't lost under a huge sky
  const standZ = reducedMotion ? STAND_Z - 3 : STAND_Z;
  const yAt = (p: number) => {
    const y1 = -EYE;
    const z1 = -standZ;
    const y2 = y1 * Math.cos(p) + z1 * Math.sin(p);
    const z2 = z1 * Math.cos(p) - y1 * Math.sin(p);
    return H / 2 - (f * y2) / z2;
  };
  let lo = -0.45;
  let hi = 0.25;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    // looking further down moves the ground up the screen
    if (yAt(mid) > target) lo = mid; // touchline still too low on screen → tilt down more
    else hi = mid;
  }
  return { W, H, f, pitch: (lo + hi) / 2 };
}

/** World point → camera space [right, up, forward]. */
export function toCamera(lens: Lens, cam: CamState, x: number, y: number, z: number): [number, number, number] {
  const dx = x - cam.x;
  const dz = z - cam.z;
  const dy = y - cam.h;
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const x1 = dx * cy - dz * sy;
  const z1 = dx * sy + dz * cy;
  const cp = Math.cos(lens.pitch);
  const sp = Math.sin(lens.pitch);
  return [x1, dy * cp + z1 * sp, z1 * cp - dy * sp];
}

/** Camera space → screen [px, py, depth]. */
export const toScreen = (lens: Lens, c: [number, number, number]): [number, number, number] => [
  lens.W / 2 + (lens.f * c[0]) / c[2],
  lens.H / 2 - (lens.f * c[1]) / c[2],
  c[2],
];

/** Where the (flat) ground meets the sky on screen. */
export const horizonY = (lens: Lens) => lens.H / 2 - lens.f * Math.tan(lens.pitch);

/** World point (x along, y up, z across) → screen [px, py, depth]; depth ≤ 0 means behind the eye. */
export function project(lens: Lens, cam: CamState, x: number, y: number, z: number): [number, number, number] {
  const dx = x - cam.x;
  const dz = z - cam.z;
  const dy = y - cam.h;
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const x1 = dx * cy - dz * sy;
  const z1 = dx * sy + dz * cy;
  const cp = Math.cos(lens.pitch);
  const sp = Math.sin(lens.pitch);
  const y2 = dy * cp + z1 * sp;
  const z2 = z1 * cp - dy * sp;
  return [lens.W / 2 + (lens.f * x1) / z2, lens.H / 2 - (lens.f * y2) / z2, z2];
}

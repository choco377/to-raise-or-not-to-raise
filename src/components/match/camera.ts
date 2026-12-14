import { MATCH1, type Incident, type Shot } from '../../story/scenes/match1';
import { liveBallAt, moverAt } from './world';

/**
 * Cameras for the match. Both are real perspective cameras on the same world.
 *
 *  - LIVE: the assistant referee's eyes, just outside the near touchline at eye level,
 *    looking across the pitch. It keeps in line with the second-last defender (smooth
 *    sideways tracking) and turns the head a little toward the ball, with a very small
 *    running bob. No roll, no zoom: the lens never changes during the live play.
 *  - SHOT: a cutscene camera that stands still and looks at one point.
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
const MAX_YAW_BACK = (20 * Math.PI) / 180; // turning back toward the passer
const MAX_YAW_GOAL = (7 * Math.PI) / 180; // turning toward the goal (so the penalty area and goal stay just out of frame)
const RM = { x: 3, z: STAND_Z - 3 }; // reduced motion: one steady view


const deg = (d: number) => (d * Math.PI) / 180;
const focal = (W: number, hfov: number) => W / 2 / Math.tan(deg(hfov / 2));

/** Where the live camera is and where it looks, at scene time t. */
export function cameraAt(t: number, reducedMotion: boolean, inc: Incident = MATCH1): CamState {
  const defender = inc.movers.find((m) => m.role === 'secondLast')!;
  const receiver = inc.movers.find((m) => m.role === 'receiver')!;
  if (reducedMotion) {
    // no tracking, no bob: one steady, wider view that holds the whole play
    return { x: RM.x, z: RM.z, h: EYE, yaw: 0 };
  }
  // keep in line with the second-last defender (a short lag reads as running alongside)
  const x = moverAt(defender, t - 220)[0];
  // turn the head gently toward the action: midway between the ball and the runner (slightly lagged)
  const ball = liveBallAt(t - 300, inc);
  const runner = moverAt(receiver, t - 300);
  const aimX = (ball[0] + runner[0]) / 2;
  const maxGoal = inc.maxYawGoal !== undefined ? (inc.maxYawGoal * Math.PI) / 180 : MAX_YAW_GOAL;
  const yaw = Math.max(-MAX_YAW_BACK, Math.min(maxGoal, Math.atan2(aimX - x, 14 - STAND_Z)));
  // a very small bob while moving (≈ 2 cm), scaled by how fast the camera travels
  const speed = Math.abs(moverAt(defender, t - 170)[0] - moverAt(defender, t - 270)[0]) * 10; // m/s
  const bob = 0.02 * Math.min(1, speed / 5) * Math.sin((t / 1000) * Math.PI * 2 * 2.6);
  return { x, z: STAND_Z, h: EYE + bob, yaw };
}

/** The live lens for a screen size: the same field of view through the whole live play. */
export function lensFor(W: number, H: number, reducedMotion: boolean): Lens {
  const aspect = W / H;
  // wide enough that the passer, the runner and the defender (close to you) all stay in view;
  // narrow screens look at less of the pitch, so the players stay a readable size
  let hfov = aspect >= 1.3 ? 66 : aspect >= 0.9 ? 60 : 50;
  if (reducedMotion) hfov += aspect >= 1.3 ? 14 : aspect >= 0.9 ? 18 : 24; // the steady view is wider, so nothing leaves it
  const f = focal(W, hfov);
  // tilt so the near touchline (straight ahead) sits near the bottom of the screen
  const target = H * (aspect >= 1 ? 0.84 : 0.6); // wide screens: just above the buttons; tall screens: higher, so the play isn't lost under a huge sky
  const standZ = reducedMotion ? RM.z : STAND_Z;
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

/** A cutscene's still camera and lens: it looks straight at the shot's look point. */
export function shotView(W: number, H: number, shot: Shot): { cam: CamState; lens: Lens } {
  const aspect = W / H;
  const c = aspect < 0.9 && shot.camera.portrait ? shot.camera.portrait : shot.camera;
  const hfov = aspect >= 0.9 && aspect < 1.3 ? c.hfov + 4 : c.hfov;
  const dist = Math.hypot(c.lookX - c.x, c.lookZ - c.z);
  return {
    cam: { x: c.x, z: c.z, h: c.h, yaw: Math.atan2(c.lookX - c.x, c.lookZ - c.z) },
    lens: { W, H, f: focal(W, hfov), pitch: Math.atan2(c.h, dist) },
  };
}

/** Standing still on the touchline after play (the confrontation, the memory's present): eyes level, looking across. */
export function standingLens(W: number, H: number, extraPitch: number): Lens {
  const aspect = W / H;
  const hfov = aspect >= 1.3 ? 66 : aspect >= 0.9 ? 60 : 50;
  const f = focal(W, hfov);
  const horizon = aspect >= 1 ? 0.45 : 0.4; // where the horizon sits on screen (a little above the middle)
  const base = Math.atan(((0.5 - horizon) * H) / f);
  return { W, H, f, pitch: base + extraPitch };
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
export const project = (lens: Lens, cam: CamState, x: number, y: number, z: number) => toScreen(lens, toCamera(lens, cam, x, y, z));

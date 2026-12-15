/**
 * The stick figures' bodies and kits, shared by every scene with players (the warm-up
 * on the field, the match, the cutscenes, the confrontation).
 *
 * Drawn in "figure units": 100 units tall, feet at y 0, hips at y ≈ −48, shoulders at
 * y ≈ −79, head centre at y −93 (the head itself is drawn by the caller). Limbs stay
 * simple ink lines; the clothes are built around the joints, so sleeves follow the upper
 * arms and the shorts follow the thighs as people run, walk and gesture.
 */
export type Pt = [number, number];

export interface Kit {
  shirt: string;
  shorts: string;
}

const INK = '#22301f';
export const SHOULDER_L: Pt = [-6.9, -79];
export const SHOULDER_R: Pt = [6.9, -79];
export const HIP_L: Pt = [-3, -50];
export const HIP_R: Pt = [3, -50];

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const len = (a: Pt) => Math.hypot(a[0], a[1]) || 1;
const unit = (a: Pt): Pt => mul(a, 1 / len(a));
const perp = (a: Pt): Pt => [-a[1], a[0]];
const f = (p: Pt) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

/* ---------- legs and shorts ---------- */

/** One leg: hip → knee → foot (the knee may sit on the straight line for a straight leg). */
export type Leg = [Pt, Pt, Pt];

export function Legs({ legs, kit, limb, fine, trousers }: { legs: [Leg, Leg]; kit: Kit; limb: number; fine: number; trousers?: string }) {
  if (trousers) {
    // a coach: plain trousers and shoes
    return (
      <g>
        {legs.map((l, i) => (
          <g key={i}>
            <path d={`M${f(l[0])} L ${f(l[1])} L ${f(l[2])}`} stroke={INK} strokeWidth={limb + 3.4} fill="none" />
            <path d={`M${f(l[0])} L ${f(l[1])} L ${f(l[2])}`} stroke={trousers} strokeWidth={limb + 1.2} fill="none" />
            <ellipse cx={l[2][0]} cy={l[2][1] - 1} rx="4.2" ry="2.1" fill={INK} stroke="none" />
          </g>
        ))}
      </g>
    );
  }
  // the shorts: a waistband, then an opening around each thigh, following the leg
  const opening = (l: Leg, side: 1 | -1) => {
    const d = unit(sub(l[1], l[0]));
    const n = perp(d);
    const at = add(l[0], mul(d, 13.5));
    const k = n[0] * side >= 0 ? 4.9 : -4.9; // "outer" is away from the other leg
    const inner = add(at, mul(n, -k));
    // the two leg openings never cross over each other in the middle
    inner[0] = side < 0 ? Math.min(inner[0], -0.8) : Math.max(inner[0], 0.8);
    return { outer: add(at, mul(n, k)), inner };
  };
  const L = opening(legs[0], -1);
  const R = opening(legs[1], 1);
  const shorts = `M-8.4 -58 L 8.4 -58 Q 9.6 -54 ${f(R.outer)} L ${f(R.inner)} Q 0 -44 ${f(L.inner)} L ${f(L.outer)} Q -9.6 -54 -8.4 -58 Z`;
  return (
    <g>
      {legs.map((l, i) => (
        // plain stick legs below the shorts, ending in a simple line (no boots)
        <path key={i} d={`M${f(l[0])} L ${f(l[1])} L ${f(l[2])}`} stroke={INK} strokeWidth={limb} fill="none" />
      ))}
      <path d={shorts} fill={kit.shorts} stroke={INK} strokeWidth={fine} strokeLinejoin="round" />
      <path d="M0 -52.5 L 0 -47" stroke={INK} strokeWidth={fine * 0.6} opacity="0.5" fill="none" />
    </g>
  );
}

/* ---------- shirt (or jacket), sleeves and arms ---------- */

/** One arm: elbow and hand (the shoulder is fixed). */
export type Arm = [Pt, Pt];

export function Upper({
  arms,
  kit,
  limb,
  fine,
  back,
  number,
  coach,
}: {
  arms: [Arm, Arm];
  kit: Kit;
  limb: number;
  fine: number;
  back?: boolean;
  number?: string | null;
  coach?: boolean;
}) {
  const shoulders: [Pt, Pt] = [SHOULDER_L, SHOULDER_R];
  const neck = back ? 'Q 0 -81.6' : 'Q 0 -79';
  const hem = coach ? -49.5 : -56.5;
  const w = coach ? 8.6 : 7.1; // half-width at the hem
  // an athletic T-shirt: straight sides, squarer shoulders, a small taper
  const torso = `M-3.4 -82.6 ${neck} 3.4 -82.6 L 7.3 -81.3 Q 8.3 -80.9 8.3 -79.6 L ${w} ${hem} L ${-w} ${hem} L -8.3 -79.6 Q -8.3 -80.9 -7.3 -81.3 Z`;
  const sleeves = arms.map(([e, h], i) => {
    const s = shoulders[i];
    const u = unit(sub(e, s));
    const n = perp(u);
    if (coach) {
      // long sleeves, all the way to the wrist
      return { path: `M${f(s)} L ${f(e)} L ${f(h)}`, from: h, long: true, n };
    }
    const ls = Math.min(len(sub(e, s)) * 0.55, 8.5);
    const end = add(s, mul(u, ls));
    const p1 = add(s, mul(n, 3.4));
    const p2 = add(end, mul(n, 2.8));
    const p3 = add(end, mul(n, -2.8));
    const p4 = add(s, mul(n, -3.4));
    return { path: `M${f(p1)} L ${f(p2)} Q ${f(add(end, mul(u, 0.9)))} ${f(p3)} L ${f(p4)} Z`, from: end, long: false, n };
  });
  return (
    <g>
      {/* sleeves sit under the body of the shirt at the shoulder */}
      {sleeves.map((sl, i) =>
        sl.long ? (
          <g key={i}>
            <path d={sl.path} stroke={INK} strokeWidth={limb + 4.2} fill="none" />
            <path d={sl.path} stroke={kit.shirt} strokeWidth={limb + 1.8} fill="none" />
          </g>
        ) : (
          <path key={i} d={sl.path} fill={kit.shirt} stroke={INK} strokeWidth={fine} strokeLinejoin="round" />
        ),
      )}
      <path d={torso} fill={kit.shirt} stroke={INK} strokeWidth={fine} strokeLinejoin="round" />
      {/* a couple of soft folds */}
      <path d="M-6.1 -60 q 1.2 0.8 2.6 0.4 M 3.7 -60.2 q 1.2 0.7 2.4 0.1" stroke={INK} strokeWidth={fine * 0.55} opacity="0.4" fill="none" />
      {coach && <path d="M0 -79.4 L 0 -50" stroke={INK} strokeWidth={fine * 0.7} opacity="0.55" fill="none" />}
      {number && (
        // a plain, bold sans-serif number in white with a thin black outline: centred on the back
        // (the shirt runs from the neck at −82.6 to the hem at −56.5), smaller on the chest
        <text
          className="jersey-number"
          x="0"
          y={back ? -69 : -70}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={back ? (number.length > 1 ? 12.5 : 15) : number.length > 1 ? 8 : 9.5}
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="700"
          fill="#ffffff"
          stroke={INK}
          strokeWidth={fine * 0.75}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {number}
        </text>
      )}
      {/* forearms (and hands) from the end of each sleeve */}
      {sleeves.map((sl, i) => {
        const [e, h] = arms[i];
        if (sl.long) return <circle key={i} cx={h[0]} cy={h[1]} r={limb * 0.55} fill={INK} stroke="none" />;
        return <path key={i} d={`M${f(sl.from)} L ${f(e)} L ${f(h)}`} stroke={INK} strokeWidth={limb} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </g>
  );
}

/** Kits for each side. */
export const KITS: Record<string, Kit> = {
  red: { shirt: '#d9534f', shorts: '#fbf7ee' },
  blue: { shirt: '#4a7fd4', shorts: '#23407a' },
  keeper: { shirt: '#2f5fae', shorts: '#22301f' },
  keeperRed: { shirt: '#e0a526', shorts: '#22301f' }, // Red's goalkeeper: a different colour from both teams
  referee: { shirt: '#2b2e35', shorts: '#2b2e35' },
};

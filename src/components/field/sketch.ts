/* Small helpers for the hand-drawn field scenery. Everything is seeded, so it
   looks the same on every visit. Shapes are wobbly by construction (no SVG
   filters), which keeps very wide drawings cheap for the browser to paint. */

export type Pt = [number, number];

/** Seeded random numbers in [0, 1). */
export function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

/** A little V-shaped grass tuft at (x, y), `size` tall. */
export const tuft = (x: number, y: number, size: number) =>
  `M${f(x - size * 0.45)} ${f(y - size * 0.7)} L ${f(x)} ${f(y)} L ${f(x + size * 0.1)} ${f(y - size)} M ${f(x)} ${f(y)} L ${f(x + size * 0.5)} ${f(y - size * 0.65)}`;

/** A smooth curve through the points (Catmull-Rom turned into cubic Béziers). */
export function smoothPath(pts: Pt[]) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** A closed, bumpy line of tree tops between x0 and x1, standing on `base`. */
export function treeLine(x0: number, x1: number, base: number, minTop: number, maxTop: number, bump: [number, number], seed: number) {
  const rand = seeded(seed);
  let d = `M${f(x0)} ${f(base)} L ${f(x0)} ${f(minTop + (maxTop - minTop) * 0.6)}`;
  for (let x = x0; x < x1; ) {
    const w = Math.min(bump[0] + rand() * (bump[1] - bump[0]), x1 - x);
    const top = minTop + rand() * (maxTop - minTop);
    const next = minTop + (maxTop - minTop) * (0.55 + rand() * 0.45);
    d += ` C ${f(x + w * 0.08)} ${f(top)}, ${f(x + w * 0.92)} ${f(top)}, ${f(x + w)} ${f(next)}`;
    x += w;
  }
  return `${d} L ${f(x1)} ${f(base)} Z`;
}

/** A hand-drawn band between two heights (e.g. a painted line), with slightly uneven edges. */
export function wobblyBand(x0: number, x1: number, top: number, bottom: number, seed: number, step = 60, amp = 2.5) {
  const rand = seeded(seed);
  const upper: Pt[] = [];
  const lower: Pt[] = [];
  for (let x = x0; x <= x1; x += step) {
    upper.push([x, top + (rand() - 0.5) * 2 * amp]);
    lower.push([x, bottom + (rand() - 0.5) * 2 * amp]);
  }
  const back = lower.reverse();
  return `${smoothPath(upper)} L ${f(back[0][0])} ${f(back[0][1])} ${smoothPath(back).slice(smoothPath(back).indexOf('C') - 1)} Z`;
}

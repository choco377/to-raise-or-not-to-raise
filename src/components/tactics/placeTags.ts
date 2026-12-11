/**
 * Places the board's name tags so they don't cover each other or the players.
 * Each tag tries its preferred sides in order (keeping last frame's side while
 * it still fits, so tags don't flicker as players move) and takes the first
 * spot that overlaps nothing; if none is free, the least-covered spot wins.
 * Everything is in pixels of the board.
 */
export type Side = 'above' | 'below' | 'right' | 'left' | 'above-right' | 'above-left' | 'below-right' | 'below-left';

export interface TagSpec {
  key: string;
  text: string;
  cls: string;
  x: number;
  y: number;
  /** Radius of what the tag points at (0 for a point). */
  r: number;
  prefer: Side[];
  /** Always show (even if it has to touch another label). */
  keep?: boolean;
}

export interface PlacedTag extends TagSpec {
  left: number;
  top: number;
  side: Side;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Circle {
  x: number;
  y: number;
  r: number;
}

const ALL: Side[] = ['above', 'below', 'right', 'left', 'above-right', 'above-left', 'below-right', 'below-left'];
const GAP = 5;
const EDGE = 3;

let canvas: HTMLCanvasElement | null = null;
/** Width of a tag's text in the hand-drawn font, in px. */
export function textWidth(text: string, fontPx: number, marker = false) {
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return text.length * fontPx * 0.5;
  ctx.font = marker ? `${fontPx}px "Permanent Marker", sans-serif` : `${fontPx}px "Patrick Hand", "Comic Sans MS", sans-serif`;
  return ctx.measureText(text).width;
}

const overlapRR = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const overlapRC = (a: Rect, c: Circle) => overlapRR(a, { x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 });

function rectFor(s: TagSpec, side: Side, w: number, h: number, W: number, H: number): Rect {
  const d = s.r + GAP;
  let x = s.x - w / 2;
  let y = s.y - h / 2;
  if (side.startsWith('above')) y = s.y - d - h;
  if (side.startsWith('below')) y = s.y + d;
  if (side === 'right') x = s.x + d;
  if (side === 'left') x = s.x - d - w;
  if (side.endsWith('-right')) x = s.x + s.r * 0.3;
  if (side.endsWith('-left')) x = s.x - s.r * 0.3 - w;
  return { x: Math.min(Math.max(EDGE, x), W - w - EDGE), y: Math.min(Math.max(EDGE, y), H - h - EDGE), w, h };
}

export function placeTags(
  specs: TagSpec[],
  obstacles: Circle[],
  W: number,
  H: number,
  fontPx: number,
  memory: Map<string, Side>,
  /** Spaces already taken (e.g. the goal and direction labels). */
  reserved: Rect[] = [],
): PlacedTag[] {
  const placed: Rect[] = [...reserved];
  const out: PlacedTag[] = [];
  const h = Math.round(fontPx * 1.4 + 6);
  for (const s of specs) {
    const w = Math.ceil(textWidth(s.text, fontPx, s.cls.includes('chalk')) + fontPx + 6);
    const remembered = memory.get(s.key);
    const order = [...(remembered ? [remembered] : []), ...s.prefer, ...ALL].filter((v, i, arr) => arr.indexOf(v) === i);
    let best: { side: Side; rect: Rect; cost: number; onTags: number } | null = null;
    for (const side of order) {
      const rect = rectFor(s, side, w, h, W, H);
      let onTags = 0;
      for (const p of placed) onTags += overlapRR(rect, p);
      let cost = onTags * 3;
      for (const c of obstacles) cost += overlapRC(rect, c);
      if (!best || cost < best.cost) best = { side, rect, cost, onTags };
      if (cost === 0) break;
    }
    if (!best) continue;
    // on a crowded (small) board, leave a label out rather than stack it on another one
    if (best.onTags > 0 && !s.keep) continue;
    memory.set(s.key, best.side);
    placed.push(best.rect);
    out.push({ ...s, left: best.rect.x, top: best.rect.y, side: best.side });
  }
  return out;
}

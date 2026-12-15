/**
 * Comic-style speech bubbles: a clean, hand-drawn oval with a slender, tapering tail
 * pointing at whoever is talking. Drawn in SVG around the measured text, so each bubble
 * is sized to its words and the text sits centred on the oval. Anger is carried by the
 * lettering (size, weight, capitals), never by a jagged shape.
 */
import { useMemo, type CSSProperties } from 'react';
import './SpeechBubble.css';

export type BubbleStyle = 'shout' | 'loud' | 'normal';

/**
 * Size of the oval around a block of text (px): big enough that the text's corners sit
 * comfortably inside the curve, never stretched much wider than tall (short lines come
 * out nearly round, longer ones as a wider oval).
 */
export function bubbleSize(textW: number, textH: number, _style?: BubbleStyle) {
  let w = textW * 1.26 + 40;
  let h = textH * 1.32 + 34;
  if (w / h > 2.3) h = w / 2.3;
  if (h > w) w = h;
  return { w, h };
}

/** A small, repeatable random sequence (so a bubble keeps its shape from frame to frame). */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const seedOf = (key: string) => [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const f = (n: number) => n.toFixed(1);

/** The outline of the bubble body: an oval drawn by hand (a smooth closed curve through very slightly uneven points). */
function bodyPath(w: number, h: number, seed: number) {
  const r = rng(seed);
  const cx = w / 2;
  const cy = h / 2;
  const n = 12;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - r() * 0.018;
    pts.push([cx + Math.cos(a) * (w / 2 - 3) * k, cy + Math.sin(a) * (h / 2 - 3) * k]);
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

/** A slender, curved tail tapering from the bubble to a point toward the speaker (local px), at most `max` long. */
function tailPath(w: number, h: number, to: [number, number], max: number) {
  const cx = w / 2;
  const cy = h / 2;
  const dx = to[0] - cx;
  const dy = to[1] - cy;
  const ang = Math.atan2(dy, dx);
  // distance from the centre to the outline in this direction (exact, for an ellipse)
  const ra = w / 2 - 3;
  const rb = h / 2 - 3;
  const edge = (1 / Math.sqrt((Math.cos(ang) / ra) ** 2 + (Math.sin(ang) / rb) ** 2)) * 0.98;
  const dist = Math.hypot(dx, dy);
  const reach = Math.max(10, Math.min(max, dist - edge));
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const base = Math.max(3, Math.min(w, h) * 0.07); // half the width where it meets the bubble: slender
  // base: two points just inside the body's edge, so the outline joins without a seam
  const bx = cx + ux * (edge - 4);
  const by = cy + uy * (edge - 4);
  const px = -uy;
  const py = ux;
  const a1 = [bx + px * base, by + py * base];
  const a2 = [bx - px * base, by - py * base];
  const tip = [cx + ux * (edge + reach), cy + uy * (edge + reach)];
  // bend the tail sideways a little, like a drawn comic tail
  const bend = reach * 0.22;
  const m1 = [(a1[0] + tip[0]) / 2 + px * bend, (a1[1] + tip[1]) / 2 + py * bend];
  const m2 = [(a2[0] + tip[0]) / 2 + px * bend * 0.4, (a2[1] + tip[1]) / 2 + py * bend * 0.4];
  return `M${f(a1[0])} ${f(a1[1])} Q ${f(m1[0])} ${f(m1[1])} ${f(tip[0])} ${f(tip[1])} Q ${f(m2[0])} ${f(m2[1])} ${f(a2[0])} ${f(a2[1])} Z`;
}

interface Props {
  text: string;
  style: BubbleStyle;
  seed: number;
  /** Bubble size (from bubbleSize). */
  w: number;
  h: number;
  /** Where the tail points, relative to the bubble's top-left (px). null: no tail. */
  tailTo: [number, number] | null;
  tailMax?: number;
  className?: string;
  styleVars?: CSSProperties;
  /** For measuring: the text block, before the bubble size is known. */
  textRef?: (el: HTMLSpanElement | null) => void;
  dataWho?: string;
  leaving?: boolean;
}

export default function SpeechBubble({ text, style, seed, w, h, tailTo, tailMax = 44, className, styleVars, textRef, dataWho, leaving }: Props) {
  // the outline only changes with the bubble's size (fixed once its text is measured)
  const body = useMemo(() => (w > 0 ? bodyPath(w, h, seed) : ''), [w, h, seed]);
  const tail = w > 0 && tailTo ? tailPath(w, h, tailTo, tailMax) : '';
  return (
    <div className={['speech', `speech--${style}`, className].filter(Boolean).join(' ')} data-who={dataWho} data-style={style} data-leaving={leaving || undefined} style={{ width: w || undefined, height: h || undefined, ...styleVars }} aria-hidden="true">
      {w > 0 && (
        <svg className="speech__shape" width={w} height={h} viewBox={`0 0 ${w} ${h}`} focusable="false">
          {/* outline of the body and tail together, then their fill on top: one joined silhouette */}
          <g fill="none" stroke="#1d1d1b" strokeWidth="4.4" strokeLinejoin="round">
            {tail && <path d={tail} />}
            <path d={body} />
          </g>
          <g fill="#fffdf6" stroke="none">
            {tail && <path d={tail} />}
            <path d={body} />
          </g>
        </svg>
      )}
      <span className="speech__text" ref={textRef}>
        {text}
      </span>
    </div>
  );
}

import { useLayoutEffect, useRef, useState } from 'react';
import { offsideLabels as L } from '../../story/scenes/offside';
import { GOAL_LINE, type P } from '../../story/scenes/offside.plays';
import type { BoardFrame } from './frames';
import { placeTags, type Side, type TagSpec } from './placeTags';
import './TacticsBoard.css';

/**
 * The field used by both the guided explanation and practice: the end of red's
 * half where the plays happen (from just past midfield to red's goal), with blue
 * attackers, red defenders and a red goalkeeper ("GK"). Wide screens: blue attacks
 * to the right. Tall screens: blue attacks up the screen.
 *
 * The attacking direction and the goal are named in a strip above the field, so
 * they never cover the drawing. Other labels are HTML placed over the drawing
 * where they don't cover each other or the players (see placeTags).
 */
export type Orientation = 'landscape' | 'portrait';
export type LabelId = 'passer' | 'receiver' | 'secondLast';

export interface BoardOverlays {
  labels?: LabelId[];
  /** The reference line: 'show' (dashed) or 'emph' (bold, highlighted). */
  line?: 'show' | 'emph';
  /** When the ball sets the line, also show the second-last opponent's line faintly. */
  ballLine?: boolean;
  /** A ring around the receiver, with a short tag. */
  receiverMark?: { kind: 'offside' | 'onside'; text: string };
  /** After the pass: a faint ring where the receiver was when the ball was played. */
  ghost?: 'offside' | 'onside';
  /** "Moment of the pass" tag at the ball. */
  passTag?: boolean;
  /** Highlight that the receiver and the second-last opponent are exactly level. */
  level?: boolean;
}

const S = 10; // drawing units per metre
const A0 = 10; // the field starts 10 m into red's half...
const A1 = 56; // ...and ends 3.5 m behind the goal line
const LMAX = 26; // 26 m either side of the middle (the penalty area is 20 m)

export function boardSize(o: Orientation) {
  const along = (A1 - A0) * S;
  const across = 2 * LMAX * S;
  return o === 'landscape' ? { w: along, h: across } : { w: across, h: along };
}

function projector(o: Orientation) {
  return ([a, l]: P): P => (o === 'landscape' ? [(a - A0) * S, (l + LMAX) * S] : [(l + LMAX) * S, (A1 - a) * S]);
}

const R_PLAYER = 1.75 * S;
const R_BALL = 0.75 * S;
const R_GLOW = 2.6 * S;

function Arrow({ dir }: { dir: 'right' | 'up' }) {
  return (
    <svg className="pitch__arrow" viewBox="0 0 40 20" aria-hidden="true" style={dir === 'up' ? { transform: 'rotate(-90deg)' } : undefined}>
      <path d="M3 10 L 33 10 M 25 3 L 34 10 L 25 17" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function TacticsBoard({
  frame,
  orientation,
  overlays = {},
  label,
}: {
  frame: BoardFrame;
  orientation: Orientation;
  overlays?: BoardOverlays;
  label: string;
}) {
  const land = orientation === 'landscape';
  const proj = projector(orientation);
  const { w, h } = boardSize(orientation);
  const path = (pts: P[], close = false) => `M${pts.map((p) => proj(p).map((n) => n.toFixed(1)).join(' ')).join(' L ')}${close ? ' Z' : ''}`;
  const arc = (ca: number, cl: number, r: number, from: number, to: number, keep: (p: P) => boolean = () => true) => {
    const pts: P[] = [];
    for (let k = 0; k <= 48; k++) {
      const th = from + ((to - from) * k) / 48;
      const p: P = [ca + r * Math.cos(th), cl + r * Math.sin(th)];
      if (keep(p)) pts.push(p);
    }
    return path(pts);
  };
  const xy = (p: P) => {
    const [x, y] = proj(p);
    return { cx: x, cy: y };
  };

  const { passer, receiver, keeper, defenders, ball, lineA, lineBy, secondLastLineA } = frame;
  const secondLast = frame.secondLastIndex === -1 ? keeper : defenders[frame.secondLastIndex];
  const ballSetsLine = lineBy === 'ball';

  // ---- name tags (HTML), placed in pixels so they never pile up ----
  const boxRef = useRef<HTMLDivElement>(null);
  const memory = useRef(new Map<string, Side>());
  const [px, setPx] = useState<{ W: number; H: number } | null>(null);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setPx({ W: el.clientWidth, H: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tags = (() => {
    if (!px) return [];
    const k = px.W / w;
    const at = (p: P) => {
      const [x, y] = proj(p);
      return { x: x * k, y: y * k };
    };
    const fontPx = Math.min(16.8, Math.max(12.8, 0.022 * Math.min(window.innerWidth, window.innerHeight)));
    const show = new Set(overlays.labels ?? []);
    const specs: TagSpec[] = [];
    const add = (key: string, p: P, text: string, cls: string, r: number, prefer: Side[]) => specs.push({ key, text, cls, ...at(p), r: r * k, prefer });
    if (overlays.receiverMark) {
      const text = show.has('receiver') ? `${L.receiver} · ${overlays.receiverMark.text}` : overlays.receiverMark.text;
      add('mark', receiver, text, `board-tag--${overlays.receiverMark.kind}`, R_PLAYER + 7, ['above', 'below']);
      specs[specs.length - 1].keep = true;
    } else if (show.has('receiver')) add('receiver', receiver, L.receiver, 'board-tag--blue', R_PLAYER, ['above', 'below']);
    if (show.has('secondLast')) add('second', secondLast, L.secondLast, 'board-tag--red', R_PLAYER, ['below', 'above']);
    if (show.has('passer')) add('passer', passer, L.passer, 'board-tag--blue', R_PLAYER, ['above', 'below']);
    if (overlays.line) {
      // at the top end of the line (wide screens) or its left end (tall screens), away from the play
      const end: P = [lineA, -LMAX + 1];
      add('line', end, ballSetsLine ? L.ballLine : L.line, 'board-tag--line', 0, land ? ['right', 'left'] : ['above-right', 'below-right']);
    }
    if (overlays.passTag) add('pass', frame.ballAtPass, L.passMoment, 'board-tag--pass', R_GLOW * 0.6, ['below', 'below-right', 'below-left']);
    const obstacles = [passer, receiver, keeper, ...defenders].map((p) => ({ ...at(p), r: R_PLAYER * k + 2 }));
    obstacles.push({ ...at(ball), r: R_BALL * k + 2 });
    return placeTags(specs, obstacles, px.W, px.H, fontPx, memory.current);
  })();

  // the "level" highlight: a band along the line, from the second-last opponent to the receiver
  const levelBand = (() => {
    if (!overlays.level) return null;
    const [x1, y1] = proj(secondLast);
    const [x2, y2] = proj(receiver);
    const pad = R_PLAYER + 6;
    const x = Math.min(x1, x2) - pad;
    const y = Math.min(y1, y2) - pad;
    return <rect className="board-level" x={x} y={y} width={Math.abs(x2 - x1) + pad * 2} height={Math.abs(y2 - y1) + pad * 2} rx={pad} />;
  })();

  return (
    <div className={`pitch pitch--${orientation}`}>
      {/* the direction of play, in its own space above the field */}
      <div className="pitch__strip" aria-hidden="true">
        {land ? (
          <>
            <span className="pitch__attack">
              {L.attack} <Arrow dir="right" />
            </span>
            <span className="pitch__goal">
              {L.goal} <Arrow dir="right" />
            </span>
          </>
        ) : (
          <span className="pitch__attack">
            <Arrow dir="up" /> {L.attack} toward {L.goal}
          </span>
        )}
      </div>

      <div ref={boxRef} className={`tactics-board tactics-board--${orientation}`} style={{ aspectRatio: `${w} / ${h}` }}>
        <svg className="tactics-board__svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${L.attack} toward ${L.goal}. ${label}`}>
          <defs>
            <radialGradient id="board-felt" cx="50%" cy="45%" r="75%">
              <stop offset="0" stopColor="#3f8a57" />
              <stop offset="1" stopColor="#2c6a43" />
            </radialGradient>
            <pattern id="board-net" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 0 L 8 8 M 8 0 L 0 8" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1" />
            </pattern>
            <radialGradient id="board-glow">
              <stop offset="0" stopColor="#fff1a8" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="#ffe27a" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffe27a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={w} height={h} fill="url(#board-felt)" />

          {/* field markings */}
          <g fill="none" stroke="rgb(255 255 255 / 0.82)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d={path([[A0 - 1, -34], [GOAL_LINE, -34], [GOAL_LINE, 34], [A0 - 1, 34]])} />
            <path d={path([[GOAL_LINE, -20.16], [36, -20.16], [36, 20.16], [GOAL_LINE, 20.16]])} />
            <path d={path([[GOAL_LINE, -9.16], [47, -9.16], [47, 9.16], [GOAL_LINE, 9.16]])} />
            <path d={arc(41.5, 0, 9.15, Math.PI / 2, (3 * Math.PI) / 2, ([a]) => a <= 36)} />
          </g>
          <circle {...xy([41.5, 0])} r="3.5" fill="rgb(255 255 255 / 0.82)" />
          {/* red's goal */}
          <path d={path([[GOAL_LINE, -3.66], [GOAL_LINE + 2.2, -3.66], [GOAL_LINE + 2.2, 3.66], [GOAL_LINE, 3.66]], true)} fill="url(#board-net)" stroke="#fbf8f1" strokeWidth="4" strokeLinejoin="round" />

          {/* the reference line (a teaching guide, not a marking on the field) */}
          {levelBand}
          {overlays.line && overlays.ballLine && ballSetsLine && (
            <path className="board-line board-line--faint" d={path([[secondLastLineA, -LMAX - 1], [secondLastLineA, LMAX + 1]])} />
          )}
          {overlays.line && <path className={`board-line board-line--${overlays.line}`} d={path([[lineA, -LMAX - 1], [lineA, LMAX + 1]])} />}

          {/* where the receiver was at the pass */}
          {overlays.ghost && frame.passed && <circle className={`board-ghost board-ghost--${overlays.ghost}`} {...xy(frame.receiverAtPass)} r={R_PLAYER + 3} />}

          {/* red: outfield defenders and the goalkeeper */}
          {defenders.map((p, i) => (
            <circle key={`d${i}`} className="board-player board-player--red" {...xy(p)} r={R_PLAYER} />
          ))}
          <circle className="board-player board-player--keeper" {...xy(keeper)} r={R_PLAYER} />
          <text className="board-keeper-label" {...(() => { const c = xy(keeper); return { x: c.cx, y: c.cy }; })()} dy="0.36em" textAnchor="middle">
            {L.keeper}
          </text>
          {overlays.level && <circle className="board-ring board-ring--level" {...xy(secondLast)} r={R_PLAYER + 7} />}

          {/* blue: the passer and the receiver */}
          <circle className="board-player board-player--blue" {...xy(passer)} r={R_PLAYER} />
          <circle className="board-player board-player--blue board-player--receiver" {...xy(receiver)} r={R_PLAYER} />
          {overlays.receiverMark && <circle className={`board-ring board-ring--${overlays.receiverMark.kind}`} {...xy(receiver)} r={R_PLAYER + 7} />}

          {/* the ball: a plain white dot, with a soft glow at the moment it's played */}
          {frame.kick > 0 && <circle className="board-glow" {...xy(ball)} r={R_GLOW} fill="url(#board-glow)" opacity={frame.kick} />}
          <circle className="board-ball" {...xy(ball)} r={R_BALL} />
        </svg>

        <div className="tactics-board__tags" aria-hidden="true">
          {tags.map((g) => (
            <span key={g.key} className={`board-tag ${g.cls}`} data-tag={g.key} style={{ left: g.left, top: g.top }}>
              {g.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

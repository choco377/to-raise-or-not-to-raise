import { useLayoutEffect, useRef, useState } from 'react';
import { offsideLabels as L } from '../../story/scenes/offside';
import { GOAL_LINE, PLAY_TIMES, offsideCall, type P, type Play } from '../../story/scenes/offside.plays';
import { ballAt, trackAt } from './playback';
import { placeTags, type Side, type TagSpec } from './placeTags';
import './TacticsBoard.css';

/**
 * A coach's tactics board showing the end of Blue's half where the plays happen
 * (from just past midfield to the goal), with red and blue circles for players.
 * Wide screens: Red attacks to the right. Tall screens: Red attacks up the screen.
 *
 * Labels are HTML (so they stay readable at any size), placed over the drawing
 * where they don't cover each other or the players (see placeTags).
 */
export type Orientation = 'landscape' | 'portrait';
export type LabelId = 'passer' | 'receiver' | 'goalkeeper' | 'secondLast';

export interface BoardOverlays {
  labels?: LabelId[];
  /** The offside line: 'show' (dashed) or 'emph' (bold, highlighted). */
  line?: 'show' | 'emph';
  /** Also mark where the ball and the second-last opponent are, when the ball sets the line. */
  ballLine?: boolean;
  /** A ring around the receiver, with a short tag. */
  receiverMark?: { kind: 'offside' | 'onside'; text: string };
  /** After the pass: a faint ring where the receiver was when the ball was played. */
  ghost?: 'offside' | 'onside';
  /** "Moment of the pass" tag at the ball. */
  passTag?: boolean;
}

const S = 10; // drawing units per metre
const A0 = 10; // the board starts 10 m into Blue's half...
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
const R_BALL = 0.85 * S;

export default function TacticsBoard({
  play,
  t,
  orientation,
  overlays = {},
  label,
}: {
  play: Play;
  t: number;
  orientation: Orientation;
  overlays?: BoardOverlays;
  label: string;
}) {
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

  const call = offsideCall(play);
  const tLine = Math.min(t, PLAY_TIMES.pass);
  const defenderAt = (i: number) => (i === -1 ? trackAt(play.goalkeeper, tLine) : trackAt(play.defenders[i], tLine));
  const secondLastLineA = defenderAt(call.secondLastIndex)[0];
  const ballLineA = ballAt(play, tLine)[0];
  const lineA = Math.max(secondLastLineA, ballLineA);

  const passer = trackAt(play.passer, t);
  const receiver = trackAt(play.receiver, t);
  const keeper = trackAt(play.goalkeeper, t);
  const defenders = play.defenders.map((d) => trackAt(d, t));
  const ball = ballAt(play, t);
  const secondLast = call.secondLastIndex === -1 ? keeper : defenders[call.secondLastIndex];

  const sinceKick = t - PLAY_TIMES.pass;
  const kick = sinceKick >= -60 && sinceKick < 420;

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
    const land = orientation === 'landscape';
    const specs: TagSpec[] = [];
    const add = (key: string, p: P, text: string, cls: string, r: number, prefer: Side[]) => specs.push({ key, text, cls, ...at(p), r: r * k, prefer });
    // fixed things first, then the most important player tags
    add('attack', [17, -23], L.attack, 'board-tag--chalk', 30, land ? ['below', 'above'] : ['right', 'left']);
    add('goal', [GOAL_LINE + 1.1, 0], L.goal, 'board-tag--chalk', 40, land ? ['above-left', 'below-left'] : ['below-right', 'below-left']);
    if (overlays.line) {
      const end: P = [lineA, land ? -LMAX + 1 : LMAX - 1];
      add('line', end, call.lineBy === 'ball' && overlays.ballLine ? L.ballLine : L.line, 'board-tag--line', 0, land ? ['right', 'left'] : ['above-left', 'below-left']);
    }
    if (overlays.receiverMark) {
      const text = show.has('receiver') ? `${L.receiver} · ${overlays.receiverMark.text}` : overlays.receiverMark.text;
      add('mark', receiver, text, `board-tag--${overlays.receiverMark.kind}`, R_PLAYER + 7, ['above', 'below']);
    }
    else if (show.has('receiver')) add('receiver', receiver, L.receiver, 'board-tag--red', R_PLAYER, ['above', 'below']);
    if (show.has('secondLast')) add('second', secondLast, L.secondLast, 'board-tag--blue', R_PLAYER, ['below', 'above']);
    if (show.has('passer')) add('passer', passer, L.passer, 'board-tag--red', R_PLAYER, ['above', 'below']);
    if (overlays.passTag) add('pass', play.ball.pass, L.passMoment, 'board-tag--pass', R_BALL + 4, ['below', 'below-right', 'below-left']);
    if (show.has('goalkeeper')) add('keeper', keeper, L.goalkeeper, 'board-tag--blue', R_PLAYER, ['below', 'above', 'left']);
    const obstacles = [passer, receiver, keeper, ...defenders].map((p) => ({ ...at(p), r: R_PLAYER * k + 2 }));
    obstacles.push({ ...at(ball), r: R_BALL * k + 2 });
    return placeTags(specs, obstacles, px.W, px.H, fontPx, memory.current);
  })();

  return (
    <div ref={boxRef} className={`tactics-board tactics-board--${orientation}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg className="tactics-board__svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        <defs>
          <radialGradient id="board-felt" cx="50%" cy="45%" r="75%">
            <stop offset="0" stopColor="#3f8a57" />
            <stop offset="1" stopColor="#2c6a43" />
          </radialGradient>
          <pattern id="board-net" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 0 L 8 8 M 8 0 L 0 8" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={w} height={h} fill="url(#board-felt)" />

        {/* chalk markings */}
        <g fill="none" stroke="rgb(255 255 255 / 0.82)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d={path([[A0 - 1, -34], [GOAL_LINE, -34], [GOAL_LINE, 34], [A0 - 1, 34]])} />
          <path d={path([[GOAL_LINE, -20.16], [36, -20.16], [36, 20.16], [GOAL_LINE, 20.16]])} />
          <path d={path([[GOAL_LINE, -9.16], [47, -9.16], [47, 9.16], [GOAL_LINE, 9.16]])} />
          <path d={arc(41.5, 0, 9.15, Math.PI / 2, (3 * Math.PI) / 2, ([a]) => a <= 36)} />
        </g>
        <circle cx={proj([41.5, 0])[0]} cy={proj([41.5, 0])[1]} r="3.5" fill="rgb(255 255 255 / 0.82)" />
        {/* Blue's goal */}
        <path d={path([[GOAL_LINE, -3.66], [GOAL_LINE + 2.2, -3.66], [GOAL_LINE + 2.2, 3.66], [GOAL_LINE, 3.66]], true)} fill="url(#board-net)" stroke="#fbf8f1" strokeWidth="4" strokeLinejoin="round" />

        {/* which way Red attacks */}
        <g className="tactics-board__arrow" fill="none" stroke="rgb(255 236 170 / 0.9)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d={path([[12, -23], [22, -23]])} />
          <path d={path([[19, -25.4], [22.4, -23], [19, -20.6]])} />
        </g>

        {/* the offside line(s) */}
        {overlays.line && overlays.ballLine && call.lineBy === 'ball' && (
          <path className="board-line board-line--faint" d={path([[secondLastLineA, -34], [secondLastLineA, 34]])} />
        )}
        {overlays.line && <path className={`board-line board-line--${overlays.line}`} d={path([[lineA, -34], [lineA, 34]])} />}

        {/* where the receiver was at the pass */}
        {overlays.ghost && t > PLAY_TIMES.pass + 80 && (
          <circle
            className={`board-ghost board-ghost--${overlays.ghost}`}
            cx={proj(play.receiver.pass)[0]}
            cy={proj(play.receiver.pass)[1]}
            r={R_PLAYER + 3}
          />
        )}

        {/* players */}
        {[keeper, ...defenders].map((p, i) => (
          <circle
            key={`b${i}`}
            className={`board-player board-player--blue${i === 0 ? ' board-player--keeper' : ''}`}
            cx={proj(p)[0]}
            cy={proj(p)[1]}
            r={R_PLAYER}
          />
        ))}
        <circle className="board-player board-player--red" cx={proj(passer)[0]} cy={proj(passer)[1]} r={R_PLAYER} />
        <circle className="board-player board-player--red" cx={proj(receiver)[0]} cy={proj(receiver)[1]} r={R_PLAYER} />
        {overlays.receiverMark && (
          <circle
            className={`board-ring board-ring--${overlays.receiverMark.kind}`}
            cx={proj(receiver)[0]}
            cy={proj(receiver)[1]}
            r={R_PLAYER + 7}
          />
        )}

        {/* the ball (with a little burst when it's kicked) */}
        {kick && (
          <g className="board-kick" stroke="#fff3c4" strokeWidth="3" strokeLinecap="round">
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const th = (k / 6) * Math.PI * 2 + 0.3;
              const [bx, by] = proj(play.ball.pass);
              return <path key={k} d={`M${bx + Math.cos(th) * 14} ${by + Math.sin(th) * 14} L ${bx + Math.cos(th) * 22} ${by + Math.sin(th) * 22}`} />;
            })}
          </g>
        )}
        <circle className="board-ball" cx={proj(ball)[0]} cy={proj(ball)[1]} r={R_BALL} />
        <circle cx={proj(ball)[0]} cy={proj(ball)[1]} r={R_BALL * 0.38} fill="#1d1d1b" />
      </svg>

      <div className="tactics-board__tags" aria-hidden="true">
        {tags.map((g) => (
          <span key={g.key} className={`board-tag ${g.cls}`} data-tag={g.key} style={{ left: g.left, top: g.top }}>
            {g.text}
          </span>
        ))}
      </div>
    </div>
  );
}

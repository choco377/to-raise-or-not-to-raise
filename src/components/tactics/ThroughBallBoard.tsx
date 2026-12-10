import { useLayoutEffect, useRef, useState } from 'react';
import { tutorial as content } from '../../story/scenes/offside';
import type { P } from '../../story/scenes/offside.plays';
import { FIELD, TB_TIMES, type ThroughBall } from '../../story/scenes/offside.throughBall';
import type { Orientation } from './TacticsBoard';
import { placeTags, type Side, type TagSpec } from './placeTags';
import { ballAt, moverAt } from './throughBallPlayback';
import './TacticsBoard.css';

/**
 * The simple board for the guided explanation: one red defender, a blue passer
 * and receiver, a white ball, a dashed line through the defender, and an arrow
 * for the attacking direction. Wide screens: blue attacks to the right; tall
 * screens: up the screen. The goal and goalkeeper are off the board.
 */
const S = 20; // drawing units per metre
const M = 1.5; // margin, metres
const R_PLAYER = 1.3 * S;
const R_BALL = 0.5 * S;

export function throughBallSize(o: Orientation) {
  const along = (FIELD.a1 - FIELD.a0 + 2 * M) * S;
  const across = (2 * FIELD.l + 2 * M) * S;
  return o === 'landscape' ? { w: along, h: across } : { w: across, h: along };
}

export default function ThroughBallBoard({
  tb,
  tau,
  orientation,
  highlight,
  showTags,
  label,
}: {
  tb: ThroughBall;
  tau: number;
  orientation: Orientation;
  /** Ring around the receiver (from the passing moment on). */
  highlight?: 'offside' | 'onside';
  /** Name the three players (the opening view only). */
  showTags?: boolean;
  label: string;
}) {
  const land = orientation === 'landscape';
  const { w, h } = throughBallSize(orientation);
  const proj = ([a, l]: P): P => (land ? [(a - FIELD.a0 + M) * S, (l + FIELD.l + M) * S] : [(l + FIELD.l + M) * S, (FIELD.a1 - a + M) * S]);
  const path = (pts: P[]) => `M${pts.map((p) => proj(p).map((n) => n.toFixed(1)).join(' ')).join(' L ')}`;

  const passer = moverAt(tb.passer, tau);
  const receiver = moverAt(tb.receiver, tau);
  const defender = moverAt(tb.defender, tau);
  const ball = ballAt(tb, tau);
  const lineA = defender[0];
  const atPass = Math.abs(tau - TB_TIMES.pass) < 1;
  const atTouch = tau >= TB_TIMES.recv - 1;

  // name tags, placed so they don't cover each other or the players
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
    const specs: TagSpec[] = [];
    const add = (key: string, p: P, text: string, cls: string, r: number, prefer: Side[]) => specs.push({ key, text, cls, ...at(p), r: r * k, prefer });
    add('attack', [6, FIELD.l - 2], content.tags.attack, 'board-tag--chalk', 22, land ? ['above'] : ['left', 'right']);
    // on very small boards the longer label wouldn't fit
    add('goal', [FIELD.a1 - 1.2, -FIELD.l + 2.6], px.W < 260 ? content.tags.goalShort : content.tags.goal, 'board-tag--chalk', 10, land ? ['left', 'below-left'] : ['below', 'right']);
    if (showTags) {
      add('defender', defender, content.tags.defender, 'board-tag--red', R_PLAYER, ['above', 'below']);
      add('passer', passer, content.tags.passer, 'board-tag--blue', R_PLAYER, ['above', 'below']);
      add('receiver', receiver, content.tags.receiver, 'board-tag--blue', R_PLAYER, ['below', 'above']);
    }
    const obstacles = [passer, receiver, defender].map((p) => ({ ...at(p), r: R_PLAYER * k + 2 }));
    obstacles.push({ ...at(ball), r: R_BALL * k + 2 });
    return placeTags(specs, obstacles, px.W, px.H, fontPx, memory.current);
  })();

  const burst = (p: P, key: string) => {
    const [bx, by] = proj(p);
    return (
      <g key={key} className="board-kick" stroke="#fff3c4" strokeWidth="4" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5].map((n) => {
          const th = (n / 6) * Math.PI * 2 + 0.3;
          return <path key={n} d={`M${bx + Math.cos(th) * 18} ${by + Math.sin(th) * 18} L ${bx + Math.cos(th) * 28} ${by + Math.sin(th) * 28}`} />;
        })}
      </g>
    );
  };

  return (
    <div ref={boxRef} className={`tactics-board through-board tactics-board--${orientation}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg className="tactics-board__svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        <rect width={w} height={h} fill="#4f9a55" />
        {/* mowing stripes across the field */}
        <g fill="#ffffff" opacity="0.07">
          {Array.from({ length: 7 }, (_, i) => FIELD.a0 - M + i * 5).map((a) => (
            <path key={a} d={`${path([[a, -FIELD.l - M], [a + 2.5, -FIELD.l - M], [a + 2.5, FIELD.l + M], [a, FIELD.l + M]])} Z`} />
          ))}
        </g>

        {/* which way blue attacks, and where the goal is (off the board) */}
        <g fill="none" stroke="rgb(255 236 170 / 0.9)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d={path([[2.5, FIELD.l - 2], [10, FIELD.l - 2]])} />
          <path d={path([[8.4, FIELD.l - 3.3], [10.4, FIELD.l - 2], [8.4, FIELD.l - 0.7]])} />
          <path d={path([[FIELD.a1 - 0.2, -FIELD.l + 1.2], [FIELD.a1 + 1.1, -FIELD.l + 2.6], [FIELD.a1 - 0.2, -FIELD.l + 4]])} strokeWidth="5" />
        </g>

        {/* the offside line: through the defender, parallel to the goal line */}
        <path className={`board-line through-board__line${atPass ? ' board-line--emph' : ''}`} d={path([[lineA, -FIELD.l - M], [lineA, FIELD.l + M]])} />

        {/* players */}
        <circle className="board-player board-player--red" cx={proj(defender)[0]} cy={proj(defender)[1]} r={R_PLAYER} />
        <circle className="board-player board-player--blue" cx={proj(passer)[0]} cy={proj(passer)[1]} r={R_PLAYER} />
        <circle className="board-player board-player--blue through-board__receiver" cx={proj(receiver)[0]} cy={proj(receiver)[1]} r={R_PLAYER} />
        {highlight && <circle className={`board-ring board-ring--${highlight}`} cx={proj(receiver)[0]} cy={proj(receiver)[1]} r={R_PLAYER + 9} />}

        {/* the ball (with a little burst as it's kicked, and as it's received) */}
        {atPass && burst(tb.ball.pass, 'kick')}
        {atTouch && burst(ball, 'touch')}
        <circle className="board-ball through-board__ball" cx={proj(ball)[0]} cy={proj(ball)[1]} r={R_BALL} />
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

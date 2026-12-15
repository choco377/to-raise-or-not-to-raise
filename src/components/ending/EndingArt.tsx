import { useEffect, useState } from 'react';
import RefereeFlag from '../RefereeFlag';
import SpeechBubble from '../SpeechBubble';
import { Figure, type Look } from '../match/MatchView';
import { along } from '../match/world';
import type { Key, Mover } from '../../story/scenes/match1';
import './EndingArt.css';

/**
 * The small drawings beside the personal narrative, in the game's stick-figure style.
 * Each is a self-contained SVG (or two), sized by EndingArt.css.
 */

/** A figure standing (or walking) at a point in a small drawing; `px` = its height in px. */
function Person({ m, x, y, px, t = 0, look }: { m: Mover; x: number; y: number; px: number; t?: number; look?: Look }) {
  const [wx, wz] = along(m.keys, t);
  const scale = px / (1.8 * (m.height ?? 1));
  return <Figure mover={m} x={wx} z={wz} foot={[x, y, 10]} scale={scale} t={t} whistle={false} cheer={false} look={look} />;
}

const still = (id: string, team: Mover['team'], extra: Partial<Mover> = {}): Mover => ({ id, team, keys: [[0, 0, 0]], ...extra });

/** A soft grass scribble, like the one under the title flag. */
const Grass = ({ d, w = 9 }: { d: string; w?: number }) => <path d={d} fill="none" stroke="var(--mint)" strokeWidth={w} strokeLinecap="round" opacity="0.85" />;

/** Passage 1: your flag going up; red and blue players in the distance. */
export function FlagRaisedArt() {
  const players: [Mover, number, Look][] = [
    [still('d-r1', 'red', { number: 7 }), 34, { arms: 'up', face: 'angry' }],
    [still('d-b1', 'blue', { number: 5 }), 66, { arms: 'palms', face: 'frown' }],
    [still('d-r2', 'red', { number: 11, height: 1.04 }), 98, { arms: 'disbelief', face: 'angry' }],
    [still('d-b2', 'blue', { number: 2, height: 1.03 }), 132, { arms: 'hips', face: 'frown' }],
    [still('d-r3', 'red', { number: 4, height: 0.97 }), 164, { arms: 'down', face: 'neutral' }],
  ];
  return (
    <div className="end-art end-art--flag">
      <svg className="end-art__scene" viewBox="0 0 220 130" aria-hidden="true">
        <Grass d="M10 112 C 60 106, 150 106, 210 111" />
        {players.map(([m, x, look]) => (
          <Person key={m.id} m={m} x={x} y={110} px={42} look={look} />
        ))}
      </svg>
      <div className="end-art__raised">
        <RefereeFlag pose="raised" decorative />
      </div>
    </div>
  );
}

/** Passage 2: the same player, twice: frustrated, then a thumbs-up. */
export function TwoMomentsArt({ team }: { team: 'red' | 'blue' }) {
  const m: Mover = team === 'red' ? still('r9', 'red', { number: 9, mark: 'headband' }) : still('b4', 'blue', { number: 4, mark: 'armband' });
  return (
    <div className="end-art end-art--two">
      <svg className="end-art__scene" viewBox="0 0 260 170" aria-hidden="true">
        <Grass d="M24 154 C 60 150, 96 150, 116 153" w={7} />
        <Grass d="M146 153 C 170 150, 206 150, 238 154" w={7} />
        <Person m={m} x={72} y={150} px={118} look={{ arms: 'palms', face: 'angry', lean: 0.3 }} />
        {/* a few faint dashes between the two moments */}
        <path d="M130 70 L 130 82 M 130 96 L 130 108 M 130 122 L 130 134" stroke="var(--ink-soft)" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
        <Person m={{ ...m, id: `${m.id}-later` }} x={190} y={150} px={118} look={{ arms: 'thumbsUp', face: 'happy' }} />
      </svg>
    </div>
  );
}

/** Passage 3: you, alone on the touchline, while the players walk away. */
export function AloneArt({ reducedMotion }: { reducedMotion: boolean }) {
  const DUR = 6500;
  const [t, setT] = useState(reducedMotion ? DUR : 0);
  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    let last: number | null = null;
    let acc = 0;
    const step = (now: number) => {
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      acc += dt;
      setT(Math.min(acc, DUR));
      if (acc < DUR) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const ar: Mover = still('ar', 'referee');
  // the players: walking away, getting smaller (seen from behind)
  const walkers: { m: Mover; x0: number; x1: number; y0: number; y1: number; px0: number; px1: number }[] = [
    { m: { id: 'w1', team: 'red', number: 9, keys: walk(0) }, x0: 150, x1: 214, y0: 132, y1: 110, px0: 54, px1: 34 },
    { m: { id: 'w2', team: 'blue', number: 4, keys: walk(0.3) }, x0: 186, x1: 252, y0: 136, y1: 112, px0: 56, px1: 35 },
    { m: { id: 'w3', team: 'red', number: 7, keys: walk(0.6), height: 0.95 }, x0: 214, x1: 276, y0: 128, y1: 106, px0: 50, px1: 31 },
    { m: { id: 'w4', team: 'blue', number: 2, keys: walk(0.9), height: 1.04 }, x0: 244, x1: 298, y0: 134, y1: 109, px0: 55, px1: 34 },
  ];
  const u = t / DUR;
  const e = 1 - (1 - u) * (1 - u);
  return (
    <div className="end-art end-art--alone">
      <svg className="end-art__scene" viewBox="0 0 320 170" aria-hidden="true">
        {/* the touchline */}
        <Grass d="M8 150 C 90 144, 220 143, 312 147" w={12} />
        <path d="M14 146 C 100 140, 220 139, 306 143" fill="none" stroke="#fdfcf8" strokeWidth="3.5" strokeLinecap="round" />
        {walkers.map(({ m, x0, x1, y0, y1, px0, px1 }) => (
          <g key={m.id} opacity={(1 - 0.5 * e).toFixed(3)}>
            <Person m={m} x={x0 + (x1 - x0) * e} y={y0 + (y1 - y0) * e} px={px0 + (px1 - px0) * e} t={t} look={{ back: true, arms: 'run' }} />
          </g>
        ))}
        {/* you, holding the flag down */}
        <Person m={ar} x={66} y={152} px={108} look={{ face: 'flat' }} />
        <g transform={`translate(66 152) scale(${(108 / 100).toFixed(3)})`} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12.5 -52 L 18 -16" stroke="var(--ink)" strokeWidth="2.4" fill="none" />
          <path d="M16.2 -27 L 24.5 -25 L 25.5 -14 L 17.6 -15.5 Z" fill="#ff9a2e" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M19.6 -26 L 22.3 -20.5 L 20.3 -16 L 18.2 -21 Z" fill="#ffd45c" stroke="none" />
        </g>
      </svg>
    </div>
  );
}

/** A slow walk away, in metres, for the legs to swing. */
function walk(offset: number): Key[] {
  return [
    [0, offset, 0],
    [6500, offset + 7, 0],
  ];
}

/** Passage 4: an unfinished speech bubble, "…", slowly fading. */
export function UnfinishedArt() {
  const w = 150;
  const h = 92;
  return (
    <div className="end-art end-art--unfinished">
      <div className="end-art__bubble">
        <SpeechBubble text="…" style="normal" seed={42} w={w} h={h} tailTo={[w * 0.3, h + 44]} tailMax={46} styleVars={{ left: 0, top: 0, ['--speech-size' as string]: '2.2rem' }} />
      </div>
    </div>
  );
}

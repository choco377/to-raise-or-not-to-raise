import { useEffect, useRef, useState, type CSSProperties } from 'react';
import BackToTitle from '../components/BackToTitle';
import BedroomBackdrop from '../components/bedroom/BedroomBackdrop';
import SoundToggle from '../components/SoundToggle';
import MatchView from '../components/match/MatchView';
import { cameraAt, lensFor, project } from '../components/match/camera';
import { liveBallAt, moverAt } from '../components/match/world';
import { setAmbience } from '../audio/ambience';
import { SceneSound } from '../audio/sound';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTimers } from '../hooks/useTimers';
import { MATCH2 } from '../story/scenes/match2';
import { ENDING_T, ending, rememberedLines } from '../story/scenes/ending';
import type { ScreenProps } from './types';
import './NightBeforeScreen.css';
import './LaterScreen.css';

const T = ENDING_T.later;
const P = ENDING_T.positions;
const DL = ENDING_T.dialogue;
const TP = ENDING_T.toPaper;
const content = ending.later;

type Phase = 'black' | 'card' | 'cardOut' | 'room' | 'question' | 'positions' | 'dialogue' | 'back' | 'paper';
type Remembered = 'positions' | 'dialogue';

const smooth = (x: number) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

/** How long each memory lasts, from the choice until the room comes back. */
const positionsMs = P.darken + P.frag1Ms + P.gap + P.frag2Ms;
const dialogueMs = (n: number) => DL.darken + (n - 1) * DL.lineEvery + DL.lineIn + DL.lineHold + DL.lineOut;

/**
 * Later that night: black, "Later that night.", the same bedroom (the phone dark on the
 * nightstand, the flag against the wall), "What do you remember more clearly?" — a brief
 * memory either way — then the room fades into paper and on to the personal narrative.
 */
export default function LaterScreen({ goTo, game, updateGame, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const schedule = useTimers();
  const [phase, setPhase] = useState<Phase>(start ? 'question' : 'black');
  const [choicesOn, setChoicesOn] = useState(!!start);
  const [chosen, setChosen] = useState<Remembered | null>(null);
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  const locked = useRef(false);
  const sound = useRef<SceneSound | null>(null);
  const lines = rememberedLines(game);
  // the same night-time sounds as the night before the match, a little quieter
  const night = (level: number, seconds = 1) => setAmbience('night', 0.8 * level, seconds);

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // sound: what's left of the field fades away in the dark, then the quiet room
  useEffect(() => {
    const s = new SceneSound();
    sound.current = s;
    s.startCrowd(start ? 0 : 0.07);
    s.setMuffle(0.8);
    const id = window.setTimeout(() => s.setCrowd(0, 1.8), 120);
    if (start) night(1);
    return () => {
      window.clearTimeout(id);
      s.dispose();
      sound.current = null;
    };
  }, [start]);

  // the opening: black, the card, the room, the question
  useEffect(() => {
    if (start) return;
    let at = T.blackHold;
    schedule(() => setPhase('card'), at);
    at += T.cardIn + T.cardHold;
    schedule(() => setPhase('cardOut'), at);
    at += T.cardOut;
    schedule(() => {
      setPhase('room');
      night(1, 2.5);
    }, at);
    at += T.roomIn + T.questionAfter;
    schedule(() => setPhase('question'), at);
    schedule(() => setChoicesOn(true), at + T.choicesAfter);
  }, [schedule, start]);

  const choose = (r: Remembered) => {
    if (locked.current) return;
    locked.current = true;
    setChosen(r);
    updateGame({ epilogue: { remembered: r, judged: null } });
    setPhase(r);
    const s = sound.current;
    let back: number;
    if (r === 'positions') {
      // the field, faint and muffled, for a moment
      night(0.4, 1);
      schedule(() => {
        s?.setMuffle(0.9);
        s?.setCrowd(0.16, 0.8);
      }, P.darken);
      schedule(() => s?.setCrowd(0, 1.2), positionsMs - 900);
      back = positionsMs;
    } else {
      // faint, muffled voices with each line
      night(0.5, 1);
      lines.forEach((_, i) => {
        const id = `memory-${i}`;
        s?.addTalker(id, { far: true, rate: 0.98 + i * 0.05 });
        const at = DL.darken + i * DL.lineEvery;
        schedule(() => {
          s?.setTalker(id, 0.32, [-0.4, 0.4, 0][i % 3]);
          s?.accent(id, DL.lineIn + DL.lineHold, 0.5);
        }, at);
        schedule(() => s?.setTalker(id, 0), at + DL.lineIn + DL.lineHold);
      });
      back = dialogueMs(lines.length);
    }
    schedule(() => {
      setPhase('back');
      night(1, 1.5);
    }, back);
    schedule(() => {
      setPhase('paper');
      night(0, TP.fade / 1000);
    }, back + DL.back + TP.pause);
    schedule(() => goTo('narrative'), back + DL.back + TP.pause + TP.fade);
  };

  // (admin panel) straight into one of the memories
  useEffect(() => {
    if (start === 'positions' || start === 'dialogue') choose(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { W, H } = size;
  const dark = phase === 'black' || phase === 'card' || phase === 'cardOut';
  const asking = phase === 'question';
  const remembering = phase === 'positions' || phase === 'dialogue';
  const vars = {
    '--room-in-ms': `${T.roomIn}ms`,
    '--card-in-ms': `${T.cardIn}ms`,
    '--card-out-ms': `${T.cardOut}ms`,
    '--dim-ms': `${P.darken}ms`,
    '--back-ms': `${DL.back}ms`,
    '--paper-ms': `${TP.fade}ms`,
    '--line-ms': `${DL.lineIn + DL.lineHold + DL.lineOut}ms`,
  } as CSSProperties;

  return (
    <main className="night later" data-phase={phase} data-remembered={chosen ?? undefined} data-sounds={sound.current?.events ?? 0} style={vars}>
      <BedroomBackdrop later focus={W / H < 1.25 ? 'nightstand' : 'room'} />
      <div className="night__scrim" aria-hidden="true" />
      {/* darker while you remember */}
      <div className="later__dim" data-on={remembering || undefined} aria-hidden="true" />

      {chosen === 'positions' && phase === 'positions' && <PositionsMemory W={W} H={H} reducedMotion={reducedMotion} />}

      {chosen === 'dialogue' && (phase === 'dialogue' || phase === 'back') && (
        <div className="later__lines" aria-live="polite">
          {lines.map((text, i) => (
            <p key={text} className={`later__line later__line--${i}`} style={{ animationDelay: `${DL.darken + i * DL.lineEvery}ms` }}>
              “{text}”
            </p>
          ))}
        </div>
      )}

      {/* black, and the card */}
      <div className="later__black" data-on={dark || undefined} aria-hidden="true" />
      <p className="later__card" data-visible={phase === 'card' || undefined} aria-hidden={phase !== 'card' || undefined}>
        {content.card}
      </p>

      <div className="later__ask" data-visible={asking || undefined}>
        <p className="later__question">{content.question}</p>
        <div className="night__choices later__choices" role="group" aria-label="Choices" data-visible={(asking && choicesOn) || undefined} data-sfx="decision">
          {(['positions', 'dialogue'] as Remembered[]).map((r) => (
            <button key={r} type="button" className="hand-button night__choice" aria-disabled={!asking || !choicesOn || undefined} data-chosen={chosen === r || undefined} onClick={() => choose(r)}>
              {content.choices[r]}
            </button>
          ))}
        </div>
      </div>

      {/* the room fades into paper */}
      <div className="later__paper" data-on={phase === 'paper' || undefined} aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="later__sound" />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>
    </main>
  );
}

/** Two short fragments of the second play: the passer on the ball; the runner and the defender side by side. Gone before the pass. */
function PositionsMemory({ W, H, reducedMotion }: { W: number; H: number; reducedMotion: boolean }) {
  const [m, setM] = useState(0);
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    let acc = 0;
    const step = (now: number) => {
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      acc += dt;
      setM(acc);
      if (acc < positionsMs) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const s1 = P.darken;
  const e1 = s1 + P.frag1Ms;
  const s2 = e1 + P.gap;
  const e2 = s2 + P.frag2Ms;
  let frag = 0;
  let u = 0;
  let op = 0;
  if (m >= s1 && m < e1) {
    frag = 1;
    u = (m - s1) / P.frag1Ms;
    op = smooth((m - s1) / 450) * (1 - smooth((m - (e1 - 500)) / 500));
  } else if (m >= s2 && m < e2) {
    frag = 2;
    u = (m - s2) / P.frag2Ms;
    op = smooth((m - s2) / 450) * (1 - smooth((m - (e2 - P.fadeMs)) / P.fadeMs));
  }
  if (!frag) return <div className="later__memory" data-frag="0" aria-hidden="true" />;
  const [a, b] = frag === 1 ? P.frag1 : P.frag2;
  const t = a + (b - a) * u; // never reaches the pass
  const lens = lensFor(W, H, reducedMotion);
  const cam = cameraAt(t, reducedMotion, MATCH2);
  // drift in toward what you remember: the passer; then the runner and the defender
  const who = (id: string) => moverAt(MATCH2.movers.find((mv) => mv.id === id)!, t);
  const [fx, fz] = frag === 1 ? who('passer') : ((a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])(who('receiver'), who('defender'));
  const [sx, sy] = project(lens, cam, fx, 1, fz);
  const zoom = reducedMotion ? 1.2 : 1.12 + 0.2 * smooth(u);
  return (
    <div className="later__memory" data-frag={frag} data-t={Math.round(t)} style={{ opacity: op }}>
      <div className="later__memory-view" style={{ transformOrigin: `${Math.max(0, Math.min(W, sx)).toFixed(0)}px ${Math.max(0, Math.min(H, sy)).toFixed(0)}px`, transform: `scale(${zoom.toFixed(3)})` }}>
        <MatchView lens={lens} cam={cam} t={t} movers={MATCH2.movers} ball={liveBallAt(t, MATCH2)} showGoal whistle={false} scored={false} label="A fragment of the second play, remembered: the attack building, the runner and the defender side by side." />
      </div>
    </div>
  );
}

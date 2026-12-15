import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import SoundToggle from '../components/SoundToggle';
import SpeechBubble, { bubbleSize, seedOf } from '../components/SpeechBubble';
import MatchView, { type Look } from '../components/match/MatchView';
import { cameraAt, lensFor, project, standingLens, type CamState } from '../components/match/camera';
import { along, liveBallAt } from '../components/match/world';
import { SceneSound } from '../audio/sound';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { LIVE_MOVERS } from '../story/scenes/match1';
import { BRANCHES, type Confronting } from '../story/scenes/confrontation';
import { CONTACT_AT, MEMORY_T as M, PRESENT_BLUE, PRESENT_RED, memory as content, replayTime, type PresentActor } from '../story/scenes/memory';
import type { ScreenProps } from './types';
import './MatchScreen.css';
import './MemoryScreen.css';

const EYE = 1.68;
const LOWER_PITCH = (27 * Math.PI) / 180;
const smooth = (x: number) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
const between = (m: number, [a, b]: number[]) => m >= a && m < b;

function poseAt(a: PresentActor, m: number): Look {
  let i = 0;
  for (let j = 0; j < a.looks.length; j++) if (m >= a.looks[j][0]) i = j;
  return { ...a.looks[i][1], since: a.looks[i][0], prev: i > 0 ? a.looks[i - 1][1] : undefined };
}

/**
 * "Try to remember what happened.": the present fades into a slowed memory of the first
 * call, held at the moment of the pass, with your thoughts over it; then back to the
 * present for the players' last reactions, a quiet moment, and on to the 88th minute.
 */
export default function MemoryScreen({ goTo, game, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const team: Confronting = game.match1?.decision === 'down' ? 'blue' : 'red';
  const correct = game.match1?.correct ?? team === 'red';
  const branch = BRANCHES[team];
  const AR = branch.ar;
  const present = team === 'red' ? PRESENT_RED : PRESENT_BLUE;
  const response = game.confrontation?.response ?? 'explain';
  const score = game.match1?.score ?? (team === 'blue' ? { red: 1, blue: 0 } : { red: 0, blue: 0 });
  const [size, setSize] = useState({ W: window.innerWidth, H: window.innerHeight });
  // (admin panel) begin in the memory itself, or back in the present
  const startAt = start === 'replay' ? M.replayFrom - 400 : start === 'aftermath' ? M.pastOut + M.pastOutMs : 0;
  const [m, setM] = useState(startAt);
  const clock = useRef(startAt);
  const sound = useRef<SceneSound | null>(null);
  const next = useRef(goTo);
  next.current = goTo;

  useEffect(() => {
    const onResize = () => setSize({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // sound: the field, muffled in the memory; a heartbeat; remembered voices, distant
  useEffect(() => {
    const s = new SceneSound();
    sound.current = s;
    s.startCrowd(0.7);
    s.addTalker('recall', { far: true });
    if (team === 'blue') s.addTalker('b4');
    return () => {
      s.dispose();
      sound.current = null;
    };
  }, [team]);

  const ending = M.backAt + M.backMs;
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    let nextBeat = 0;
    const fired = new Set<string>();
    const onVis = () => {
      last = null;
    };
    document.addEventListener('visibilitychange', onVis);
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (document.hidden) {
        last = null;
        return;
      }
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      const t = (clock.current += dt);
      const s = sound.current;
      if (s) {
        // into the memory: the field goes muffled and a heartbeat comes in; back out, both ease away
        const into = smooth((t - M.intoFrom) / M.intoMs) * (1 - smooth((t - M.pastOut) / 1400));
        s.setMuffle(0.9 * into);
        s.setHeart(0.6 * into);
        const quiet = t >= M.lastThought[1] && t < M.backAt + 400 ? 0.3 : 1; // a quiet moment before "Back to the game."
        s.setCrowd(0.7 * quiet, 0.8);
        if (into > 0.25 && t >= nextBeat) {
          s.beat();
          nextBeat = t + 60000 / 74;
        }
        // a fragment of the confrontation, far off
        const recallVoice = t >= M.recallFrom + 500 && t < M.recallFrom + M.recallMs;
        s.setTalker('recall', recallVoice ? 0.5 : 0);
        if (recallVoice && !fired.has('recall')) {
          fired.add('recall');
          s.accent('recall', 900, 1);
        }
        // flag down: "That was a horrible call."
        if (team === 'blue') {
          const near = t >= M.horribleAt - 300 && t < M.horribleAt + M.horribleMs;
          s.setTalker('b4', near ? 0.35 : 0);
          if (t >= M.horribleAt && !fired.has('horrible')) {
            fired.add('horrible');
            s.accent('b4', M.horribleMs, 0.8);
          }
        }
      }
      if (t >= ending + M.outMs + 100) {
        cancelAnimationFrame(raf);
        next.current('minute88');
        return;
      }
      setM(t);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [team, ending]);

  const { W, H } = size;

  /* ---------- the present ---------- */
  const into = smooth((m - M.intoFrom) / M.intoMs) * (1 - smooth((m - M.pastOut) / (M.pastOutMs + 900)));
  const lowerU = 1 - smooth((m - M.raiseFrom) / M.raiseMs);
  const presentLens = standingLens(W, H, LOWER_PITCH * lowerU);
  const presentCam: CamState = { x: AR.x, z: AR.z, h: EYE, yaw: 0 };
  const presentLooks = useCallback(
    (mv: { id: string }, t: number): Look | undefined => {
      const a = present.find((p) => p.id === mv.id);
      if (!a) return undefined;
      const look = poseAt(a, t);
      // "That was a horrible call.": he says it as he passes
      if (team === 'blue' && a.id === 'b4' && t >= M.horribleAt && t < M.horribleAt + 1300) return { ...look, talk: true, talkSince: M.horribleAt };
      return look;
    },
    [present, team],
  );
  const showPresent = m < M.pastIn + M.pastInMs || m >= M.pastOut;

  /* ---------- the memory ---------- */
  const pastOpacity = smooth((m - M.pastIn) / M.pastInMs) * (1 - smooth((m - M.pastOut) / M.pastOutMs));
  const tr = replayTime(m);
  const matchLens = useMemo(() => lensFor(W, H, reducedMotion), [W, H, reducedMotion]);
  const holding = m >= CONTACT_AT;
  // an imperfect memory: the focus drifts a little (and steadies while it holds on the pass)
  const drift = reducedMotion ? 0 : Math.abs(Math.sin(m / 640) * Math.sin(m / 1730));
  const focus = (holding ? 0.25 : 0.55) + (holding ? 0.25 : 0.9) * drift;

  /* ---------- words ---------- */
  const th = M.thoughts;
  const thought = (key: string, text: string, range: number[], slot = 0) => (
    <p key={key} className={`memory__thought memory__thought--${slot}`} data-visible={between(m, range) || undefined}>
      {text}
    </p>
  );
  const recall = between(m, [M.recallFrom, M.recallFrom + M.recallMs]);
  const recallLines =
    response === 'explain'
      ? [
          { key: 'yours', text: branch.explain.yours, at: M.recallFrom, x: W / 2, y: H * 0.72, tail: [W / 2, H + 40] as [number, number] },
          { key: 'cut', text: branch.explain.lines[0].text, at: M.recallFrom + 650, x: W / 2 - Math.min(160, W * 0.18), y: H * 0.5, tail: [W / 2 - Math.min(160, W * 0.18), H * 0.5 + 120] as [number, number] },
        ]
      : [
          { key: 'i1', text: branch.ignore.lines[0].text, at: M.recallFrom, x: W * 0.36, y: H * 0.42, tail: [W * 0.34, H * 0.62] as [number, number] },
          { key: 'i2', text: branch.ignore.lines[2].text, at: M.recallFrom + 600, x: W * 0.62, y: H * 0.56, tail: [W * 0.66, H * 0.76] as [number, number] },
        ];

  // flag down: the defender's bubble, above his head as he passes
  let horrible: { x: number; y: number } | null = null;
  if (team === 'blue' && between(m, [M.horribleAt, M.horribleAt + M.horribleMs])) {
    const a = present.find((p) => p.id === 'b4')!;
    const p = along(a.keys, m);
    const head = project(presentLens, presentCam, p[0], 1.8 * 0.93, p[1]);
    if (head[2] > 0) horrible = { x: head[0], y: head[1] - (presentLens.f * 0.19) / head[2] };
  }

  const backShown = between(m, [M.backAt, ending]);
  const blackout = smooth((m - ending) / M.outMs);
  const phase = m < M.pastIn ? 'into' : m < M.pastOut ? (holding ? 'hold' : 'replay') : m < M.backAt ? 'aftermath' : 'back';

  return (
    <main
      className="scene match memory"
      data-team={team}
      data-correct={String(correct)}
      data-response={response}
      data-phase={phase}
      data-m={Math.round(m)}
      data-replay-t={pastOpacity > 0 ? Math.round(tr) : undefined}
      data-sounds={sound.current?.events ?? 0}
      style={{ ['--mem' as string]: (Math.max(into, pastOpacity) * 1).toFixed(3) }}
    >
      {showPresent && (
        <div className="memory__layer" style={{ filter: into > 0.01 ? `saturate(${(1 - 0.5 * into).toFixed(3)}) blur(${(4 * into).toFixed(2)}px)` : undefined }}>
          <MatchView
            lens={presentLens}
            cam={presentCam}
            t={m}
            movers={present}
            ball={branch.ball}
            showGoal
            whistle={false}
            scored={false}
            looks={presentLooks}
            label="Back on the touchline after the call: the players walking back to their positions."
          />
        </div>
      )}
      {pastOpacity > 0.001 && (
        <div
          className="memory__layer memory__past"
          style={{ opacity: pastOpacity, filter: `saturate(0.58) sepia(0.14) contrast(0.96) blur(${focus.toFixed(2)}px)` }}
        >
          <MatchView
            lens={matchLens}
            cam={cameraAt(tr, reducedMotion)}
            t={tr}
            movers={LIVE_MOVERS}
            ball={liveBallAt(tr)}
            showGoal
            whistle={false}
            scored={false}
            label="Remembering the moment of the pass: the red receiver and the blue defender."
          />
        </div>
      )}

      {/* the edges of a memory: softer and darker */}
      {/* (only while it blurs anything: a mounted backdrop filter costs every frame even at 0px) */}
      {Math.max(into, pastOpacity) > 0.001 && <div className="memory__periphery" aria-hidden="true" data-reduced={reducedMotion || undefined} />}
      <div className="memory__vignette" aria-hidden="true" />

      {/* your flag in your hand, while you're looking down at it */}
      {showPresent && lowerU > 0.001 && (
        <div className="memory__flag" aria-hidden="true" style={{ transform: `translateY(calc(${(1 - lowerU).toFixed(4)} * (110% + 16vh)))` }}>
          <RefereeFlag pose="held" decorative />
        </div>
      )}

      {/* a fragment of the confrontation, coming back faintly */}
      {recall &&
        recallLines.map((l) =>
          m >= l.at ? <FixedBubble key={l.key} id={l.key} text={l.text} cx={l.x} cy={l.y} tailTo={l.tail} W={W} H={H} faint /> : null,
        )}

      {/* your thoughts, in the scene */}
      {thought('wait', content.thoughts.wait, th.wait)}
      {thought('where', content.thoughts.where, th.where)}
      {thought('off', content.thoughts.off, th.off)}
      {thought('second', correct ? content.thoughts.knew : content.thoughts.missed, th.second, 1)}
      {thought('last', correct ? content.thoughts.still : content.thoughts.know, M.lastThought)}

      {horrible && <FixedBubble id="horrible" text={content.horrible} cx={horrible.x} cy={horrible.y - 100} tailTo={[horrible.x, horrible.y - 8]} W={W} H={H} />}

      <p className="memory__back" data-visible={backShown || undefined}>
        {content.back}
      </p>
      <div className="match__cut" style={{ opacity: blackout }} aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="match__sound" />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>
      <div className="match__score" aria-label={`Score: Red ${score.red}, Blue ${score.blue}`}>
        <span className="match__team match__team--red">Red</span>
        <span className="match__goals">
          {score.red} – {score.blue}
        </span>
        <span className="match__team match__team--blue">Blue</span>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {[
          between(m, th.wait) && content.thoughts.wait,
          between(m, th.where) && content.thoughts.where,
          between(m, th.off) && content.thoughts.off,
          between(m, th.second) && (correct ? content.thoughts.knew : content.thoughts.missed),
          horrible && `A blue player: ${content.horrible}`,
          between(m, M.lastThought) && (correct ? content.thoughts.still : content.thoughts.know),
          backShown && content.back,
        ]
          .filter(Boolean)
          .join(' ')}
      </p>
    </main>
  );
}

/** A speech bubble centred at (cx, cy), with its tail pointing at tailTo; sized to its text. */
function FixedBubble({ id, text, cx, cy, tailTo, W, H, faint }: { id: string; text: string; cx: number; cy: number; tailTo: [number, number]; W: number; H: number; faint?: boolean }) {
  const [size, setSize] = useState<[number, number] | null>(null);
  const narrow = W < 600;
  const vars = { ['--speech-size' as string]: `${narrow ? 1.1 : 1.32}rem`, ['--text-max' as string]: narrow ? '44vw' : '14.5rem' };
  const { w, h } = size ? bubbleSize(size[0], size[1]) : { w: 0, h: 0 };
  const x = Math.max(8, Math.min(W - 8 - w, cx - w / 2));
  const y = Math.max(70, Math.min(H - 60 - h, cy - h / 2));
  return (
    <>
      <span className="memory__measure" ref={(el) => el && !size && setSize([el.offsetWidth, el.offsetHeight])} style={vars} aria-hidden="true">
        {text}
      </span>
      {size && (
        <SpeechBubble
          className={faint ? 'memory__recall' : undefined}
          text={text}
          style="normal"
          seed={seedOf(id)}
          w={w}
          h={h}
          tailTo={[tailTo[0] - x, tailTo[1] - y]}
          tailMax={40}
          dataWho={id}
          styleVars={{ left: x, top: y, ...vars }}
        />
      )}
    </>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import { FlagIcon } from '../components/tactics/FlagIcon';
import TacticsBoard, { type BoardOverlays, type Orientation } from '../components/tactics/TacticsBoard';
import { frameFromGuided, type BoardFrame } from '../components/tactics/frames';
import { useGuidedPlay, type DemoPhase } from '../components/tactics/guidedPlayback';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useOrientation } from '../hooks/useOrientation';
import { offsideLabels as L, tutorial as content, type TutorialStepId } from '../story/scenes/offside';
import { GUIDED, type GuidedPlay } from '../story/scenes/offside.throughBall';
import type { ScreenProps } from './types';
import './OffsideScreens.css';

const STEPS: TutorialStepId[] = ['setup', 'offside', 'onside', 'ball'];
/** Presses closer together than this count once (so a double tap can't skip a step). */
const PRESS_GUARD_MS = 350;

/** What a playing step tells the captions. */
interface StepInfo {
  phase: DemoPhase;
  ballAhead: boolean;
}

/**
 * Plays one guided play on the board. A new `key` starts it again from the
 * beginning; unmounting cancels its timers and animation frames, so nothing from
 * an old run can appear later.
 */
function GuidedStage({
  gp,
  orientation,
  reducedMotion,
  overlays,
  onInfo,
}: {
  gp: GuidedPlay;
  orientation: Orientation;
  reducedMotion: boolean;
  overlays: (phase: DemoPhase, frame: BoardFrame) => BoardOverlays;
  onInfo: (info: StepInfo) => void;
}) {
  const { tau, phase } = useGuidedPlay(gp, { reducedMotion });
  const frame = frameFromGuided(gp, tau);
  const ballAhead = frame.lineBy === 'ball';
  useEffect(() => onInfo({ phase, ballAhead }), [phase, ballAhead, onInfo]);
  return (
    <div className="play-stage" data-phase={phase} data-tau={tau.toFixed(1)}>
      <TacticsBoard
        frame={frame}
        orientation={orientation}
        overlays={overlays(phase, frame)}
        label="A blue passer plays the ball to a blue receiver. A red defender and the red goalkeeper (GK) defend; the dashed line marks the offside line."
      />
    </div>
  );
}

/**
 * "What is offside?": four short guided steps (who's who, an offside through
 * ball, the onside version, and what happens when the ball is ahead).
 * Replay and Next work at any moment, even mid-animation.
 */
export default function OffsideTutorialScreen({ goTo }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const orientation = useOrientation();
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [info, setInfo] = useState<StepInfo>({ phase: 'ready', ballAhead: false });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lastPress = useRef(0);
  const moved = useRef(false);

  const id = STEPS[index];
  const last = index === STEPS.length - 1;

  /** Ignores a second press that comes too quickly after the first. */
  const guarded = (fn: () => void) => () => {
    const now = performance.now();
    if (now - lastPress.current < PRESS_GUARD_MS) return;
    lastPress.current = now;
    fn();
  };
  const goStep = (i: number) => {
    moved.current = true;
    setIndex(i);
    setRun((r) => r + 1);
    setInfo({ phase: 'ready', ballAhead: false });
  };
  const replay = guarded(() => {
    setRun((r) => r + 1);
    setInfo({ phase: 'ready', ballAhead: false });
  });
  const next = guarded(() => (last ? goTo('offside-practice') : goStep(index + 1)));
  const previous = guarded(() => index > 0 && goStep(index - 1));

  useEffect(() => {
    if (moved.current) titleRef.current?.focus({ preventScroll: true });
  }, [index]);

  const onInfo = useCallback((i: StepInfo) => setInfo(i), []);
  const { phase } = info;
  const passSeen = phase === 'atPass' || phase === 'after';

  const exampleOverlays =
    (kind: 'offside' | 'onside') =>
    (p: DemoPhase, f: BoardFrame): BoardOverlays => ({
      line: p === 'atPass' ? 'emph' : 'show',
      receiverMark: p === 'atPass' ? { kind, text: kind === 'offside' ? L.beyond : L.behind } : undefined,
      ghost: f.passed ? kind : undefined,
    });
  const ballOverlays = (p: DemoPhase, f: BoardFrame): BoardOverlays => ({
    labels: ['secondLast'],
    line: p === 'atPass' ? 'emph' : 'show',
    ballLine: true,
    receiverMark: p === 'atPass' ? { kind: 'onside', text: L.behindBall } : undefined,
    ghost: f.passed ? 'onside' : undefined,
  });

  const step = content.steps[id];

  return (
    <main className="scene scene--light offside offside--guide" data-step={id} data-phase={id === 'setup' ? undefined : phase}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="offside__layout">
        <div className="offside__board-slot">
          <div className="offside__board">
            {id === 'setup' ? (
              <TacticsBoard
                key={`setup-${run}`}
                frame={frameFromGuided(GUIDED.offside, 0)}
                orientation={orientation}
                overlays={{ labels: ['passer', 'receiver', 'secondLast'], line: 'show' }}
                label="A blue passer with the ball, a blue receiver, a red defender (the second-last opponent) and the red goalkeeper (GK) near red's goal. A dashed line runs through the red defender."
              />
            ) : (
              <GuidedStage
                key={`${id}-${run}`}
                gp={GUIDED[id]}
                orientation={orientation}
                reducedMotion={reducedMotion}
                overlays={id === 'ball' ? ballOverlays : exampleOverlays(id)}
                onInfo={onInfo}
              />
            )}
          </div>
        </div>

        <section className="offside__side" aria-labelledby="offside-step-title">
          <p className="offside__step">{content.stepOf(index + 1, STEPS.length)}</p>
          <h2 className="offside__title" id="offside-step-title" ref={titleRef} tabIndex={-1}>
            {step.title}
          </h2>

          <div className="offside__captions" aria-live="polite" key={`${id}-${run}`}>
            {id === 'setup' &&
              content.steps.setup.lines.map((c, i) => (
                <p key={c} className={`offside__caption${i === 1 ? ' offside__caption--key' : ''}${i === 2 ? ' offside__note' : ''}`}>
                  {c}
                </p>
              ))}

            {(id === 'offside' || id === 'onside') && (
              <>
                {passSeen && <p className={`offside__caption offside__caption--at-pass offside__caption--${id}`}>{content.steps[id].atPass}</p>}
                {phase === 'done' && (
                  <p className={`offside__caption offside__caption--verdict offside__caption--${id}`}>
                    <FlagIcon up={id === 'offside'} />
                    <span>{content.steps[id].verdict}</span>
                  </p>
                )}
                {id === 'onside' && phase === 'done' && <p className="offside__caption offside__caption--key offside__compare">{content.steps.onside.compare}</p>}
              </>
            )}

            {id === 'ball' && (
              <>
                {phase !== 'done' && <p className="offside__caption">{content.steps.ball.both}</p>}
                {(info.ballAhead || passSeen || phase === 'done') && <p className="offside__caption offside__caption--key offside__compare">{content.steps.ball.followsBall}</p>}
                {passSeen && <p className="offside__caption offside__caption--at-pass offside__caption--onside">{content.steps.ball.atPass}</p>}
                {phase === 'done' && (
                  <p className="offside__caption offside__caption--verdict offside__caption--onside">
                    <FlagIcon up={false} />
                    <span>{content.steps.ball.verdict}</span>
                  </p>
                )}
              </>
            )}
          </div>

          <div className="offside__links">
            {index > 0 && (
              <button type="button" className="offside__link" onClick={previous}>
                ← {content.previous}
              </button>
            )}
            <button type="button" className="offside__link" onClick={() => goTo('kickoff')}>
              {content.skip} →
            </button>
            <button type="button" className="offside__link" onClick={() => goTo('field')}>
              ← {content.backToField}
            </button>
          </div>
          {/* pinned to the bottom of the card: always in the same place, always available, even mid-animation */}
          <div className="offside__controls offside__controls--guide">
            <button type="button" className="hand-button" onClick={replay}>
              {content.replay}
            </button>
            <button type="button" className="hand-button hand-button--primary" onClick={next}>
              {last ? content.tryIt : content.next}
            </button>
          </div>

        </section>
      </div>
    </main>
  );
}

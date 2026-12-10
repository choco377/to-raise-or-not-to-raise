import { useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import { FlagIcon } from '../components/tactics/FlagIcon';
import ThroughBallBoard from '../components/tactics/ThroughBallBoard';
import { useThroughBall, type DemoPhase } from '../components/tactics/throughBallPlayback';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useOrientation } from '../hooks/useOrientation';
import { tutorial as content } from '../story/scenes/offside';
import { THROUGH_BALLS, type ThroughBall } from '../story/scenes/offside.throughBall';
import type { Orientation } from '../components/tactics/TacticsBoard';
import type { ScreenProps } from './types';
import './OffsideScreens.css';

/** Time to read the verdict before the next step is offered (ms). */
const READ_TIME = 2600;

type Stage = 'intro' | 'offside' | 'onside';

/** Plays one through ball on the board and reports its phase. Re-key it to replay. */
function Demo({
  tb,
  orientation,
  reducedMotion,
  onPhase,
}: {
  tb: ThroughBall;
  orientation: Orientation;
  reducedMotion: boolean;
  onPhase: (p: DemoPhase) => void;
}) {
  const { tau, phase } = useThroughBall({ reducedMotion });
  useEffect(() => onPhase(phase), [phase, onPhase]);
  const passed = phase === 'atPass' || phase === 'after' || phase === 'done';
  return (
    <div className="play-stage" data-phase={phase} data-tau={tau.toFixed(1)}>
      <ThroughBallBoard
        tb={tb}
        tau={tau}
        orientation={orientation}
        highlight={passed ? tb.id : undefined}
        label={`${tb.id === 'offside' ? content.offside.title : content.onside.title}. A blue passer plays a through ball to a blue receiver; a red defender sets the dashed line.`}
      />
    </div>
  );
}

/**
 * "What is offside?": one simple through ball, shown twice. The first time the
 * receiver is already beyond the line when the ball is played (offside); the
 * second time they wait behind it and run past afterwards (onside).
 */
export default function OffsideTutorialScreen({ goTo }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const orientation = useOrientation();
  const [stage, setStage] = useState<Stage>('intro');
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<DemoPhase>('ready');
  const [readDone, setReadDone] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const play = (s: Stage) => {
    setStage(s);
    setRun((r) => r + 1);
    setPhase('ready');
    setReadDone(false);
  };

  useEffect(() => {
    if (first.current) first.current = false;
    else titleRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // give time to read the verdict before offering what's next
  useEffect(() => {
    if (phase !== 'done') return;
    const id = window.setTimeout(() => setReadDone(true), READ_TIME);
    return () => clearTimeout(id);
  }, [phase]);

  const onPhase = useRef((p: DemoPhase) => setPhase(p)).current;
  const example = stage === 'intro' ? null : content[stage];
  // the passing-moment line shows from the pass until the verdict replaces it
  const passSeen = phase === 'atPass' || phase === 'after';

  return (
    <main className="scene scene--light offside offside--guide" data-stage={stage} data-phase={stage === 'intro' ? undefined : phase} data-read={readDone || undefined}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="offside__layout">
        <div className="offside__board-slot">
          <div className="offside__board">
            {stage === 'intro' ? (
              <ThroughBallBoard
                tb={THROUGH_BALLS.offside}
                tau={0}
                orientation={orientation}
                showTags
                label="A blue passer with the ball, a blue receiver and a red defender. A dashed line runs through the red defender. Blue attacks toward the goal, off the board."
              />
            ) : (
              <Demo key={`${stage}-${run}`} tb={THROUGH_BALLS[stage]} orientation={orientation} reducedMotion={reducedMotion} onPhase={onPhase} />
            )}
          </div>
        </div>

        <section className="offside__side" aria-labelledby="offside-step-title">
          <p className="offside__kicker">{content.heading}</p>
          <h2 className="offside__title" id="offside-step-title" ref={titleRef} tabIndex={-1}>
            {example ? example.title : content.heading}
          </h2>

          <div className="offside__captions" aria-live="polite">
            {stage === 'intro' ? (
              <>
                {content.intro.map((c, i) => (
                  <p key={c} className={`offside__caption${i === 1 ? ' offside__caption--key' : ''}`}>
                    {c}
                  </p>
                ))}
                <p className="offside__note">{content.keeperNote}</p>
              </>
            ) : (
              <>
                {passSeen && example && <p className={`offside__caption offside__caption--at-pass offside__caption--${stage}`}>{example.atPass}</p>}
                {phase === 'done' && example && (
                  <p className={`offside__caption offside__caption--verdict offside__caption--${stage}`}>
                    <FlagIcon up={stage === 'offside'} />
                    <span>{example.verdict}</span>
                  </p>
                )}
                {stage === 'onside' && readDone && <p className="offside__caption offside__caption--key offside__compare">{content.compare}</p>}
              </>
            )}
          </div>

          <div className="offside__controls">
            {stage === 'intro' && (
              <button type="button" className="hand-button hand-button--primary" onClick={() => play('offside')}>
                {content.start}
              </button>
            )}
            {stage === 'offside' && (
              <>
                <button type="button" className="hand-button" onClick={() => play('offside')}>
                  {content.replay}
                </button>
                {readDone && (
                  <button type="button" className="hand-button hand-button--primary" onClick={() => play('onside')}>
                    {content.offside.next}
                  </button>
                )}
              </>
            )}
            {stage === 'onside' && !readDone && (
              <button type="button" className="hand-button" onClick={() => play('onside')}>
                {content.replay}
              </button>
            )}
            {stage === 'onside' && readDone && (
              <>
                <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('offside-practice')}>
                  {content.tryIt}
                </button>
              </>
            )}
          </div>

          <div className="offside__links">
            {stage === 'onside' && readDone && (
              <>
                <button type="button" className="offside__link" onClick={() => play('offside')}>
                  ↺ {content.replayOffside}
                </button>
                <button type="button" className="offside__link" onClick={() => play('onside')}>
                  ↺ {content.replayOnside}
                </button>
              </>
            )}
            <button type="button" className="offside__link" onClick={() => goTo('kickoff')}>
              {content.skip} →
            </button>
            <button type="button" className="offside__link" onClick={() => goTo('field')}>
              ← {content.backToField}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

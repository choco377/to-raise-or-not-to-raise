import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import PlayStage from '../components/tactics/PlayStage';
import TacticsBoard, { type BoardOverlays } from '../components/tactics/TacticsBoard';
import { FlagIcon } from '../components/tactics/FlagIcon';
import { tutorialMemory } from '../components/tactics/memory';
import type { PlaybackPhase } from '../components/tactics/playback';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useOrientation } from '../hooks/useOrientation';
import { offsideLabels as L, tutorial as content } from '../story/scenes/offside';
import { DEMO_LEVEL, DEMO_OFFSIDE, DEMO_ONSIDE, PLAY_TIMES } from '../story/scenes/offside.plays';
import type { ScreenProps } from './types';
import './OffsideScreens.css';

/** How long a demonstration holds still at the moment of the pass (ms). */
const PAUSE_AT_PASS = 2800;

/**
 * "What is offsides?": a short visual tutorial on a tactics board.
 * setup → the invisible line → offside demo → onside demo → good to know → practice.
 * Next / Back / Replay let the player go at their own pace.
 */
export default function OffsideTutorialScreen({ goTo }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const orientation = useOrientation();
  const [index, setIndex] = useState(Math.min(tutorialMemory.step, content.steps.length - 1));
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<PlaybackPhase>('ready');
  const step = content.steps[index];
  const last = index === content.steps.length - 1;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    tutorialMemory.step = index;
    setPhase('ready');
    // after Next/Back, move focus to the step title so screen readers read the new step
    if (first.current) first.current = false;
    else titleRef.current?.focus({ preventScroll: true });
  }, [index]);

  const onPhase = useCallback((p: PlaybackPhase) => setPhase(p), []);
  const demo = step.id === 'offside' || step.id === 'onside';
  const kind = step.id === 'offside' ? 'offside' : 'onside';
  const [passSeen, setPassSeen] = useState(false);
  useEffect(() => setPassSeen(false), [index, run]);
  useEffect(() => {
    if (phase === 'paused') setPassSeen(true);
  }, [phase]);

  const demoOverlays = (p: PlaybackPhase, t: number): BoardOverlays => {
    const atPass = p === 'paused';
    return {
      labels: ['passer', 'receiver', 'secondLast'],
      line: atPass ? 'emph' : 'show',
      receiverMark: atPass ? { kind, text: kind === 'offside' ? L.beyond : L.behind } : undefined,
      ghost: t > PLAY_TIMES.pass ? kind : undefined,
      passTag: atPass,
    };
  };

  const board = (() => {
    const label = `${content.heading} ${step.title}. ${step.caption.join(' ')}`;
    switch (step.id) {
      case 'setup':
        return (
          <TacticsBoard
            key={`setup-${run}`}
            play={DEMO_ONSIDE}
            t={0}
            orientation={orientation}
            overlays={{ labels: ['passer', 'receiver', 'goalkeeper', 'secondLast'] }}
            label={label}
          />
        );
      case 'line':
        return (
          <TacticsBoard
            key={`line-${run}`}
            play={DEMO_ONSIDE}
            t={0}
            orientation={orientation}
            overlays={{ labels: ['passer', 'receiver', 'secondLast'], line: 'show' }}
            label={label}
          />
        );
      case 'notes':
        return (
          <TacticsBoard
            key={`notes-${run}`}
            play={DEMO_LEVEL}
            t={PLAY_TIMES.pass}
            orientation={orientation}
            overlays={{ labels: ['passer', 'secondLast'], line: 'show', receiverMark: { kind: 'onside', text: L.levelOnside } }}
            label={label}
          />
        );
      default:
        return (
          <PlayStage
            key={`${step.id}-${run}`}
            play={step.id === 'offside' ? DEMO_OFFSIDE : DEMO_ONSIDE}
            orientation={orientation}
            reducedMotion={reducedMotion}
            pauseAtPass={PAUSE_AT_PASS}
            overlays={demoOverlays}
            label={label}
            onPhase={onPhase}
          />
        );
    }
  })();

  return (
    <main className="scene scene--light offside" data-step={step.id} data-phase={demo ? phase : undefined}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="offside__layout">
        <div className="offside__board-slot">
          <div className="offside__board">{board}</div>
        </div>

        <section className="offside__side" aria-labelledby="offside-step-title">
          <p className="offside__kicker">
            {content.heading} <span className="offside__count">· {content.stepOf(index + 1, content.steps.length)}</span>
          </p>
          <h2 className="offside__title" id="offside-step-title" ref={titleRef} tabIndex={-1}>
            {step.title}
          </h2>

          <div className="offside__captions" aria-live="polite">
            {step.id === 'notes' ? (
              <ul className="offside__notes">
                {step.caption.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              step.caption.map((c, i) => (
                <p key={c} className={`offside__caption${step.id === 'line' && i === 1 ? ' offside__caption--key' : ''}`}>
                  {c}
                </p>
              ))
            )}
            {demo && passSeen && step.atPass && (
              <p className={`offside__caption offside__caption--at-pass offside__caption--${kind}`}>{step.atPass}</p>
            )}
            {demo && phase === 'done' && step.after && (
              <p className={`offside__caption offside__caption--verdict offside__caption--${kind}`}>
                <FlagIcon up={step.flag === 'up'} />
                <span>{step.after}</span>
              </p>
            )}
          </div>

          <div className="offside__controls">
            <button type="button" className="hand-button" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>
              {content.back}
            </button>
            <button type="button" className="hand-button" onClick={() => setRun((r) => r + 1)}>
              {content.replay}
            </button>
            {last ? (
              <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('offside-practice')}>
                {content.tryIt}
              </button>
            ) : (
              <button type="button" className="hand-button hand-button--primary" onClick={() => setIndex((i) => i + 1)}>
                {content.next}
              </button>
            )}
          </div>

          <div className="offside__links">
            <button type="button" className="offside__link" onClick={() => goTo('field')}>
              ← {content.backToField}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import PlayStage from '../components/tactics/PlayStage';
import TacticsBoard, { type BoardOverlays } from '../components/tactics/TacticsBoard';
import { FlagIcon } from '../components/tactics/FlagIcon';
import { tutorialMemory } from '../components/tactics/memory';
import type { PlaybackPhase } from '../components/tactics/playback';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useOrientation } from '../hooks/useOrientation';
import { offsideLabels as L, practice as content, tutorial } from '../story/scenes/offside';
import { DEMO_ONSIDE, PLAY_TIMES, PRACTICE, offsideCall, type OffsideCall } from '../story/scenes/offside.plays';
import type { ScreenProps } from './types';
import './OffsideScreens.css';

type Choice = 'raise' | 'down';

/** How long the replay holds at the pass once the answer is known (ms). */
const REPLAY_PAUSE = 1800;

/** The receiver's tag in the freeze-frame, from the positions at the pass. */
function markFor(call: OffsideCall): BoardOverlays['receiverMark'] {
  if (call.offside) return { kind: 'offside', text: L.beyond };
  if (call.lineBy === 'ball' && call.behindBall) return { kind: 'onside', text: L.behindBall };
  if (call.level) return { kind: 'onside', text: L.levelOnside };
  return { kind: 'onside', text: L.behind };
}

/**
 * Practice: four short passing plays. Watch, then raise the flag or keep it down.
 * No timer, no score; the answer comes only from the stored positions at the pass.
 * Nothing here is saved to the story.
 */
export default function OffsidePracticeScreen({ goTo }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const orientation = useOrientation();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<PlaybackPhase>('ready');
  const [watched, setWatched] = useState(false);
  /** After answering: the still freeze-frame, or a replay of the play. */
  const [view, setView] = useState<'freeze' | 'replay'>('freeze');
  const verdictRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const finished = index >= PRACTICE.length;
  const example = PRACTICE[Math.min(index, PRACTICE.length - 1)];
  const call = offsideCall(example.play);
  const right: Choice = call.offside ? 'raise' : 'down';
  const correct = choice === right;

  // Moving to another example resets everything in the same update, so its first
  // frame can never show the previous answer.
  const goToExample = (i: number) => {
    setIndex(i);
    setChoice(null);
    setWatched(false);
    setView('freeze');
    setPhase('ready');
  };
  useEffect(() => {
    if (first.current) first.current = false;
    else titleRef.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    if (phase === 'done') setWatched(true);
    if (phase === 'done' && choice && view === 'replay') {
      const id = window.setTimeout(() => setView('freeze'), 900);
      return () => clearTimeout(id);
    }
  }, [phase, choice, view]);

  useEffect(() => {
    if (choice) verdictRef.current?.focus({ preventScroll: true });
  }, [choice]);

  const onPhase = useCallback((p: PlaybackPhase) => setPhase(p), []);
  const replay = () => {
    if (choice) setView('replay');
    setRun((r) => r + 1);
  };

  const freezeOverlays: BoardOverlays = {
    labels: ['passer', 'secondLast'],
    line: 'emph',
    ballLine: true,
    receiverMark: markFor(call),
    passTag: true,
  };
  const label = finished
    ? content.done
    : `${content.exampleOf(index + 1, PRACTICE.length)}. A red passer plays the ball to a red receiver.`;

  const board = finished ? (
    <TacticsBoard play={DEMO_ONSIDE} t={0} orientation={orientation} label={label} />
  ) : choice && view === 'freeze' ? (
    <TacticsBoard key={`freeze-${index}`} play={example.play} t={PLAY_TIMES.pass} orientation={orientation} overlays={freezeOverlays} label={`${label} Freeze-frame at the moment of the pass.`} />
  ) : (
    <PlayStage
      key={`${index}-${run}`}
      play={example.play}
      orientation={orientation}
      reducedMotion={reducedMotion}
      pauseAtPass={choice ? REPLAY_PAUSE : 0}
      overlays={(p, t) =>
        choice
          ? {
              labels: ['passer', 'receiver', 'secondLast'],
              line: p === 'paused' ? 'emph' : 'show',
              ballLine: true,
              receiverMark: p === 'paused' ? markFor(call) : undefined,
              ghost: t > PLAY_TIMES.pass ? (call.offside ? 'offside' : 'onside') : undefined,
              passTag: p === 'paused',
            }
          : { labels: ['passer', 'receiver', 'secondLast'] }
      }
      label={label}
      onPhase={onPhase}
    />
  );

  return (
    <main className="scene scene--light offside offside--practice" data-example={finished ? 'done' : index + 1} data-answered={choice ?? undefined}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="offside__layout">
        <div className="offside__board-slot">
          <div className="offside__board">{board}</div>
        </div>

        <section className="offside__side" aria-labelledby="practice-title">
          <div className="offside__topline">
            <p className="offside__kicker">{content.heading}</p>
            <button type="button" className="hand-button offside__start" onClick={() => goTo('kickoff')}>
              {content.startMatch}
            </button>
          </div>

          {finished ? (
            <>
              <h2 className="offside__title" id="practice-title" ref={titleRef} tabIndex={-1}>
                {content.done}
              </h2>
              <div className="offside__controls">
                <button type="button" className="hand-button" onClick={() => goToExample(0)}>
                  {content.again}
                </button>
                <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('kickoff')}>
                  {content.startMatch}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="offside__title" id="practice-title" ref={titleRef} tabIndex={-1}>
                {content.exampleOf(index + 1, PRACTICE.length)}
              </h2>

              {!choice ? (
                <>
                  <p className="offside__caption">{content.prompt}</p>
                  <div className="offside__decide">
                    <button type="button" className="hand-button offside__call" disabled={!watched} onClick={() => setChoice('raise')}>
                      <FlagIcon up />
                      {content.raise}
                    </button>
                    <button type="button" className="hand-button offside__call" disabled={!watched} onClick={() => setChoice('down')}>
                      <FlagIcon up={false} />
                      {content.keepDown}
                    </button>
                  </div>
                  <div className="offside__controls offside__controls--quiet">
                    <button type="button" className="hand-button" onClick={replay}>
                      {content.replay}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="offside__feedback" aria-live="polite">
                    <p className={`offside__verdict offside__verdict--${correct ? 'yes' : 'no'}`} ref={verdictRef} tabIndex={-1}>
                      {correct ? content.correct : content.notQuite}
                    </p>
                    <p className={`offside__caption offside__caption--verdict offside__caption--${call.offside ? 'offside' : 'onside'}`}>
                      <FlagIcon up={call.offside} />
                      <span>{example.explain}</span>
                    </p>
                  </div>
                  <div className="offside__controls">
                    <button type="button" className="hand-button" onClick={replay}>
                      {content.replay}
                    </button>
                    <button type="button" className="hand-button hand-button--primary" onClick={() => goToExample(index + 1)}>
                      {content.next}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          <div className="offside__links">
            <button
              type="button"
              className="offside__link"
              onClick={() => {
                tutorialMemory.step = tutorial.steps.length - 1;
                goTo('offside-tutorial');
              }}
            >
              ← {content.backToTutorial}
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

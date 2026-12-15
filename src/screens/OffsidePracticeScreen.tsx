import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTitle from '../components/BackToTitle';
import SoundToggle from '../components/SoundToggle';
import PlayStage from '../components/tactics/PlayStage';
import TacticsBoard, { type BoardOverlays } from '../components/tactics/TacticsBoard';
import { frameFromPlay } from '../components/tactics/frames';
import { FlagIcon } from '../components/tactics/FlagIcon';
import type { PlaybackPhase } from '../components/tactics/playback';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useOrientation } from '../hooks/useOrientation';
import { offsideLabels as L, practice as content } from '../story/scenes/offside';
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
  if (call.level) return { kind: 'onside', text: L.level };
  return { kind: 'onside', text: L.behind };
}

/**
 * Practice: four short passing plays. Watch, then raise the flag or keep it down.
 * No timer, no score; the answer comes only from the stored positions at the pass.
 * Nothing here is saved to the story.
 *
 * The call can be made from the moment the ball is played. A call made while the
 * play is still running is locked in, the play finishes, and then the feedback
 * appears: exactly the same feedback as a call made afterwards.
 */
export default function OffsidePracticeScreen({ goTo, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const orientation = useOrientation();
  const [index, setIndex] = useState(() => Math.min(PRACTICE.length - 1, Math.max(0, Number(start) || 0))); // (admin panel) start at an example
  const [choice, setChoice] = useState<Choice | null>(null);
  /** The feedback is showing (the call is in and the play has finished). */
  const [revealed, setRevealed] = useState(false);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<PlaybackPhase>('ready');
  const [passed, setPassed] = useState(false);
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
    setRevealed(false);
    setWatched(false);
    setPassed(false);
    setView('freeze');
    setPhase('ready');
  };
  useEffect(() => {
    if (first.current) first.current = false;
    else titleRef.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    if (phase === 'done') setWatched(true);
    // a call made during the play: show the feedback once the play has finished
    if (phase === 'done' && choice && !revealed) setRevealed(true);
    if (phase === 'done' && revealed && view === 'replay') {
      const id = window.setTimeout(() => setView('freeze'), 900);
      return () => clearTimeout(id);
    }
  }, [phase, choice, revealed, view]);

  useEffect(() => {
    if (revealed) verdictRef.current?.focus({ preventScroll: true });
  }, [revealed]);

  const onPhase = useCallback((p: PlaybackPhase) => setPhase(p), []);
  const onPassed = useCallback((v: boolean) => v && setPassed(true), []);
  const decide = (c: Choice) => {
    if (choice) return; // locked in
    setChoice(c);
    if (phase === 'done') setRevealed(true);
  };
  const canDecide = !choice && (passed || watched);
  const replay = () => {
    if (revealed) setView('replay');
    setRun((r) => r + 1);
  };

  // labels for the passer, receiver and second-last opponent appear only with the feedback
  const freezeOverlays: BoardOverlays = {
    labels: ['passer', 'receiver', 'secondLast'],
    line: 'emph',
    ballLine: true,
    receiverMark: markFor(call),
    passTag: true,
    level: call.level,
  };
  const label = finished
    ? content.done
    : `${content.exampleOf(index + 1, PRACTICE.length)}. A blue passer plays the ball to a blue receiver.`;

  const board = finished ? (
    <TacticsBoard frame={frameFromPlay(DEMO_ONSIDE, 0)} orientation={orientation} label={label} />
  ) : revealed && view === 'freeze' ? (
    <TacticsBoard key={`freeze-${index}`} frame={frameFromPlay(example.play, PLAY_TIMES.pass)} orientation={orientation} overlays={freezeOverlays} label={`${label} Freeze-frame at the moment of the pass.`} />
  ) : (
    <PlayStage
      key={`${index}-${run}`}
      play={example.play}
      orientation={orientation}
      reducedMotion={reducedMotion}
      pauseAtPass={revealed ? REPLAY_PAUSE : 0}
      overlays={(p, t) =>
        revealed
          ? {
              labels: ['passer', 'receiver', 'secondLast'],
              line: p === 'paused' ? 'emph' : 'show',
              ballLine: true,
              receiverMark: p === 'paused' ? markFor(call) : undefined,
              ghost: t > PLAY_TIMES.pass ? (call.offside ? 'offside' : 'onside') : undefined,
              passTag: p === 'paused',
              level: p === 'paused' && call.level,
            }
          : {}
      }
      label={label}
      onPhase={onPhase}
      onPassed={onPassed}
    />
  );

  return (
    <main className="scene scene--light offside offside--practice" data-example={finished ? 'done' : index + 1} data-answered={choice ?? undefined} data-revealed={revealed || undefined}>
      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="sound-toggle--corner" />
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
            <button type="button" className="hand-button offside__start" onClick={() => goTo('match')}>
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
                <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('match')}>
                  {content.startMatch}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="offside__title" id="practice-title" ref={titleRef} tabIndex={-1}>
                {content.exampleOf(index + 1, PRACTICE.length)}
              </h2>

              {!revealed ? (
                <>
                  <p className="offside__caption" aria-live="polite">
                    {choice ? content.locked : content.prompt}
                  </p>
                  <div className="offside__decide">
                    {(['raise', 'down'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`hand-button offside__call${choice === c ? ' offside__call--chosen' : ''}`}
                        disabled={!canDecide}
                        aria-pressed={choice ? choice === c : undefined}
                        onClick={() => decide(c)}
                      >
                        <FlagIcon up={c === 'raise'} />
                        {c === 'raise' ? content.raise : content.keepDown}
                      </button>
                    ))}
                  </div>
                  {!choice && (
                    <div className="offside__controls offside__controls--quiet">
                      <button type="button" className="hand-button" onClick={replay}>
                        {content.replayLabel(index + 1)}
                      </button>
                    </div>
                  )}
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
                      {content.replayLabel(index + 1)}
                    </button>
                    <button type="button" className="hand-button hand-button--primary" onClick={() => goToExample(index + 1)}>
                      {content.nextLabel(index + 2)} →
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
              onClick={() => goTo('offside-tutorial')}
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

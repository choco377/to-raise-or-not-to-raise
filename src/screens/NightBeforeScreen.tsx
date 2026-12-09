import { useEffect, useRef, useState, type CSSProperties } from 'react';
import BackToTitle from '../components/BackToTitle';
import BedroomBackdrop from '../components/bedroom/BedroomBackdrop';
import Phone from '../components/bedroom/Phone';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTimers } from '../hooks/useTimers';
import type { NightBeforeChoice } from '../story/gameState';
import { nightBefore as content } from '../story/scenes/nightBefore';
import type { ScreenProps } from './types';
import './NightBeforeScreen.css';

/** All pauses in this scene, in milliseconds. Change pacing here. */
const TIMING = {
  reminderAfter: 1600, // phone shows only the time, then the reminder arrives
  choicesAfter: 900, // reminder on screen, then the choices appear
  phoneDim: 1000, // "sleep": screen dims...
  fadeToBlack: 1500, // ...then the room fades to black
  scrollBeforeMessage: 2600, // "scroll": feed scrolls, then the message appears
  messageBeforeContinue: 2200, // time to read the message before Continue appears
};

/** With reduced motion, fades become instant cuts with a short hold. */
const REDUCED_TIMING = { ...TIMING, phoneDim: 700, fadeToBlack: 400 };

/**
 * intro → reminder → choosing ─┬─ sleep:  dimming → fading → next morning
 *                              └─ scroll: scrolling → consequence → continue → leaving → next morning
 */
type Phase =
  | 'intro'
  | 'reminder'
  | 'choosing'
  | 'dimming'
  | 'fading'
  | 'scrolling'
  | 'consequence'
  | 'continue'
  | 'leaving';

export default function NightBeforeScreen({ goTo, game, updateGame }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const t = reducedMotion ? REDUCED_TIMING : TIMING;
  const schedule = useTimers();
  const [phase, setPhase] = useState<Phase>('intro');
  // Set the moment a choice / Continue is taken, so extra clicks or key presses do nothing.
  const locked = useRef(false);
  const leaving = useRef(false);
  const choicesRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  // Opening sequence. Timers are cancelled automatically if the player leaves.
  useEffect(() => {
    schedule(() => setPhase('reminder'), TIMING.reminderAfter);
    schedule(() => setPhase('choosing'), TIMING.reminderAfter + TIMING.choicesAfter);
  }, [schedule]);

  // Make sure newly revealed controls are on screen (small phones may need to scroll).
  useEffect(() => {
    const behavior = reducedMotion ? 'auto' : 'smooth';
    if (phase === 'choosing') choicesRef.current?.scrollIntoView({ block: 'nearest', behavior });
    if (phase === 'continue') {
      continueRef.current?.scrollIntoView({ block: 'nearest', behavior });
      continueRef.current?.focus({ preventScroll: true });
    }
  }, [phase, reducedMotion]);

  const choose = (choice: NightBeforeChoice) => {
    if (locked.current || phase !== 'choosing') return;
    locked.current = true;
    updateGame({ nightBefore: choice });

    if (choice === 'sleep') {
      setPhase('dimming');
      schedule(() => setPhase('fading'), t.phoneDim);
      schedule(() => goTo('next-morning'), t.phoneDim + t.fadeToBlack);
    } else {
      setPhase('scrolling');
      schedule(() => setPhase('consequence'), TIMING.scrollBeforeMessage);
      schedule(() => setPhase('continue'), TIMING.scrollBeforeMessage + TIMING.messageBeforeContinue);
    }
  };

  const handleContinue = () => {
    if (leaving.current || phase !== 'continue') return;
    leaving.current = true;
    setPhase('leaving');
    schedule(() => goTo('next-morning'), t.fadeToBlack);
  };

  const showReminder = phase === 'reminder' || phase === 'choosing' || phase === 'dimming' || phase === 'fading';
  const showChoices = phase === 'choosing' || phase === 'dimming' || phase === 'fading';
  const scrolling = phase === 'scrolling' || phase === 'consequence' || phase === 'continue' || phase === 'leaving';
  const showMessage = phase === 'consequence' || phase === 'continue' || phase === 'leaving';
  const showContinue = phase === 'continue' || phase === 'leaving';

  const timingVars = { '--dim-ms': `${t.phoneDim}ms`, '--fade-ms': `${t.fadeToBlack}ms` } as CSSProperties;

  return (
    <>
      <main className="screen night" data-phase={phase} style={timingVars}>
        <BackToTitle onClick={() => goTo('title')} />

        <div className="night__content">
          <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
            {content.heading}
          </h1>

          <div className="bedroom">
            <BedroomBackdrop />
            <div className="bedroom__glow" aria-hidden="true" />
            <Phone
              time={content.phone.time}
              reminder={content.phone.reminder}
              showReminder={showReminder}
              scrolling={scrolling}
              dimmed={phase === 'dimming' || phase === 'fading'}
            />
          </div>

          <div className="night__below">
            {showChoices && (
              <div className="night__choices" role="group" aria-label="Choices" ref={choicesRef}>
                {content.choices.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="hand-button night__choice"
                    aria-disabled={phase !== 'choosing' || undefined}
                    data-chosen={game.nightBefore === c.id || undefined}
                    onClick={() => choose(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {/* always present (empty until needed) so screen readers announce the message */}
            <p className="night__message" aria-live="polite">
              {showMessage ? content.consequence : ''}
            </p>

            {showContinue && (
              <button
                ref={continueRef}
                type="button"
                className="hand-button hand-button--primary night__continue"
                aria-disabled={phase !== 'continue' || undefined}
                onClick={handleContinue}
              >
                {content.continueLabel}
              </button>
            )}
          </div>
        </div>
      </main>

      <div className="fade-to-black" data-active={phase === 'fading' || phase === 'leaving' || undefined} style={timingVars} />
    </>
  );
}

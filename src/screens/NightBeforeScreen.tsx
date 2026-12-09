import { useEffect, useRef, useState, type CSSProperties } from 'react';
import BackToTitle from '../components/BackToTitle';
import BedroomBackdrop from '../components/bedroom/BedroomBackdrop';
import Phone from '../components/bedroom/Phone';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTimers } from '../hooks/useTimers';
import type { NightBeforeChoice } from '../story/gameState';
import { nightBefore as content } from '../story/scenes/nightBefore';
import { feed } from '../story/scenes/nightBefore.feed';
import { NIGHT_BEFORE_TIMING as T } from '../story/scenes/nightBefore.timing';
import type { ScreenProps } from './types';
import './NightBeforeScreen.css';

/**
 * Scene 1, full screen.
 *
 * opening (fade in, feed scrolling) → reminder (slides in, feed glides to a stop)
 *   → choosing ─┬─ sleep:  dimming → fading → next morning
 *               └─ scroll: scrolling → consequence → continue → leaving → next morning
 *
 * All timings are in src/story/scenes/nightBefore.timing.ts.
 */
type Phase =
  | 'opening'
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
  const schedule = useTimers();
  const [phase, setPhase] = useState<Phase>('opening');
  // Set the moment a choice / Continue is taken, so extra clicks or key presses do nothing.
  const locked = useRef(false);
  const leaving = useRef(false);
  const continueRef = useRef<HTMLButtonElement>(null);

  // Opening cutscene. Timers are cancelled automatically if the player leaves.
  useEffect(() => {
    schedule(() => setPhase('reminder'), T.browseBeforeReminder);
    schedule(() => setPhase('choosing'), T.browseBeforeReminder + T.readReminder);
  }, [schedule]);

  useEffect(() => {
    if (phase === 'continue') continueRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const choose = (choice: NightBeforeChoice) => {
    if (locked.current || phase !== 'choosing') return;
    locked.current = true;
    updateGame({ nightBefore: choice });

    if (choice === 'sleep') {
      setPhase('dimming');
      schedule(() => setPhase('fading'), T.phoneDim);
      schedule(() => goTo('next-morning'), T.phoneDim + T.fadeToBlack);
    } else {
      setPhase('scrolling');
      schedule(() => setPhase('consequence'), T.scrollBeforeMessage);
      schedule(() => setPhase('continue'), T.scrollBeforeMessage + T.messageBeforeContinue);
    }
  };

  const handleContinue = () => {
    if (leaving.current || phase !== 'continue') return;
    leaving.current = true;
    setPhase('leaving');
    schedule(() => goTo('next-morning'), T.fadeToBlack);
  };

  const is = (...phases: Phase[]) => phases.includes(phase);
  const showReminder = is('reminder', 'choosing', 'dimming', 'fading');
  const showChoices = is('choosing', 'dimming', 'fading');
  const keepScrolling = is('scrolling', 'consequence', 'continue', 'leaving');
  const showMessage = is('consequence', 'continue', 'leaving');
  const showContinue = is('continue', 'leaving');

  const timingVars = {
    '--fade-in-ms': `${T.fadeIn}ms`,
    '--choices-fade-ms': `${T.choicesFade}ms`,
    '--dim-ms': `${T.phoneDim}ms`,
    '--fade-ms': `${T.fadeToBlack}ms`,
  } as CSSProperties;

  return (
    <main className="night" data-phase={phase} style={timingVars}>
      <BedroomBackdrop />
      <div className="night__glow" aria-hidden="true" />
      <div className="night__scrim" aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="night__layout">
        <div className="night__phone-slot">
          <Phone
            time={content.phone.time}
            appName={feed.appName}
            reminder={content.phone.reminder}
            showReminder={showReminder}
            feedMoving={phase === 'opening' || keepScrolling}
            flickEvery={keepScrolling ? T.flickEveryScrolling : T.flickEvery}
            glide={T.glide}
            dimmed={is('dimming', 'fading')}
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="night__below">
          {/* Always in the layout (so nothing jumps), but hidden and unclickable until revealed. */}
          <div className="night__choices" role="group" aria-label="Choices" data-visible={showChoices || undefined}>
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

          <div className="night__outcome">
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
      </div>

      {/* screen readers: announce the reminder when it arrives */}
      <p className="visually-hidden" aria-live="polite">
        {showReminder ? `${content.phone.reminder.title}, ${content.phone.reminder.when}` : ''}
      </p>

      <div className="night__fade-in" aria-hidden="true" />
      <div className="fade-to-black" data-active={is('fading', 'leaving') || undefined} />
    </main>
  );
}

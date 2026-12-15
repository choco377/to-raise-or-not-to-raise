import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { setAmbience } from '../audio/ambience';
import { playSfx } from '../audio/uiSounds';
import BackToTitle from '../components/BackToTitle';
import SoundToggle from '../components/SoundToggle';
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
 *               └─ scroll: timelapse (feed speeds up, clock races, room goes dark,
 *                          message fades in) → leaving (fade to black) → next morning
 *
 * All timings are in src/story/scenes/nightBefore.timing.ts.
 */
type Phase = 'opening' | 'reminder' | 'choosing' | 'dimming' | 'fading' | 'timelapse' | 'leaving';

/** Feed speed-up for the timelapse (kept outside the component so it never changes identity). */
const FEED_TIMELAPSE = { rampMs: T.timelapse, startSpeed: T.timelapseFeedStart, maxSpeed: T.timelapseFeedMax };
const CLOCK_RUN = { to: content.phone.lateTime, durationMs: T.timelapse };

export default function NightBeforeScreen({ goTo, game, updateGame, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const schedule = useTimers();
  // (admin panel) start at the decision, or straight into one of its outcomes
  const [phase, setPhase] = useState<Phase>(start ? 'choosing' : 'opening');
  const [messageShown, setMessageShown] = useState(false);
  // Set the moment a choice is taken, so extra clicks or key presses do nothing.
  const locked = useRef(false);

  // Opening cutscene. Timers are cancelled automatically if the player leaves.
  useEffect(() => {
    if (start) return;
    schedule(() => {
      setPhase('reminder');
      playSfx('notify'); // the reminder arrives
    }, T.browseBeforeReminder);
    schedule(() => setPhase('choosing'), T.browseBeforeReminder + T.readReminder);
  }, [schedule, start]);

  const choose = (choice: NightBeforeChoice) => {
    if (locked.current || phase !== 'choosing') return;
    locked.current = true;
    updateGame({ nightBefore: choice });

    if (choice === 'sleep') {
      setPhase('dimming');
      // the room's quiet sounds go with the light
      setAmbience('night', 0, (T.phoneDim + T.fadeToBlack) / 1000);
      schedule(() => setPhase('fading'), T.phoneDim);
      schedule(() => goTo('next-morning'), T.phoneDim + T.fadeToBlack);
    } else {
      // One continuous cutscene; no further clicks.
      setPhase('timelapse');
      // the room's sounds fade with the room, and are gone with the fade to black
      setAmbience('night', 0.2, T.roomDarken / 1000);
      schedule(() => setMessageShown(true), T.messageAfter);
      schedule(() => {
        setPhase('leaving');
        setAmbience('night', 0, T.fadeToBlack / 1000);
      }, T.timelapse);
      schedule(() => goTo('next-morning'), T.timelapse + T.fadeToBlack);
    }
  };

  // (admin panel) jump straight into a chosen outcome
  useEffect(() => {
    if (start === 'sleep' || start === 'scroll') choose(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const is = (...phases: Phase[]) => phases.includes(phase);
  const showReminder = is('reminder', 'choosing', 'dimming', 'fading');
  const showChoices = is('choosing', 'dimming', 'fading');
  const timelapse = is('timelapse', 'leaving');

  const timingVars = {
    '--fade-in-ms': `${T.fadeIn}ms`,
    '--choices-fade-ms': `${T.choicesFade}ms`,
    '--dim-ms': `${T.phoneDim}ms`,
    '--fade-ms': `${T.fadeToBlack}ms`,
    '--darken-ms': `${T.roomDarken}ms`,
    '--message-fade-ms': `${T.messageFade}ms`,
  } as CSSProperties;

  return (
    <main className="night" data-phase={phase} style={timingVars}>
      <BedroomBackdrop />
      {/* the room fading into darkness during the timelapse (the phone stays lit above it) */}
      <div className="night__darken" aria-hidden="true" />
      <div className="night__glow" aria-hidden="true" />
      <div className="night__scrim" aria-hidden="true" />

      <BackToTitle onClick={() => goTo('title')} />
      <SoundToggle className="sound-toggle--corner" />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <div className="night__layout">
        <div className="night__phone-slot">
          <Phone
            time={content.phone.time}
            clockRun={timelapse ? CLOCK_RUN : null}
            appName={feed.appName}
            reminder={content.phone.reminder}
            showReminder={showReminder}
            feedMode={phase === 'opening' ? 'browse' : timelapse ? 'timelapse' : 'stop'}
            flickEvery={T.flickEvery}
            glide={T.glide}
            feedTimelapse={FEED_TIMELAPSE}
            dimmed={is('dimming', 'fading')}
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="night__below">
          {/* Always in the layout (so nothing jumps), but hidden and unclickable until revealed. */}
          <div className="night__choices" role="group" aria-label="Choices" data-visible={showChoices || undefined} data-sfx="decision">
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

          {/* fades in during the timelapse, in the space the choices leave (never over the phone) */}
          <div className="night__outcome">
            <p className="night__message" aria-live="polite" data-visible={messageShown || undefined}>
              {messageShown ? content.consequence : ''}
            </p>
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

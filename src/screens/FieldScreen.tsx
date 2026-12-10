import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import FieldBackdrop from '../components/field/FieldBackdrop';
import FieldPanel from '../components/field/FieldPanel';
import { OutView } from '../components/field/OutsideViews';
import { applyPose, cameraPose, crossfadePose, playCamera } from '../components/field/fieldCamera';
import { GroundBall, GroundClipboard } from '../components/field/fieldArt';
import { tutorialMemory } from '../components/tactics/memory';
import { useTimers } from '../hooks/useTimers';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { field as content, type FieldObjectId } from '../story/scenes/morning';
import { MORNING_TIMING } from '../story/scenes/morning.timing';
import type { ScreenProps } from './types';
import './FieldScreen.css';

const T = MORNING_TIMING.field;

/**
 * Branch 2: arriving at the soccer field.
 *
 * A short establishing shot: look across the field at the players warming up,
 * then turn around toward the outside of the field and tilt down, until you're
 * looking at the grass just past the touchline. Three things lie there to click:
 * the clipboard, the ball, and your flag.
 *
 * Camera: 'across' → 'turning' → 'down' (see fieldCamera.ts). Coming back from
 * another screen starts straight at 'down' (game.fieldIntroSeen).
 */
type Cam = 'across' | 'turning' | 'down';

export default function FieldScreen({ goTo, game, updateGame }: ScreenProps) {
  const schedule = useTimers();
  const reducedMotion = usePrefersReducedMotion();
  const skipIntro = game.fieldIntroSeen;
  const [cam, setCam] = useState<Cam>(skipIntro ? 'down' : 'across');
  const [open, setOpen] = useState<FieldObjectId | null>(null);
  const openers = useRef<Partial<Record<FieldObjectId, HTMLButtonElement | null>>>({});
  const acrossRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const ready = cam === 'down';

  // Place the camera before the first paint: looking across, or already looking down.
  useLayoutEffect(() => {
    const start = skipIntro ? 1 : 0;
    applyPose(acrossRef.current, outRef.current, reducedMotion ? crossfadePose(start) : cameraPose(start, T.turnUntil, T.tiltFrom));
  }, []); // once per visit

  useEffect(() => {
    if (skipIntro) return;
    let cancel = () => {};
    schedule(() => {
      setCam('turning');
      const pose = (t: number) => (reducedMotion ? crossfadePose(t) : cameraPose(t, T.turnUntil, T.tiltFrom));
      cancel = playCamera(
        reducedMotion ? T.crossfade : T.move,
        (t) => applyPose(acrossRef.current, outRef.current, pose(t)),
        () =>
          schedule(() => {
            setCam('down');
            updateGame({ fieldIntroSeen: true });
          }, T.settle),
      );
    }, T.fadeIn + T.hold);
    return () => cancel();
  }, [schedule]); // once per visit

  const close = () => {
    const opener = open ? openers.current[open] : null;
    setOpen(null);
    opener?.focus({ preventScroll: true });
  };

  const object = (id: FieldObjectId, art: ReactNode) => (
    <button
      type="button"
      ref={(el) => {
        openers.current[id] = el;
      }}
      className={`field-object field-object--${id}`}
      data-open={open === id || undefined}
      tabIndex={ready ? 0 : -1}
      aria-hidden={!ready || undefined}
      onClick={() => ready && setOpen(id)}
    >
      {art}
      <span className="field-object__label">{content.labels[id]}</span>
    </button>
  );

  const vars = {
    '--fade-in-ms': `${T.fadeIn}ms`,
    '--instruction-fade-ms': `${T.instructionFade}ms`,
  } as CSSProperties;

  return (
    <main className="scene scene--light field" data-cam={cam} data-ready={ready || undefined} style={vars}>
      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <p className="field__instruction" data-visible={ready || undefined} aria-live="polite">
        {ready ? content.instruction : ''}
      </p>

      {/* The camera: the view outside the field underneath, the view across the field on top. */}
      <div className="field-cam">
        <div className="field-cam__out" ref={outRef}>
          <OutView />
          <div className="field-ground" aria-hidden={!ready || undefined}>
            {/* things lying on the grass, in reading order (the ball sits on top for taps; see CSS) */}
            {object('clipboard', <GroundClipboard />)}
            {object('ball', <GroundBall />)}
            {object('flag', <RefereeFlag pose="lying" decorative className="field-object__art" />)}
          </div>
        </div>
        <div className="field-cam__across" ref={acrossRef} aria-hidden={ready || undefined}>
          <FieldBackdrop />
        </div>
      </div>

      {open === 'clipboard' && (
        <FieldPanel key="clipboard" variant="clipboard" title={content.clipboard.match} closeLabel={content.closeLabel} onClose={close}>
          <ul className="match-sheet__details">
            {content.clipboard.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p className="field-panel__text">{content.clipboard.text}</p>
        </FieldPanel>
      )}

      {open === 'ball' && (
        <FieldPanel key="ball" title={content.ball.title} closeLabel={content.closeLabel} onClose={close}>
          {content.ball.paragraphs.map((t) => (
            <p key={t} className="field-panel__text">
              {t}
            </p>
          ))}
        </FieldPanel>
      )}

      {open === 'flag' && (
        <FieldPanel
          key="flag"
          title={content.flag.title}
          closeLabel={content.closeLabel}
          onClose={close}
          actions={
            <>
              <button type="button" className="hand-button hand-button--primary" onClick={() => {
                  tutorialMemory.step = 0;
                  goTo('offside-tutorial');
                }}>
                {content.flag.whatIsOffside}
              </button>
              <button type="button" className="hand-button" onClick={() => goTo('kickoff')}>
                {content.flag.skip}
              </button>
            </>
          }
        >
          {content.flag.paragraphs.map((t) => (
            <p key={t} className="field-panel__text">
              {t}
            </p>
          ))}
        </FieldPanel>
      )}

      {!skipIntro && <div className="scene__fade-in" aria-hidden="true" />}
    </main>
  );
}

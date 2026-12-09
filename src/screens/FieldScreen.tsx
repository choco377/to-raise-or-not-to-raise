import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import BackToTitle from '../components/BackToTitle';
import RefereeFlag from '../components/RefereeFlag';
import FieldBackdrop from '../components/field/FieldBackdrop';
import FieldPanel from '../components/field/FieldPanel';
import { Bench, Clipboard, FieldBall } from '../components/field/fieldArt';
import { useTimers } from '../hooks/useTimers';
import { field as content, type FieldObjectId } from '../story/scenes/morning';
import { MORNING_TIMING } from '../story/scenes/morning.timing';
import type { ScreenProps } from './types';
import './FieldScreen.css';

const T = MORNING_TIMING.field;

/**
 * Branch 2: arriving at the soccer field. A calm establishing moment, then
 * "Take a look around." and three things to click: the ball, the clipboard,
 * and the assistant referee flag (which leads to "How to play").
 *
 * Coming back from "How to play" skips the opening (game.fieldIntroSeen).
 */
export default function FieldScreen({ goTo, game, updateGame }: ScreenProps) {
  const schedule = useTimers();
  const skipIntro = game.fieldIntroSeen;
  const [ready, setReady] = useState(skipIntro);
  const [open, setOpen] = useState<FieldObjectId | null>(null);
  const openers = useRef<Partial<Record<FieldObjectId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (skipIntro) return;
    schedule(() => {
      setReady(true);
      updateGame({ fieldIntroSeen: true });
    }, T.fadeIn + T.establish);
  }, [schedule]); // runs once per visit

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
      onClick={() => ready && setOpen(id)}
    >
      {art}
      <span className="field-object__label">{content.objects[id].label}</span>
    </button>
  );

  const vars = { '--fade-in-ms': `${T.fadeIn}ms`, '--instruction-fade-ms': `${T.instructionFade}ms` } as CSSProperties;

  return (
    <main className="scene scene--light field" data-ready={ready || undefined} style={vars}>
      <FieldBackdrop />

      <BackToTitle onClick={() => goTo('title')} />
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>

      <p className="field__instruction" data-visible={ready || undefined} aria-live="polite">
        {ready ? content.instruction : ''}
      </p>

      {/* things to look at, placed in the scene (nearest last, so it sits on top) */}
      <div className="field__bench">
        <Bench />
        {object('clipboard', <Clipboard />)}
      </div>
      {object('ball', <FieldBall />)}
      {object('flag', <RefereeFlag upright decorative className="field-object__art" />)}

      {open && (
        <FieldPanel
          key={open}
          title={content.objects[open].title}
          text={content.objects[open].text}
          closeLabel={content.closeLabel}
          onClose={close}
        >
          {open === 'flag' && (
            <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('how-to-play')}>
              {content.howToPlayButton}
            </button>
          )}
        </FieldPanel>
      )}

      {!skipIntro && <div className="scene__fade-in" aria-hidden="true" />}
    </main>
  );
}

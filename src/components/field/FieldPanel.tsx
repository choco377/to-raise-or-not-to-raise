import { useEffect, useId, useRef, type ReactNode } from 'react';

interface FieldPanelProps {
  title: ReactNode;
  closeLabel: string;
  onClose: () => void;
  /** 'paper' (default) or 'clipboard': the match sheet, seen up close. */
  variant?: 'paper' | 'clipboard';
  /** The panel's text. Scrolls on its own if the screen is short, so the controls stay visible. */
  children: ReactNode;
  /** Buttons along the bottom, e.g. "What is offsides?" and "Skip". */
  actions?: ReactNode;
}

/**
 * A closer look at one object on the grass. Focus moves into it when it opens;
 * Escape, the × button, or clicking the grass around it closes it (and focus
 * returns to the object).
 */
export default function FieldPanel({ title, closeLabel, onClose, variant = 'paper', children, actions }: FieldPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="field-panel-layer">
      <div className="field-panel-scrim" aria-hidden="true" onClick={onClose} />
      <div
        className={`field-panel field-panel--${variant}`}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={ref}
      >
        <button type="button" className="field-panel__close" aria-label={closeLabel} onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
        <div className="field-panel__sheet">
          <h2 className="field-panel__title" id={titleId}>
            {title}
          </h2>
          <div className="field-panel__body">{children}</div>
        </div>
        {actions && <div className="field-panel__actions">{actions}</div>}
      </div>
    </div>
  );
}

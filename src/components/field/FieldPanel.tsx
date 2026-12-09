import { useEffect, useId, useRef, type ReactNode } from 'react';

interface FieldPanelProps {
  title: string;
  text: string;
  closeLabel: string;
  onClose: () => void;
  /** Extra button(s), e.g. "How to play". */
  children?: ReactNode;
}

/**
 * The explanation panel that opens over the field. Focus moves into it when it
 * opens; Escape or the × button closes it (and focus returns to the object).
 */
export default function FieldPanel({ title, text, closeLabel, onClose, children }: FieldPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const textId = useId();

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Focus the panel once when it opens (so screen readers read it), and close on Escape.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="field-panel" role="dialog" aria-labelledby={titleId} aria-describedby={textId} tabIndex={-1} ref={ref}>
      <button type="button" className="field-panel__close" aria-label={closeLabel} onClick={onClose}>
        <span aria-hidden="true">×</span>
      </button>
      <h2 className="field-panel__title" id={titleId}>
        {title}
      </h2>
      <p className="field-panel__text" id={textId}>
        {text}
      </p>
      {children && <div className="field-panel__actions">{children}</div>}
    </div>
  );
}

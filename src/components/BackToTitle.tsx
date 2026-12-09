interface BackToTitleProps {
  onClick: () => void;
}

/** Small, quiet "Back to title" link-style button for in-game screens. */
export default function BackToTitle({ onClick }: BackToTitleProps) {
  return (
    <button type="button" className="back-to-title" onClick={onClick}>
      <span aria-hidden="true">←</span> Back to title
    </button>
  );
}

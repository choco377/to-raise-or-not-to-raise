import { leftOut as content } from '../story/scenes/leftOut';
import type { ScreenProps } from './types';
import './LeftOutScreen.css';

/**
 * "What I Left Out": a separate page after the ending. Unlike the game's screens (each fixed
 * to the window), it's an ordinary page in the document, so it scrolls up and down as
 * normal once there's enough writing on it. Its back button returns to the finished ending
 * screen, with every choice kept.
 */
export default function LeftOutScreen({ goTo }: ScreenProps) {
  return (
    <main className="left-out">
      <button type="button" className="back-to-title left-out__back" onClick={() => goTo('ending', 'done')}>
        <span aria-hidden="true">←</span> {content.back}
      </button>
      <h1 className="left-out__heading" data-screen-heading tabIndex={-1}>
        {content.heading}
      </h1>
      <div className="left-out__body">
        {content.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </main>
  );
}

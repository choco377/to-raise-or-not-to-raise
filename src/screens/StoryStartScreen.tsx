import type { ScreenProps } from './types';
import './StoryStartScreen.css';

/** Placeholder: only proves navigation works. The first real scene replaces this. */
export default function StoryStartScreen({ goTo }: ScreenProps) {
  return (
    <main className="screen story-start">
      <h1 className="story-start__text" data-screen-heading tabIndex={-1}>
        The story starts here.
      </h1>
      <button type="button" className="hand-button" onClick={() => goTo('title')}>
        Back to title
      </button>
    </main>
  );
}

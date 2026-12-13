import BackToTitle from '../components/BackToTitle';
import type { ScreenProps } from './types';
import './MemoryPlaceholderScreen.css';

/**
 * TEMPORARY: where "Try to remember what happened." leads for now.
 * The memory sequence will replace this screen.
 */
export default function MemoryPlaceholderScreen({ goTo }: ScreenProps) {
  return (
    <main className="scene scene--dark memory-temp">
      <BackToTitle onClick={() => goTo('title')} />
      <div className="memory-temp__card">
        <h1 data-screen-heading tabIndex={-1}>
          Try to remember what happened.
        </h1>
        <p>The memory sequence comes next. (This is a temporary screen.)</p>
      </div>
      <div className="scene__fade-in" style={{ ['--fade-in-ms' as string]: '900ms' }} />
    </main>
  );
}

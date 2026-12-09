import BackToTitle from '../components/BackToTitle';
import { nextMorning as content } from '../story/scenes/nextMorning';
import type { ScreenProps } from './types';
import './NextMorningScreen.css';

/**
 * TEMPORARY stopping point after scene 1.
 * Later, game.nightBefore decides where the story goes from here:
 *   'sleep'  -> arriving at the soccer field
 *   'scroll' -> waking up late
 */
export default function NextMorningScreen({ goTo, game }: ScreenProps) {
  return (
    <>
      <main className="screen next-morning" data-night-before={game.nightBefore ?? 'none'}>
        <BackToTitle onClick={() => goTo('title')} />
        <div className="next-morning__content">
          <h1 className="next-morning__text" data-screen-heading tabIndex={-1}>
            {content.text}
          </h1>
        </div>
      </main>
      <div className="fade-from-black" aria-hidden="true" />
    </>
  );
}

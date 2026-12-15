import { useEffect, useState, type CSSProperties } from 'react';
import RefereeFlag from '../components/RefereeFlag';
import { useTimers } from '../hooks/useTimers';
import { INITIAL_GAME_STATE } from '../story/gameState';
import { ENDING_T, ending as content } from '../story/scenes/ending';
import type { ScreenProps } from './types';
import './EndingScreen.css';

const M = ENDING_T.memoir;

/**
 * The last screen: the title flag, "The End" revealed word by word beneath it, then two small
 * buttons: "Play Again" (clears every choice and goes back to the title screen) and
 * "What I Left Out" (a separate page; its back button returns here, already finished).
 */
export default function EndingScreen({ goTo, updateGame, start }: ScreenProps) {
  const schedule = useTimers();
  const words = content.memoir.split(' ');
  const done = start === 'done';
  const [again, setAgain] = useState(done);

  useEffect(() => {
    if (done) return;
    schedule(() => setAgain(true), M.wordsFrom + (words.length - 1) * M.wordEvery + M.wordFade + M.playAgainAfter);
  }, [schedule, done, words.length]);

  const playAgain = () => {
    updateGame(INITIAL_GAME_STATE);
    goTo('title');
  };

  const vars = { '--flag-in-ms': `${done ? 1 : M.flagIn}ms`, '--word-fade-ms': `${done ? 1 : M.wordFade}ms` } as CSSProperties;
  return (
    <main className="memoir" data-again={again || undefined} style={vars}>
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        The end
      </h1>
      <div className="memoir__flag">
        <RefereeFlag />
      </div>
      <p className="memoir__text" aria-label={content.memoir}>
        {words.map((w, i) => (
          <span key={i} className="memoir__word" aria-hidden="true" style={{ animationDelay: `${done ? 0 : M.wordsFrom + i * M.wordEvery}ms` }}>
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </p>
      <div className="memoir__again">
        {again && (
          <>
            <button type="button" className="hand-button memoir__button" onClick={playAgain}>
              {content.playAgain}
            </button>
            <button type="button" className="hand-button memoir__button" onClick={() => goTo('left-out')}>
              {content.leftOut}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

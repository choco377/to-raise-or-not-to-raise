import BackToTitle from '../components/BackToTitle';
import type { ScreenProps } from './types';
import './Minute88Screen.css';

/**
 * The time skip to the 88th minute, with the score as it stands after the first call.
 * (The second offside decision will follow from here.)
 */
export default function Minute88Screen({ goTo, game }: ScreenProps) {
  const score = game.match1?.score ?? { red: 0, blue: 0 };
  return (
    <main className="scene scene--dark minute88">
      <BackToTitle onClick={() => goTo('title')} />
      <div className="minute88__card">
        <h1 className="minute88__time" data-screen-heading tabIndex={-1}>
          88th minute
        </h1>
        <p className="minute88__score" aria-label={`Red ${score.red}, Blue ${score.blue}`}>
          <span className="minute88__team minute88__team--red">Red</span>
          <span className="minute88__goals">
            {score.red} – {score.blue}
          </span>
          <span className="minute88__team minute88__team--blue">Blue</span>
        </p>
      </div>
      <div className="scene__fade-in" style={{ ['--fade-in-ms' as string]: '900ms' }} />
    </main>
  );
}

import BackToTitle from '../components/BackToTitle';
import { kickoff as content } from '../story/scenes/morning';
import type { ScreenProps } from './types';
import './HowToPlayScreen.css';

/** TEMPORARY: "Skip" on the flag lands here, standing in for the match, which comes later. */
export default function KickoffScreen({ goTo }: ScreenProps) {
  return (
    <main className="screen how-to-play">
      <BackToTitle onClick={() => goTo('title')} />
      <div className="how-to-play__content">
        <h1 className="how-to-play__text" data-screen-heading tabIndex={-1}>
          {content.text}
        </h1>
        <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('field')}>
          {content.backToField}
        </button>
      </div>
    </main>
  );
}

import BackToTitle from '../components/BackToTitle';
import { kickoff as content } from '../story/scenes/morning';
import type { ScreenProps } from './types';
import './TemporaryScreen.css';

/** TEMPORARY: "Skip" and "Start Match" land here, standing in for the match, which comes later. */
export default function KickoffScreen({ goTo }: ScreenProps) {
  return (
    <main className="screen temp-screen">
      <BackToTitle onClick={() => goTo('title')} />
      <div className="temp-screen__content">
        <h1 className="temp-screen__text" data-screen-heading tabIndex={-1}>
          {content.text}
        </h1>
        <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('field')}>
          {content.backToField}
        </button>
      </div>
    </main>
  );
}

import RefereeFlag from '../components/RefereeFlag';
import type { ScreenProps } from './types';
import './TitleScreen.css';

export default function TitleScreen({ goTo }: ScreenProps) {
  return (
    <main className="screen title-screen">
      <header className="title-screen__header">
        <h1 className="title-screen__title" data-screen-heading tabIndex={-1}>
          <span className="title-screen__line">To Raise</span>{' '}
          <span className="title-screen__line">or Not to Raise?</span>
        </h1>
        <svg className="title-screen__underline" viewBox="0 0 300 16" aria-hidden="true" preserveAspectRatio="none">
          <path d="M4 10 C 60 4, 120 13, 180 7 S 270 5, 296 9" />
        </svg>
        <p className="title-screen__subtitle">An interactive personal narrative</p>
      </header>

      <div className="title-screen__art">
        <RefereeFlag className="title-screen__flag" />
      </div>

      <button type="button" className="hand-button hand-button--primary" onClick={() => goTo('story-start')}>
        Begin
      </button>
    </main>
  );
}

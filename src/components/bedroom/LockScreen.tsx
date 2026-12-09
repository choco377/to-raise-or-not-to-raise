import PhoneFrame, { StatusIcons } from './PhoneFrame';
import './LockScreen.css';

interface LockScreenProps {
  time: string;
  caller: string;
  missedCalls: string;
}

/** The phone's lock screen: a big clock and a missed-calls notification. Real text throughout. */
export default function LockScreen({ time, caller, missedCalls }: LockScreenProps) {
  return (
    <PhoneFrame className="phone--lock">
      <div className="lock">
        <div className="lock__status">
          <StatusIcons battery={0.06} />
        </div>

        <div className="lock__clock">
          <svg className="lock__padlock" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7.5 10.5 V 8 C 7.5 5, 9.5 3.5, 12 3.5 C 14.5 3.5, 16.5 5, 16.5 8 V 10.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" />
          </svg>
          <p className="lock__time">{time}</p>
        </div>

        <div className="lock__notification">
          <span className="lock__notification-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M6.6 3.8 L 9.2 3.6 L 10.6 7.6 L 8.6 9.2 C 9.6 11.6, 12.4 14.4, 14.8 15.4 L 16.4 13.4 L 20.4 14.8 L 20.2 17.4 C 20 19, 18.6 20.4, 17 20.2 C 10 19.4, 4.6 14, 3.8 7 C 3.6 5.4, 5 4, 6.6 3.8 Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="lock__notification-text">
            <span className="lock__notification-title">{caller}</span>
            <span className="lock__notification-body">{missedCalls}</span>
          </span>
        </div>

        <div className="lock__footer" aria-hidden="true">
          <span className="lock__shortcut">
            <svg viewBox="0 0 24 24">
              <path d="M9 3 H 15 V 7 L 13.5 10 V 20 H 10.5 V 10 L 9 7 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="lock__shortcut">
            <svg viewBox="0 0 24 24">
              <path d="M4 8 H 8 L 9.5 5.5 H 14.5 L 16 8 H 20 V 19 H 4 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
        </div>
        <span className="lock__home-bar" aria-hidden="true" />
      </div>
    </PhoneFrame>
  );
}

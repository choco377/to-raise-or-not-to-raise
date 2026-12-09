import type { ReactNode } from 'react';
import type { LockNotification } from '../../story/scenes/morning';
import PhoneFrame, { StatusIcons } from './PhoneFrame';
import './LockScreen.css';

interface LockScreenProps {
  time: string;
  notifications: LockNotification[];
}

const ICONS: Record<LockNotification['kind'], ReactNode> = {
  // speech bubble
  message: (
    <svg viewBox="0 0 24 24">
      <path
        d="M12 4.2 C 17 4.2, 20.6 7.2, 20.6 11 C 20.6 14.8, 17 17.8, 12 17.8 C 11 17.8, 10 17.7, 9.1 17.4 L 5 19.6 L 6.1 15.8 C 4.3 14.6, 3.4 12.9, 3.4 11 C 3.4 7.2, 7 4.2, 12 4.2 Z"
        fill="currentColor"
      />
    </svg>
  ),
  // phone handset
  call: (
    <svg viewBox="0 0 24 24">
      <path
        d="M6.6 3.8 L 9.2 3.6 L 10.6 7.6 L 8.6 9.2 C 9.6 11.6, 12.4 14.4, 14.8 15.4 L 16.4 13.4 L 20.4 14.8 L 20.2 17.4 C 20 19, 18.6 20.4, 17 20.2 C 10 19.4, 4.6 14, 3.8 7 C 3.6 5.4, 5 4, 6.6 3.8 Z"
        fill="currentColor"
      />
    </svg>
  ),
  // alarm clock
  alarm: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="13" r="6.6" />
      <path d="M12 9.6 V 13 L 14.4 14.6" />
      <path d="M4.2 6.4 L 6.8 4.2 M 19.8 6.4 L 17.2 4.2 M 7.6 19.4 L 6.4 21 M 16.4 19.4 L 17.6 21" />
    </svg>
  ),
};

/** The phone's lock screen: a big clock and a stack of notifications. Real text throughout. */
export default function LockScreen({ time, notifications }: LockScreenProps) {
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

        <ul className="lock__notifications">
          {notifications.map((n) => (
            <li key={`${n.kind}-${n.body}`} className={`lock__notification lock__notification--${n.kind}`}>
              <span className="lock__notification-icon" aria-hidden="true">
                {ICONS[n.kind]}
              </span>
              <span className="lock__notification-text">
                {n.title && <span className="lock__notification-title">{n.title}</span>}
                <span className="lock__notification-body">{n.body}</span>
              </span>
            </li>
          ))}
        </ul>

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

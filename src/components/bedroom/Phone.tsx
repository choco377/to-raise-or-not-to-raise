import Feed from './Feed';
import { Avatar, Icon } from './feedArt';
import './Phone.css';

interface PhoneProps {
  time: string;
  appName: string;
  reminder: { title: string; when: string };
  /** Slide the reminder notification down over the feed. */
  showReminder: boolean;
  /** Feed keeps flicking (true) or glides to a stop (false). */
  feedMoving: boolean;
  flickEvery: number;
  glide: number;
  /** Turn the screen down (putting the phone aside). */
  dimmed: boolean;
  reducedMotion: boolean;
}

/**
 * The player's phone, held up in front of them, showing a dark-mode social feed.
 * Built from HTML/CSS so the time, posts and reminder are real text.
 * Stationary parts: status bar, top bar, bottom navigation. Only the feed scrolls.
 */
export default function Phone(props: PhoneProps) {
  const { time, appName, reminder, showReminder, dimmed } = props;
  return (
    <div className="phone" data-dimmed={dimmed || undefined}>
      <div className="phone__body">
        <div className="phone__screen">
          <div className="phone__status">
            <span className="phone__time">{time}</span>
            <StatusIcons />
          </div>

          <div className="phone__topbar" aria-hidden="true">
            <span className="phone__appname">{appName}</span>
            <span className="phone__topbar-icons">
              <Icon name="heart" />
              <Icon name="share" />
            </span>
          </div>

          <Feed
            moving={props.feedMoving}
            flickEvery={props.flickEvery}
            glide={props.glide}
            reducedMotion={props.reducedMotion}
          />

          <div className="phone__nav" aria-hidden="true">
            <Icon name="home" />
            <Icon name="search" />
            <Icon name="create" />
            <Icon name="reels" />
            <span className="feed-avatar feed-avatar--nav">
              <Avatar which="you" />
            </span>
          </div>

          <div className="phone__notification" data-visible={showReminder || undefined} aria-hidden={!showReminder}>
            <span className="phone__notification-icon">
              <Icon name="bell" />
            </span>
            <span className="phone__notification-text">
              <span className="phone__notification-title">{reminder.title}</span>
              <span className="phone__notification-when">{reminder.when}</span>
            </span>
          </div>

          <div className="phone__dim" />
        </div>
      </div>
    </div>
  );
}

function StatusIcons() {
  return (
    <svg className="phone__status-icons" viewBox="0 0 40 14" aria-hidden="true">
      <path d="M2 12 V9 M6 12 V7 M10 12 V5 M14 12 V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <rect x="20" y="3" width="16" height="9" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="22" y="5" width="9" height="5" rx="1" fill="currentColor" />
      <path d="M37.5 6 V9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

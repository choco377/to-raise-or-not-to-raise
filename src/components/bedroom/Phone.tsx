import './Phone.css';

interface PhoneProps {
  time: string;
  reminder: { title: string; when: string };
  /** Show the reminder notification. */
  showReminder: boolean;
  /** Show the abstract scrolling feed. */
  scrolling: boolean;
  /** Turn the screen down (putting the phone aside). */
  dimmed: boolean;
}

/**
 * The player's phone, held up in front of them.
 * Built from HTML/CSS (not an image) so the time and reminder are real text.
 */
export default function Phone({ time, reminder, showReminder, scrolling, dimmed }: PhoneProps) {
  return (
    <div className="phone" data-dimmed={dimmed || undefined} data-scrolling={scrolling || undefined}>
      <div className="phone__body">
      <div className="phone__screen">
        <div className="phone__status">
          <span className="phone__time">{time}</span>
          <StatusIcons />
        </div>

        {/* aria-live so screen readers announce the reminder when it arrives */}
        <div className="phone__notifications" aria-live="polite">
          {showReminder && (
            <div className="phone__notification">
              <span className="phone__notification-icon" aria-hidden="true">
                <BellIcon />
              </span>
              <span className="phone__notification-text">
                <span className="phone__notification-title">{reminder.title}</span>
                <span className="phone__notification-when">{reminder.when}</span>
              </span>
            </div>
          )}
        </div>

        {scrolling && <Feed />}

        <div className="phone__dim" />
      </div>
      </div>
    </div>
  );
}

/** Abstract content blocks standing in for a social feed. Repeated twice so it can loop. */
function Feed() {
  const cards = ['sky', 'yellow', 'mint', 'rose', 'sky', 'mint'];
  const set = cards.map((tone, i) => (
    <div key={i} className={`feed-card feed-card--${tone}`}>
      <div className="feed-card__media" />
      <div className="feed-card__line" />
      <div className="feed-card__line feed-card__line--short" />
    </div>
  ));
  return (
    <div className="phone__feed" aria-hidden="true">
      <div className="phone__feed-track">
        {set}
        {set}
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

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path
        d="M6 16 C 7 14, 7 12, 7 10 C 7 7, 9 5, 12 5 C 15 5, 17 7, 17 10 C 17 12, 17 14, 18 16 Z M10 18.5 C 10.5 19.8, 13.5 19.8, 14 18.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

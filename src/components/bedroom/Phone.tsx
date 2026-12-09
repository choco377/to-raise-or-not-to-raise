import { useEffect, useState } from 'react';
import { formatClock, minutesBetween, parseClock } from '../../utils/clock';
import Feed, { type FeedMode } from './Feed';
import { Avatar, Icon } from './feedArt';
import './Phone.css';

interface ClockRun {
  /** Clock time to end at, e.g. "3:07 AM". */
  to: string;
  /** How long the run takes, in ms. */
  durationMs: number;
}

interface PhoneProps {
  /** Clock time shown in the status bar, e.g. "10:30 PM". */
  time: string;
  /** When set, the clock races forward from `time` to `clockRun.to`. */
  clockRun: ClockRun | null;
  appName: string;
  reminder: { title: string; when: string };
  /** Slide the reminder notification down over the feed. */
  showReminder: boolean;
  feedMode: FeedMode;
  flickEvery: number;
  glide: number;
  feedTimelapse: { rampMs: number; startSpeed: number; maxSpeed: number };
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
            <PhoneClock from={time} run={props.clockRun} reducedMotion={props.reducedMotion} />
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
            mode={props.feedMode}
            flickEvery={props.flickEvery}
            glide={props.glide}
            timelapse={props.feedTimelapse}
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

/**
 * The status-bar clock. Normally shows `from`. With a `run`, it races forward to
 * `run.to`, slowly at first and faster and faster (matching the feed), passing
 * midnight correctly. With reduced motion it moves in a few calm steps instead.
 * It keeps its own state so its rapid updates don't redraw the rest of the phone.
 */
function PhoneClock({ from, run, reducedMotion }: { from: string; run: ClockRun | null; reducedMotion: boolean }) {
  const [label, setLabel] = useState(from);
  const to = run?.to;
  const durationMs = run?.durationMs ?? 0;

  useEffect(() => {
    setLabel(from);
    if (!to) return;
    const start = parseClock(from);
    const span = minutesBetween(from, to);
    const show = (progress: number) => setLabel(formatClock(start + span * progress));

    if (reducedMotion) {
      const steps = 4;
      let step = 0;
      const id = window.setInterval(() => {
        step += 1;
        show(step / steps);
        if (step >= steps) window.clearInterval(id);
      }, durationMs / steps);
      return () => window.clearInterval(id);
    }

    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / durationMs, 1);
      show(p * p); // speeds up over time
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, durationMs, reducedMotion]);

  return <span className="phone__time">{label}</span>;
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

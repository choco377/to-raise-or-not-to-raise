import { useEffect, useRef } from 'react';
import { feed, type FeedPost } from '../../story/scenes/nightBefore.feed';
import { Avatar, FeedArtDefs, Icon, PostArt } from './feedArt';

/**
 * browse:    flick through posts every `flickEvery` ms
 * stop:      finish the current glide and come to rest
 * timelapse: scroll continuously, speeding up from `timelapse.startSpeed`
 *            to `timelapse.maxSpeed` (phone-screens per second) over `timelapse.rampMs`
 */
export type FeedMode = 'browse' | 'stop' | 'timelapse';

interface FeedProps {
  mode: FeedMode;
  /** ms between flicks */
  flickEvery: number;
  /** glide length (ms time constant) */
  glide: number;
  timelapse: { rampMs: number; startSpeed: number; maxSpeed: number };
  /** Reduced motion: the feed stays still. */
  reducedMotion: boolean;
}

/** How far each flick travels, as a fraction of the visible feed height (repeats). */
const FLICKS = [0.62, 0.86, 0.55, 0.92, 0.7, 0.8];

/**
 * The scrolling social feed inside the phone. Only this part moves; the status
 * bar, top bar and bottom navigation stay put.
 *
 * Scrolling is a requestAnimationFrame loop: every `flickEvery` ms a "flick"
 * moves the target down, and the feed glides toward it and eases to a stop,
 * like a thumb flick. In timelapse mode the target moves continuously and
 * faster and faster. The posts are rendered twice so the feed can loop.
 */
export default function Feed({ mode, flickEvery, glide, timelapse, reducedMotion }: FeedProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const storiesRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLDivElement>(null);
  const settings = useRef({ mode, flickEvery, glide, timelapse });
  const kick = useRef<() => void>(() => {});

  // The animation loop lives as long as the feed is on screen.
  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    let last = 0;
    let offset = 0;
    let target = 0;
    let flicks = 0;
    let sinceFlick = settings.current.flickEvery * 0.6; // first flick comes quickly
    let timelapseElapsed = 0;

    const step = (now: number) => {
      const s = settings.current;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;

      const visible = viewportRef.current?.clientHeight ?? 300;
      if (s.mode === 'browse') {
        sinceFlick += dt;
        if (sinceFlick >= s.flickEvery) {
          sinceFlick = 0;
          target += visible * FLICKS[flicks++ % FLICKS.length];
        }
      } else {
        sinceFlick = s.flickEvery * 0.6; // when browsing resumes, flick again soon
      }

      if (s.mode === 'timelapse') {
        timelapseElapsed += dt;
        const k = Math.min(timelapseElapsed / s.timelapse.rampMs, 1);
        const speed = s.timelapse.startSpeed + (s.timelapse.maxSpeed - s.timelapse.startSpeed) * k * k; // eases in
        target += (visible * speed * dt) / 1000;
      } else {
        timelapseElapsed = 0;
      }

      offset += (target - offset) * (1 - Math.exp(-dt / s.glide));
      // End the glide cleanly instead of creeping by fractions of a pixel.
      const settled = s.mode === 'stop' && Math.abs(target - offset) < 1.5;
      if (settled) offset = target;

      // Loop: once the first copy of the posts has scrolled past, jump back by one copy.
      const storiesH = storiesRef.current?.offsetHeight ?? 0;
      const setH = firstSetRef.current?.offsetHeight ?? 0;
      if (setH > 0 && offset > storiesH + setH) {
        offset -= setH;
        target -= setH;
      }

      if (trackRef.current) trackRef.current.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;

      // Stop the loop once the feed has come to rest; kick() restarts it.
      if (settled) {
        raf = 0;
        last = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    if (settings.current.mode !== 'stop') kick.current();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      kick.current = () => {};
    };
  }, [reducedMotion]);

  // Pass new settings to the running loop (and wake it up if it should move).
  useEffect(() => {
    settings.current = { mode, flickEvery, glide, timelapse };
    if (mode !== 'stop') kick.current();
  }, [mode, flickEvery, glide, timelapse]);

  const posts = feed.posts.map((post, i) => <Post key={i} post={post} />);

  return (
    <div className="feed" ref={viewportRef} aria-hidden="true">
      <FeedArtDefs />
      <div className="feed__track" ref={trackRef}>
        <div className="feed__stories" ref={storiesRef}>
          {feed.stories.map((story, i) => (
            <div key={story.user} className="feed-story">
              <span className={`feed-avatar feed-avatar--story${i === 0 ? ' feed-avatar--own' : ''}`}>
                <Avatar which={story.avatar} />
                {i === 0 && <span className="feed-avatar__plus">+</span>}
              </span>
              <span className="feed-story__name">{story.user}</span>
            </div>
          ))}
        </div>
        <div className="feed__set" ref={firstSetRef}>
          {posts}
        </div>
        <div className="feed__set">{posts}</div>
      </div>
    </div>
  );
}

function Post({ post }: { post: FeedPost }) {
  return (
    <div className="feed-post">
      <div className="feed-post__head">
        <span className="feed-avatar feed-avatar--post">
          <Avatar which={post.avatar} />
        </span>
        <span className="feed-post__user">{post.user}</span>
        <Icon name="more" className="feed-post__more" />
      </div>
      <div className="feed-post__media">
        <PostArt which={post.art} />
      </div>
      <div className="feed-post__actions">
        <Icon name="heart" />
        <Icon name="comment" />
        <Icon name="share" />
        <Icon name="bookmark" className="feed-post__bookmark" />
      </div>
      <div className="feed-post__text">
        <div className="feed-post__likes">{post.likes} likes</div>
        <div className="feed-post__caption">
          <span className="feed-post__caption-user">{post.user}</span> {post.caption}
        </div>
        <div className="feed-post__meta">{post.comments}</div>
        <div className="feed-post__meta feed-post__time">{post.time}</div>
      </div>
    </div>
  );
}

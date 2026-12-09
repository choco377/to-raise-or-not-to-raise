/**
 * Every timing in scene 1, in milliseconds (unless noted). Change the pacing here.
 *
 * Opening cutscene:
 *   fade in → feed scrolls (browseBeforeReminder) → reminder slides in,
 *   feed glides to a stop → hold (readReminder) → choices fade in
 */
export const NIGHT_BEFORE_TIMING = {
  /** Black → bedroom at the start of the scene. */
  fadeIn: 1400,
  /** How long the feed scrolls on its own before the reminder arrives. */
  browseBeforeReminder: 4500,
  /** From the reminder appearing until the choices fade in (the feed glides to a stop within ≈1.5 s, then ≈2 s of reading). */
  readReminder: 3600,
  /** Fade-in length of the choice buttons. */
  choicesFade: 800,

  /** Feed: time between thumb flicks while browsing. */
  flickEvery: 1250,
  /** Feed: how quickly each flick glides to a stop (higher = longer glide). */
  glide: 320,

  /** "Put your phone aside": the screen dims... */
  phoneDim: 1000,
  /** ...then the room fades to black, then the morning screen. */
  fadeToBlack: 1500,

  /**
   * "Scroll for a bit": one continuous timelapse, then fade to black → next morning.
   * Total ≈ timelapse + fadeToBlack ≈ 8.5 s. No click needed.
   */
  timelapse: 7000, // feed speeds up, clock races from 10:30 PM to lateTime, room goes dark
  timelapseFeedStart: 0.35, // feed speed at the start, in phone-screens per second
  timelapseFeedMax: 6, // feed speed at the end
  roomDarken: 5500, // how long the room takes to fade into darkness (phone stays lit)
  messageAfter: 2000, // "This action will have consequences…" starts fading in...
  messageFade: 1800, // ...over this long
};

/**
 * Every timing in scene 1, in milliseconds. Change the pacing here.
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
  /** Feed: time between flicks after choosing to keep scrolling (a little faster). */
  flickEveryScrolling: 900,
  /** Feed: how quickly each flick glides to a stop (higher = longer glide). */
  glide: 320,

  /** "Put your phone aside": the screen dims... */
  phoneDim: 1000,
  /** ...then the room fades to black, then the morning screen. */
  fadeToBlack: 1500,

  /** "Scroll for a bit": feed scrolls, then the message appears... */
  scrollBeforeMessage: 2600,
  /** ...and stays this long before Continue appears. */
  messageBeforeContinue: 2200,
};

/** Every timing for the morning after, in milliseconds. Change the pacing here. */
export const MORNING_TIMING = {
  /** "The next morning…" title card: fade in, hold, fade out, then the branch begins. */
  card: { fadeIn: 800, hold: 1400, fadeOut: 700 },

  /** Waking up late. */
  wokeLate: {
    fadeIn: 1200, // black → daylight bedroom
    blurClear: 1100, // sleepy blur clears over this long
    phoneAt: 1300, // the phone comes up into view...
    phoneRise: 900, // ...over this long
    readPhone: 5000, // time to notice "9:30 AM" and the notifications
    messageFade: 1400, // "Just one more video, you said." fades in
    tryAgainAfter: 2000, // pause after the message starts, then "Try again" appears
  },

  /** Arriving at the soccer field: look across the pitch, then turn around and look down. */
  field: {
    fadeIn: 1200, // black → looking across the field
    hold: 2000, // watch the warm-up before the camera moves
    move: 1800, // the whole camera move: pan sideways, then pan down
    sideUntil: 0.56, // the sideways pan uses the first 56% of the move...
    downFrom: 0.44, // ...the downward pan starts at 44%, overlapping it so there's no hard stop
    settle: 150, // the view is still and sharp; then the objects wake up
    crossfade: 700, // reduced motion: a short crossfade instead
    instructionFade: 900,
  },
};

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
    move: 3400, // the whole camera move: turning around, then tilting down (one smooth curve)
    turnUntil: 0.6, // the turn uses the first 60% of the move...
    tiltFrom: 0.32, // ...the tilt starts at 32% and runs to the end, overlapping smoothly
    settle: 300, // a beat after the camera stops, then the objects wake up
    crossfade: 1400, // reduced motion: the two views simply crossfade
    instructionFade: 900,
  },
};

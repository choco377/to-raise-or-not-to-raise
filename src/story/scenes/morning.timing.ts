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

  /** Arriving at the soccer field. */
  field: {
    fadeIn: 1500, // black → field
    establish: 2200, // look at the field before "Take a look around." appears
    instructionFade: 900,
  },
};

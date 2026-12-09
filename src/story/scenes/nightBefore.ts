import type { NightBeforeChoice } from '../gameState';

/**
 * Scene 1 wording. Edit text here; the visuals live in
 * src/screens/NightBeforeScreen.tsx and src/components/bedroom/.
 */
export const nightBefore = {
  /** Not shown on screen; read by screen readers as the scene's heading. */
  heading: 'The night before',

  phone: {
    time: '10:30 PM',
    /** Where the clock ends up after "Scroll for a bit" (the timelapse). */
    lateTime: '3:07 AM',
    reminder: {
      title: 'Soccer game',
      when: 'Tomorrow, 8:00 AM',
    },
  },

  choices: [
    { id: 'sleep', label: 'Put your phone aside and try to sleep.' },
    { id: 'scroll', label: 'Scroll for a bit, then go to bed.' },
  ] satisfies { id: NightBeforeChoice; label: string }[],

  /** Fades in during the late-night scrolling timelapse. */
  consequence: 'This action will have consequences…',
};

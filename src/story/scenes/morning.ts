/** Wording for the morning after. Edit text here. */

/** One notification on the lock screen. `kind` picks the icon. */
export interface LockNotification {
  kind: 'message' | 'call' | 'alarm';
  title?: string;
  body: string;
}

/** Branch 1 ("Scroll for a bit"): waking up late. A dead end; the player tries again. */
export const wokeLate = {
  /** Not shown on screen; read by screen readers as the scene's heading. */
  heading: 'The next morning, in bed',
  lockScreen: {
    time: '9:30 AM',
    /** Already waiting when the player wakes up, top to bottom. */
    notifications: [
      { kind: 'message', title: 'Unknown Number', body: 'where are you' },
      { kind: 'call', title: 'Referee crew', body: '2 missed calls' },
      { kind: 'alarm', body: 'Missed alarm — 7:00 AM' },
      { kind: 'alarm', body: 'Missed alarm — 7:15 AM' },
      { kind: 'alarm', body: 'Missed alarm — 7:30 AM' },
    ] satisfies LockNotification[],
  },
  message: 'Just one more video, you said.',
  tryAgain: 'Try again',
};

export type FieldObjectId = 'ball' | 'clipboard' | 'flag';

/** Branch 2 ("Put your phone aside"): arriving at the soccer field. */
export const field = {
  heading: 'The soccer field, before the match',
  instruction: 'Take a look around.',
  /** Hover / focus name tags on the objects lying on the grass. */
  labels: {
    ball: 'Soccer ball',
    clipboard: 'Clipboard',
    flag: 'Assistant referee flag',
  } satisfies Record<FieldObjectId, string>,

  /** The clipboard, seen up close: the match sheet. */
  clipboard: {
    match: 'Northbridge FC vs. Riverside United',
    details: ['Kickoff: 8:00 AM', 'Final regular-season match'],
    text: 'Two of the biggest clubs at this level, Northbridge and Riverside have spent the season competing near the top of the standings. Their rivalry comes from years of close games and fighting for the same trophies. Today, the winner earns a higher seed in the playoffs.',
  },

  ball: {
    title: 'Soccer ball',
    paragraphs: [
      'Soccer is played between two teams of 11 players, including a goalkeeper on each side. Each team tries to score by getting the ball into the other team’s goal. Whoever scores more goals wins.',
      'The match lasts 90 minutes, split into two 45-minute halves. The referee can add time at the end of each half to make up for stoppages.',
    ],
  },

  flag: {
    title: 'Your flag',
    paragraphs: [
      'You’re the assistant referee. You’ll watch the touchline and help the center referee make calls. In this game, your most important responsibility is calling offsides.',
    ],
    whatIsOffside: 'What is offsides?',
    skip: 'Skip',
  },

  closeLabel: 'Close',
};

/** Temporary stop before the tutorial is built ("What is offsides?"). */
export const howToPlay = {
  text: 'Your flag. Your call.',
  backToField: 'Back to field',
};

/** Temporary stop before the match is built ("Skip"). */
export const kickoff = {
  text: 'Ready for kickoff.',
  backToField: 'Back to field',
};

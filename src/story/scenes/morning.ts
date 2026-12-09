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
  objects: {
    ball: {
      label: 'Soccer ball',
      title: 'Soccer ball',
      text: 'Two teams. Two goals. Score more than the other team to win.',
    },
    clipboard: {
      label: 'Clipboard',
      title: 'Clipboard',
      text: 'Rivalry game. The winner advances to the playoffs.',
    },
    flag: {
      label: 'Assistant referee flag',
      title: 'Your flag',
      text: 'You’re the assistant referee. You’ll watch the touchline and help the center referee make calls, including offside.',
    },
  } satisfies Record<FieldObjectId, { label: string; title: string; text: string }>,
  howToPlayButton: 'How to play',
  closeLabel: 'Close',
};

/** Temporary stop before the tutorial is built. */
export const howToPlay = {
  text: 'Your flag. Your call.',
  backToField: 'Back to field',
};

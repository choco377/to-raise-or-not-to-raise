/** Wording for the offside tutorial and practice. Edit text here. */

export const offsideLabels = {
  passer: 'Passer',
  receiver: 'Receiver',
  goalkeeper: 'Goalkeeper',
  secondLast: 'Second-last opponent',
  line: 'Offside line',
  ballLine: 'Ball',
  attack: 'Red attacks',
  goal: 'Blue’s goal',
  passMoment: 'Moment of the pass',
  beyond: 'Beyond the line',
  behind: 'Behind the line',
  level: 'Level',
  behindBall: 'Behind the ball',
  levelOnside: 'Level = onside',
};

export type TutorialStepId = 'setup' | 'line' | 'offside' | 'onside' | 'notes';

export interface TutorialStep {
  id: TutorialStepId;
  title: string;
  /** Shown from the start of the step. */
  caption: string[];
  /** Shown while the demonstration is paused at the pass (demos only). */
  atPass?: string;
  /** Shown once the play has finished (demos only). */
  after?: string;
  /** For the demos: which way the flag goes. */
  flag?: 'up' | 'down';
}

export const tutorial = {
  heading: 'What is offside?',
  steps: [
    {
      id: 'setup',
      title: 'The setup',
      caption: [
        'Red attacks toward Blue’s goal. Blue defends it.',
        'The goalkeeper is the blue player nearest the goal. The next one is the second-last opponent.',
      ],
    },
    {
      id: 'line',
      title: 'The invisible line',
      caption: [
        'Picture a line across the field through the second-last opponent.',
        'Watch where the receiver is when their teammate plays the ball.',
      ],
    },
    {
      id: 'offside',
      title: 'Offside',
      caption: ['Watch the moment the ball is passed.'],
      atPass: 'At the pass, the receiver is beyond the ball and the line.',
      after: 'The receiver was beyond the line when the pass was played, then got involved by playing the ball. Raise the flag.',
      flag: 'up',
    },
    {
      id: 'onside',
      title: 'Onside',
      caption: ['Same idea. Watch the moment of the pass.'],
      atPass: 'At the pass, the receiver is behind the line.',
      after: 'The receiver was onside when the pass was played. Running past the defenders afterward is allowed. Keep the flag down.',
      flag: 'down',
    },
    {
      id: 'notes',
      title: 'Good to know',
      caption: [
        'Level with the second-last opponent is onside.',
        'Level with or behind the ball is onside.',
        'Position alone is not an offence; the player must become involved in play.',
        'These examples cover ordinary passes in the opponents’ half.',
      ],
    },
  ] satisfies TutorialStep[],
  back: 'Back',
  next: 'Next',
  replay: 'Replay',
  tryIt: 'Try it yourself',
  backToField: 'Back to field',
  stepOf: (n: number, total: number) => `${n} of ${total}`,
  flagUp: 'Flag up',
  flagDown: 'Flag down',
};

export const practice = {
  heading: 'Try it yourself',
  exampleOf: (n: number, total: number) => `Example ${n} of ${total}`,
  prompt: 'Watch the pass. Make your call once the ball is played.',
  locked: 'Call made. Watch the play finish.',
  raise: 'Raise the flag',
  keepDown: 'Keep the flag down',
  correct: 'Correct',
  notQuite: 'Not quite',
  replay: 'Replay',
  next: 'Next example',
  done: 'That’s all four examples.',
  again: 'Practice again',
  startMatch: 'Start Match',
  backToField: 'Back to field',
  backToTutorial: 'Back to the explanation',
};

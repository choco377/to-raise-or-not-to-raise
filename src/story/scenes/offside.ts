/** Wording for the offside tutorial and practice. Edit text here. */

export const offsideLabels = {
  passer: 'Passer',
  receiver: 'Receiver',
  keeper: 'GK',
  secondLast: 'Second-last opponent',
  line: 'Offside line',
  ballLine: 'Line follows the ball',
  /** On the field: the attacking direction (with an arrow) and the goal. */
  attack: 'Blue attacks',
  goal: 'Red goal',
  passMoment: 'Moment of the pass',
  beyond: 'Beyond the line',
  behind: 'Behind the line',
  level: 'In line',
  behindBall: 'Behind the ball',
};

export type TutorialStepId = 'setup' | 'offside' | 'onside' | 'ball';

/** The guided explanation: four short steps. Replay and Next are always available. */
export const tutorial = {
  heading: 'What is offside?',
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  steps: {
    setup: {
      title: 'What is offside?',
      lines: [
        'An attacker is onside if they are in line with or behind the second-last opponent when the ball is played, or in line with or behind the ball.',
        'The dashed offside line runs parallel to the goal line, through whichever is closer to the goal: the ball or the second-last opponent.',
        'Here, the goalkeeper is last and the red defender is second-last. The defender is closer to the goal than the ball, so the line runs through the defender.',
      ],
      note: 'Being in an offside position only becomes an offence when the player gets involved in play.',
    },
    offside: {
      title: 'Example 1: offside',
      atPass: 'Already beyond the line when the pass is played.',
      verdict: 'Offside. The receiver was beyond the line when the pass was played, then became involved by playing the ball.',
    },
    onside: {
      title: 'Example 2: onside',
      atPass: 'Still behind the line when the pass is played.',
      verdict: 'Onside. The receiver was behind the line when the pass was played. Running beyond it afterward is allowed.',
      compare: 'Both passes ended beyond the defender. The difference was when the receiver made their run.',
    },
    ball: {
      title: 'Example 3: behind the ball',
      verdict: 'Onside. When the pass was played, the receiver was behind the ball—even though they were beyond the defender.',
    },
  },
  replay: 'Replay',
  next: 'Next',
  previous: 'Previous',
  tryIt: 'Try it yourself',
  skip: 'Skip to the match',
  backToField: 'Back to field',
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

/** Wording for the offside tutorial and practice. Edit text here. */

export const offsideLabels = {
  passer: 'Passer',
  receiver: 'Receiver',
  keeper: 'GK',
  secondLast: 'Second-last opponent',
  line: 'Offside line',
  ballLine: 'Line follows the ball',
  /** The strip above the field (blue always attacks, toward red's goal). */
  attack: 'Blue attacks',
  goal: 'Red’s goal',
  passMoment: 'Moment of the pass',
  beyond: 'Beyond the line',
  behind: 'Behind the line',
  level: 'Level',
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
        'The line follows the second-last opponent. Here, that’s the red defender.',
        'What matters is where the blue receiver is when their teammate plays the ball.',
        'We count the last two opponents, including the goalkeeper. In these examples, the goalkeeper is closest to the goal, so the red outfield defender is the second-last opponent.',
      ],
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
      title: 'When the ball is ahead',
      both: 'The attacker must be beyond BOTH the ball and the second-last opponent to be in an offside position.',
      followsBall: 'If the ball is closer to the goal than the second-last opponent, the line follows the ball instead.',
      atPass: 'A receiver who is level with or behind the ball when it is played is onside.',
      verdict: 'Onside. The receiver was beyond the defender but behind the ball when it was played. Keep the flag down.',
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

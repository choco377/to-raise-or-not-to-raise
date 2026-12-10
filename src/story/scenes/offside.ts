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

/** The guided explanation: one simple through ball, shown offside and then onside. */
export const tutorial = {
  heading: 'What is offside?',
  intro: [
    'The line follows the second-last opponent. Here, that’s the red defender.',
    'What matters is where the blue receiver is when their teammate plays the ball.',
  ],
  keeperNote: 'The goalkeeper is off the diagram, closer to the goal, so the red defender is the second-last opponent.',
  start: 'Watch the pass',
  tags: {
    defender: 'Defender',
    passer: 'Passer',
    receiver: 'Receiver',
    attack: 'Blue attacks',
    goal: 'Goal and goalkeeper',
    goalShort: 'Goal',
  },
  offside: {
    title: 'Example 1: offside',
    atPass: 'Already beyond the line when the pass is played.',
    verdict: 'Offside. The receiver was beyond the line when the pass was played, then became involved by playing the ball.',
    next: 'See the onside version',
  },
  onside: {
    title: 'Example 2: onside',
    atPass: 'Still behind the line when the pass is played.',
    verdict: 'Onside. The receiver was behind the line when the pass was played. Running beyond it afterward is allowed.',
  },
  compare: 'Both passes ended beyond the defender. The difference was when the receiver made their run.',
  replay: 'Replay',
  replayOffside: 'Replay offside',
  replayOnside: 'Replay onside',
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

/**
 * The ending: later that night, the personal narrative, the audience reflection and the
 * closing "The End". All the wording is here, so the personal writing can be revised
 * without touching the screens. Timings are in ENDING_T below.
 */
import { BRANCHES } from './confrontation';
import { OUTCOMES } from './confrontation2';
import { memory } from './memory';
import type { GameState } from '../gameState';

export const ending = {
  later: {
    heading: 'Later that night',
    card: 'Later that night.',
    question: 'What do you remember more clearly?',
    choices: {
      positions: 'The position of the players.',
      dialogue: 'What they said to you.',
    },
  },

  /** The turn from the audience's experience to mine. */
  opening: 'I referee soccer games almost every weekend.',

  /** One passage per page. `art` picks the small illustration under it (null: none). */
  passages: [
    {
      id: 'p1',
      text: 'I’ve made calls that I was completely confident in, and I’ve made calls that I knew I got wrong. I’ve gotten yelled at for both.',
      art: 'flagRaised',
    },
    {
      id: 'p2',
      text: 'What’s funny is that the same person who was questioning whether I even knew the rules could be telling me I made a good call a few minutes later.',
      art: 'twoMoments',
    },
    {
      id: 'p3',
      text: 'I don’t think I was ever that bothered by someone disagreeing with a call. I think what bothered me more was how quickly they seemed to make up their mind about me because of it.',
      art: 'alone',
    },
    {
      id: 'p4',
      text: 'I wanted to explain myself. Sometimes, even after they had walked away, I was still thinking about what I could’ve said differently.',
      art: 'unfinished',
    },
    {
      id: 'p5',
      text: 'But I also started wondering how often I’ve done the same thing to someone else.',
      art: null,
    },
  ] as { id: string; text: string; art: 'flagRaised' | 'twoMoments' | 'alone' | 'unfinished' | null }[],

  reflect: {
    question: 'Have you ever been judged by a single moment?',
    choices: { yes: 'Yes.', unsure: 'I’m not sure.' },
    followUp: {
      yes: 'Did you get the chance to explain yourself?',
      unsure: 'Think about a time someone misunderstood something you did.',
    },
    final: 'When was the last time you made up your mind about someone before giving them that chance?',
  },

  /** The last words on screen, appearing word by word under the flag. */
  memoir: 'The End',
  playAgain: 'Play Again',
  leftOut: 'What I Left Out',

  /** Labels for the quiet page arrows (screen readers / tooltips). */
  nav: { back: 'Previous', next: 'Next' },
  /** Illustration descriptions (screen readers). */
  art: {
    flagRaised: 'A flag being raised, with red and blue players in the distance.',
    twoMoments: 'The same player twice: frustrated, then giving a thumbs-up.',
    alone: 'The assistant referee alone on the touchline while the players walk away.',
    unfinished: 'An unfinished speech bubble with an ellipsis, fading away.',
  },
};

/** Timing (ms). */
export const ENDING_T = {
  later: {
    /** After the field fades to black. */
    blackHold: 2000,
    cardIn: 900,
    cardHold: 2000,
    cardOut: 800,
    /** The bedroom fades in... */
    roomIn: 1800,
    /** ...a brief pause, then the question; the choices just after. */
    questionAfter: 1400,
    choicesAfter: 800,
  },
  /** "The position of the players.": two fragments of the second play, gone before the pass. */
  positions: {
    darken: 900,
    /** Times on the second incident's live timeline (the pass is at 5600). */
    frag1: [3300, 4500] as [number, number],
    frag1Ms: 2000,
    gap: 650,
    frag2: [4750, 5330] as [number, number],
    frag2Ms: 2100,
    fadeMs: 600,
    back: 1400,
  },
  /** "What they said to you.": lines appear and fade against the darkened room. */
  dialogue: {
    darken: 900,
    lineEvery: 1800,
    lineIn: 700,
    lineHold: 2000,
    lineOut: 1200,
    back: 1400,
  },
  /** Back in the room for a moment, then the room fades into paper. */
  toPaper: { pause: 1700, fade: 2600 },
  narrative: {
    /** The flag, then the first line. */
    flagIn: 1000,
    openingTextAt: 700,
    textIn: 800,
    /** Ignore a second advance this soon after the last one (double taps). */
    minGap: 280,
  },
  reflect: {
    /** The follow-up stays this long before the final question... */
    thinkMs: 6500,
    /** ...though you can move on sooner. */
    canSkipAfter: 1500,
    /** The quiet "next" arrow under the final question fades in after this. */
    finalHintAfter: 4000,
  },
  memoir: {
    flagIn: 1100,
    wordsFrom: 1500,
    wordEvery: 420,
    wordFade: 1000,
    /** After the last word has appeared. */
    playAgainAfter: 2600,
  },
};

/**
 * "What they said to you.": two or three lines from the confrontations this player
 * actually went through (and the memory after the first call).
 */
export function rememberedLines(game: GameState): string[] {
  const firstTeam = game.confrontation?.team ?? (game.match1?.decision === 'down' ? 'blue' : 'red');
  const firstCorrect = game.match1?.correct ?? firstTeam === 'red';
  const outcome = game.confrontation2?.outcome;
  const say = (lines: { who: string; text: string }[], who: string, nth = 0) => lines.filter((l) => l.who === who)[nth]?.text;

  // the first confrontation: "How is that offside?" (Red) or "Were you even watching?" (Blue)
  const first = firstTeam === 'red' ? say(BRANCHES.red.lines, 'r7') : say(BRANCHES.blue.lines, 'b2');
  const out: (string | undefined)[] = [first];
  if (!outcome) {
    if (!firstCorrect) out.push(memory.horrible);
    return out.filter((s): s is string => !!s);
  }
  const lines = OUTCOMES[outcome].lines;
  switch (outcome) {
    case 'A': // both raised: "He was on!" … "Good call, ref."
      out.push(say(lines, 'b4'), say(lines, 'r9'));
      break;
    case 'B': // raised, then down: "You called ours!" / "Are you serious?"
      out.push(say(lines, 'r9', 0), say(lines, 'r9', 2));
      break;
    case 'C': // down, then raised: "You let theirs go!" … "Good call."
      out.push(say(lines, 'b4', 0), say(lines, 'r9'));
      break;
    case 'D': // both down: "That was a horrible call." … "Good call, ref!"
      out.push(memory.horrible, say(lines, 'b4'));
      break;
  }
  return out.filter((s): s is string => !!s).slice(0, 3);
}

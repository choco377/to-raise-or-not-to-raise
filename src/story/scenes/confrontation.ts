/**
 * After the first offside call: the confrontation on the touchline, your response,
 * and its aftermath. Edit wording, timing and staging here.
 *
 * You are the assistant referee, standing just outside the near touchline, looking
 * across the pitch (world coordinates as in match1.ts: x along the touchline toward
 * blue's goal, z across the pitch from your touchline, in metres).
 *
 * Two branches, depending on the call:
 *   'red'  — the flag went up: play was stopped, and the red team comes at you.
 *   'blue' — the flag stayed down: red scored, and the blue team comes at you.
 * The other team is off to one side (you can look at them).
 */
import type { Key } from './match1';
import type { Arms, Look } from '../../components/match/MatchView';
import type { BubbleStyle } from '../../components/SpeechBubble';

export type Confronting = 'red' | 'blue';
export type Response = 'explain' | 'ignore';

export const confrontation = {
  heading: 'After the call',
  choices: { explain: 'Explain your decision.', ignore: 'Ignore them and move on.' } as Record<Response, string>,
  remember: 'Try to remember what happened.',
  look: { left: 'Look left', right: 'Look right', back: 'Look back at the players' },
  you: 'You',
  /** Names used for screen readers only. */
  names: {
    r9: 'Red number 9',
    r7: 'Red number 7',
    r11: 'Red number 11',
    b4: 'Blue number 4',
    b5: 'Blue number 5',
    b2: 'Blue number 2',
    b3: 'Blue number 3',
    'red-coach': 'The red coach',
    'blue-coach': 'The blue coach',
    referee: 'The referee',
  } as Record<string, string>,
};

/** Easy-to-adjust timing (ms). */
export const CONFRONT_T = {
  fadeIn: 500,
  flagDown: 900, // (flag up) your flag comes down after the whistle
  lookFrom: 4500, // the arrow to look at the other team appears
  choicesAt: 6200, // the two choices fade in
  idleFrom: 6200, // after this, people fidget between a few poses
  extraFrom: 2600, // after the choices appear: the first extra comment...
  extraEvery: 4300, // ...and then one every so often (each used once)
  lookTurnMs: 950, // turning your head to look, and back
  /** Aftermath, from the end of your response. */
  end: {
    lowerFrom: 700, // the view starts lowering toward your flag
    lowerMs: 3400,
    silenceFrom: 2600, // the noise has faded right down
    rememberAt: 5800, // "Try to remember what happened." appears
  },
};

export interface Track {
  /** Path: [time, x, z] (ms from the start of this part). A response track starts where the person is. */
  keys: Key[];
  /** Poses: [time, look] — each holds until the next. */
  looks: [number, Look][];
}

export interface Actor {
  id: string;
  team: 'red' | 'blue' | 'referee';
  role?: 'keeper';
  kind?: 'player' | 'coach';
  mark?: 'headband' | 'armband';
  number?: number;
  height?: number;
  /** Voice pitch (Hz). */
  pitch: number;
  /** The opening: absolute time from the start of the scene. */
  build: Track;
  /** While waiting for your response: cycles through these poses. */
  idle?: Look[];
  idleEvery?: number;
  /** Your response (time from the moment you choose). */
  explain?: Partial<Track>;
  ignore?: Partial<Track>;
  /** On the other team: glances at you once when you first look their way. */
  glances?: boolean;
  /** On the other team (you look toward them). */
  other?: boolean;
}

export interface Line {
  at: number;
  who: string;
  text: string;
  /** How long the bubble stays (ms); default from the length of the line. */
  hold?: number;
  /** Bubble: 'shout' (big, jagged), 'loud' (larger oval), 'normal'. Default: from the words. */
  style?: BubbleStyle;
  /** The speaker's gesture while saying it (eases in, holds, then back to their pose). */
  gesture?: Arms;
  /** A brief shake of the head with it. */
  shake?: boolean;
}

/** How strongly a line is said, when the data doesn't say. */
export function styleOf(l: Line): BubbleStyle {
  if (l.style) return l.style;
  const letters = l.text.replace(/[^A-Za-z]/g, '');
  if (letters.length > 1 && letters === letters.toUpperCase()) return 'shout';
  return /!/.test(l.text) ? 'loud' : 'normal';
}

export interface Branch {
  /** Where you stand (just outside the near touchline). */
  ar: { x: number; z: number };
  /** Where the ball lies. */
  ball: [number, number];
  /** Which way you can look to see the other team (none: no look-away). */
  lookDir?: 'left' | 'right';
  cast: Actor[];
  lines: Line[];
  /** Occasional extra comments while you decide (each once). */
  extras: Line[];
  explain: { yours: string; typeMs: number; lines: Line[]; endAt: number };
  ignore: { lines: Line[]; whistleAt?: number; endAt: number };
}

/** Where you stand (blue branch): just outside the near touchline, near the penalty area. */
export const AR_POS = { x: 38, z: -1 };

const angry = (o: Look = {}): Look => ({ face: 'angry', ...o });

/* =================================================================== */
/*  The flag went up: the red team                                      */
/* =================================================================== */
const RED_STAGED: Branch = {
  ar: AR_POS,
  ball: [41.6, 7.1],
  lookDir: 'right',
  cast: [
    {
      // the receiver: stops, turns to you, then comes right up to you
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165,
      build: {
        keys: [[0, 40.8, 7.4], [900, 40.8, 7.4], [2900, 39.4, 3.7], [4800, 38.15, 0.65]],
        looks: [[0, { back: true }], [450, angry({ arms: 'palms', talk: true })], [1500, angry()], [4800, angry({ arms: 'palms', lean: 0.6 })]],
      },
      idle: [angry({ arms: 'hips', lean: 0.4 }), angry({ arms: 'down', tilt: -4 }), angry({ arms: 'pointBack', lean: 0.3 }), { face: 'frown', arms: 'hips', shake: 0.8, tilt: 3 }],
      idleEvery: 3600,
      explain: {
        keys: [[0, 38.15, 0.65], [3900, 38.15, 0.65], [6200, 39.2, 4.8], [12000, 41, 10]],
        looks: [[0, angry({ arms: 'hips', lean: 0.5 })], [1300, { face: 'shout', arms: 'palms', lean: 0.8, talk: true }], [2700, angry({ arms: 'down', shake: 1 })], [3900, { back: true }], [5200, { back: true, arms: 'up' }], [6000, { back: true }]],
      },
      ignore: {
        keys: [[0, 38.15, 0.65], [5800, 38.15, 0.65], [7400, 38.7, 3.4], [9000, 39.1, 4.6], [14000, 41, 10]],
        looks: [[0, angry({ arms: 'palms', lean: 0.5 })], [500, { face: 'shout', arms: 'palms', lean: 0.7, talk: true }], [1600, angry({ arms: 'hips', lean: 0.4 })], [5800, { back: true }], [7400, { face: 'frown', arms: 'hips', shake: 1 }], [8700, { back: true }]],
      },
    },
    {
      // the passer: throws his arms up, then comes over from the left
      id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195,
      build: {
        keys: [[0, 29.5, 11.2], [1600, 29.5, 11.2], [3900, 34.4, 4.6], [5400, 36.15, 2.0]],
        looks: [[0, { back: true }], [650, angry({ arms: 'up' })], [1700, angry()], [5400, { face: 'frown', arms: 'hips' }]],
      },
      idle: [{ face: 'frown', arms: 'hips', tilt: 5 }, angry({ arms: 'down' }), angry({ arms: 'fling' }), { face: 'frown', arms: 'cross', shake: 0.8 }],
      idleEvery: 4200,
      explain: {
        keys: [[0, 36.15, 2.0], [1200, 36.15, 2.0], [5200, 31.5, 8.5], [12000, 27, 12]],
        looks: [[0, { face: 'frown', arms: 'hips' }], [600, { face: 'frown', arms: 'hips', shake: 1 }], [1200, { back: true }]],
      },
      ignore: {
        keys: [[0, 36.15, 2.0], [4700, 36.15, 2.0], [8800, 31.5, 8.5], [15000, 27, 12]],
        looks: [[0, { face: 'frown', arms: 'hips' }], [1600, angry({ arms: 'palms', lean: 0.4, talk: true })], [3000, { face: 'frown', arms: 'hips' }], [4700, { back: true }]],
      },
    },
    {
      // a teammate arriving from the right, ending up just behind #9
      id: 'r11', team: 'red', number: 11, height: 1.05, pitch: 140,
      build: {
        keys: [[0, 46.5, 12], [2100, 46.5, 12], [4100, 41.2, 6.6], [5700, 36.4, 4.2]],
        looks: [[0, { back: true }], [1700, angry()], [5700, angry({ arms: 'palms', shake: 0.8 })]],
      },
      idle: [angry({ arms: 'cross' }), { face: 'frown', arms: 'cross', tilt: -5 }, angry({ arms: 'toRef' }), angry({ arms: 'down', shake: 0.7 })],
      idleEvery: 3900,
      explain: {
        keys: [[0, 36.4, 4.2], [3100, 36.4, 4.2], [7000, 34, 10], [12000, 32, 14]],
        looks: [[0, angry({ arms: 'cross' })], [2300, angry({ arms: 'palms', talk: true })], [3100, { back: true }]],
      },
      ignore: {
        keys: [[0, 36.4, 4.2], [5200, 36.4, 4.2], [9200, 34, 10], [15000, 32, 14]],
        looks: [[0, angry({ arms: 'cross' })], [2800, { face: 'frown', arms: 'cross', shake: 1 }], [5200, { back: true }]],
      },
    },
    {
      // the red coach, across the pitch on the far touchline
      id: 'red-coach', team: 'red', kind: 'coach', height: 1.02, pitch: 118,
      build: {
        keys: [[0, 21, 71.6], [6000, 21.8, 71.4]],
        looks: [[0, angry()], [1300, { face: 'shout', arms: 'wave', talk: true }], [3500, angry({ arms: 'wave' })]],
      },
      idle: [angry({ arms: 'wave' }), angry({ arms: 'hips' }), angry({ arms: 'down' }), { face: 'shout', arms: 'point' }],
      idleEvery: 3700,
      explain: { looks: [[0, angry({ arms: 'hips' })], [4000, angry({ arms: 'cross' })]] },
      ignore: { looks: [[0, angry({ arms: 'hips' })], [5000, angry({ arms: 'cross' })]] },
    },
    {
      // the center referee
      id: 'referee', team: 'referee', pitch: 122,
      build: { keys: [[0, 32.5, 16.6], [6000, 32.6, 16.2]], looks: [[0, { face: 'flat' }]] },
      ignore: {
        keys: [[0, 32.6, 16.2], [1000, 32.6, 16.2], [4000, 36.9, 3.9], [6400, 36.9, 3.9], [12000, 33, 12]],
        looks: [[0, { face: 'flat' }], [4000, { face: 'flat', arms: 'calm', talk: true }], [5400, { face: 'flat', arms: 'point' }], [6400, { back: true }]],
      },
    },
    // ---- the other team: blue, quietly getting back into position ----
    {
      id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 175, other: true, glances: true,
      build: { keys: [[0, 38.8, 8.0], [1500, 38.8, 8.0], [10000, 44, 13], [22000, 46, 15]], looks: [[0, { face: 'flat' }], [1500, { back: true }]] },
    },
    {
      id: 'b5', team: 'blue', number: 5, height: 0.97, pitch: 150, other: true,
      build: { keys: [[0, 33, 15], [1800, 33, 15], [8000, 43, 15], [20000, 47, 16]], looks: [[0, { face: 'flat' }], [1800, { back: true }]] },
    },
    {
      id: 'b3', team: 'blue', number: 3, height: 1.02, pitch: 160, other: true,
      build: { keys: [[0, 41.5, 21], [2500, 41.5, 21], [12000, 46.5, 17.5], [24000, 48, 16]], looks: [[0, { face: 'flat' }], [2500, { back: true }]] },
    },
    {
      id: 'keeper', team: 'blue', role: 'keeper', number: 1, height: 1.06, pitch: 130, other: true,
      build: { keys: [[0, 49.6, 25.2], [12000, 51.3, 30.5]], looks: [[0, { face: 'flat' }], [2500, { back: true }], [11000, { face: 'flat' }]] },
    },
    {
      id: 'blue-coach', team: 'blue', kind: 'coach', height: 0.98, pitch: 128, other: true,
      build: { keys: [[0, 55, 71.6]], looks: [[0, { face: 'flat', arms: 'cross' }]] },
    },
  ],
  lines: [
    { at: 1100, who: 'r9', text: 'WHAT?!', gesture: 'disbelief' },
    { at: 1900, who: 'red-coach', text: 'He was on! He was on!', hold: 2200, style: 'shout', gesture: 'wave' },
    { at: 2600, who: 'r7', text: 'How is that offside?', style: 'loud', gesture: 'palms' },
    { at: 3900, who: 'r11', text: 'Are you kidding me?', style: 'loud', gesture: 'disbelief' },
    { at: 5000, who: 'r9', text: 'I was behind him!', hold: 2000, gesture: 'pointBack' },
  ],
  extras: [
    { at: 0, who: 'r7', text: 'Come on, lino!', gesture: 'fling' },
    { at: 0, who: 'red-coach', text: 'That’s a joke!', gesture: 'wave' },
    { at: 0, who: 'r11', text: 'Watch the game!', gesture: 'pointBack' },
    { at: 0, who: 'r9', text: 'Every time!', gesture: 'toRef', shake: true },
  ],
  explain: {
    yours: 'He was already past the defender when the ball was—',
    typeMs: 27,
    lines: [
      { at: 1300, who: 'r9', text: 'No, he wasn’t!', style: 'shout', gesture: 'fling', shake: true },
      { at: 2300, who: 'r11', text: 'Come on, that’s ridiculous.', gesture: 'palms', shake: true },
    ],
    endAt: 5600,
  },
  ignore: {
    lines: [
      { at: 500, who: 'r9', text: 'Seriously?', gesture: 'palms' },
      { at: 1600, who: 'r7', text: 'You’re not even going to explain it?', hold: 2200, gesture: 'palms' },
      { at: 2800, who: 'r11', text: 'Unbelievable.', gesture: 'hips', shake: true },
      { at: 4100, who: 'referee', text: 'That’s enough. Back up.', hold: 2000, gesture: 'calm' },
    ],
    whistleAt: 3700,
    endAt: 8200,
  },
};

/* =================================================================== */
/*  The flag stayed down: the blue team                                 */
/* =================================================================== */
const BLUE: Branch = {
  ar: AR_POS,
  ball: [53.6, 36],
  lookDir: 'left',
  cast: [
    {
      // the second-last defender: arm up straight away, then comes right up to you
      id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 172,
      build: {
        keys: [[0, 43, 18.4], [1300, 43, 18.4], [3500, 40.4, 6.6], [5000, 38.25, 0.65]],
        looks: [[0, { face: 'shout', arms: 'appeal', talk: true }], [1300, angry({ arms: 'appeal' })], [2300, angry()], [5000, { face: 'shout', arms: 'point', lean: 0.6 }]],
      },
      idle: [angry({ arms: 'hips', lean: 0.4 }), angry({ arms: 'down', tilt: 4 }), angry({ arms: 'pointBack', lean: 0.3 }), { face: 'frown', arms: 'hips', shake: 0.8, tilt: -3 }],
      idleEvery: 3500,
      explain: {
        keys: [[0, 38.25, 0.65], [3900, 38.25, 0.65], [6200, 39.6, 5], [12000, 42.5, 11]],
        looks: [[0, angry({ arms: 'hips', lean: 0.5 })], [1300, { face: 'shout', arms: 'palms', lean: 0.8, talk: true }], [2700, angry({ arms: 'down', shake: 1 })], [3900, { back: true }], [5200, { back: true, arms: 'up' }], [6000, { back: true }]],
      },
      ignore: {
        keys: [[0, 38.25, 0.65], [5800, 38.25, 0.65], [7400, 38.8, 3.4], [9000, 39.4, 4.8], [14000, 42.5, 11]],
        looks: [[0, angry({ arms: 'palms', lean: 0.5 })], [500, { face: 'shout', arms: 'palms', lean: 0.7, talk: true }], [1600, angry({ arms: 'hips', lean: 0.4 })], [5800, { back: true }], [7400, { face: 'frown', arms: 'hips', shake: 1 }], [8700, { back: true }]],
      },
    },
    {
      // the goalkeeper, frustrated, stays near the goal
      id: 'keeper', team: 'blue', role: 'keeper', number: 1, height: 1.06, pitch: 132,
      build: {
        keys: [[0, 50.3, 27.8], [3200, 49.6, 25.6]],
        looks: [[0, angry()], [700, angry({ arms: 'headHands' })], [2400, { face: 'shout', arms: 'palms' }], [4200, angry({ arms: 'hips' })]],
      },
      idle: [angry({ arms: 'hips' }), angry({ arms: 'down' }), angry({ arms: 'palms' })],
      idleEvery: 4600,
      explain: { looks: [[0, angry({ arms: 'hips' })], [3000, { back: true }]] },
      ignore: { looks: [[0, angry({ arms: 'hips' })], [4500, { back: true }]] },
    },
    {
      id: 'b5', team: 'blue', number: 5, height: 0.96, pitch: 150,
      build: {
        keys: [[0, 35.5, 13.4], [1500, 35.5, 13.4], [3600, 37.4, 7.4], [5400, 39.6, 4.2]],
        looks: [[0, angry({ arms: 'up' })], [1500, angry()], [5400, angry({ arms: 'hips', shake: 0.8 })]],
      },
      idle: [angry({ arms: 'hips' }), { face: 'frown', arms: 'down', tilt: -5 }, angry({ arms: 'fling' }), { face: 'frown', arms: 'hips', shake: 0.8 }],
      idleEvery: 4300,
      explain: {
        keys: [[0, 39.6, 4.2], [1200, 39.6, 4.2], [5200, 42.5, 10], [12000, 45, 14]],
        looks: [[0, { face: 'frown', arms: 'hips' }], [600, { face: 'frown', arms: 'hips', shake: 1 }], [1200, { back: true }]],
      },
      ignore: {
        keys: [[0, 39.6, 4.2], [4700, 39.6, 4.2], [8800, 42.5, 10], [15000, 45, 14]],
        looks: [[0, angry({ arms: 'hips' })], [1600, angry({ arms: 'palms', lean: 0.4, talk: true })], [3000, { face: 'frown', arms: 'hips' }], [4700, { back: true }]],
      },
    },
    {
      id: 'b2', team: 'blue', number: 2, height: 1.04, pitch: 200,
      build: {
        keys: [[0, 48, 11], [1900, 48, 11], [4300, 42, 4.8], [5700, 39.95, 2.45]],
        looks: [[0, angry()], [5700, angry({ arms: 'palms' })]],
      },
      idle: [angry({ arms: 'cross' }), { face: 'frown', arms: 'cross', tilt: -5 }, angry({ arms: 'toRef' }), angry({ arms: 'down', shake: 0.7 })],
      idleEvery: 3900,
      explain: {
        keys: [[0, 39.95, 2.45], [3100, 39.95, 2.45], [7000, 44.5, 9.5], [12000, 47, 13]],
        looks: [[0, angry({ arms: 'cross' })], [2300, angry({ arms: 'palms', talk: true })], [3100, { back: true }]],
      },
      ignore: {
        keys: [[0, 39.95, 2.45], [5200, 39.95, 2.45], [9200, 44.5, 9.5], [15000, 47, 13]],
        looks: [[0, angry({ arms: 'cross' })], [2800, { face: 'frown', arms: 'cross', shake: 1 }], [5200, { back: true }]],
      },
    },
    {
      id: 'blue-coach', team: 'blue', kind: 'coach', height: 0.98, pitch: 128,
      build: {
        keys: [[0, 27, 71.6], [6000, 27.5, 71.4]],
        looks: [[0, angry()], [1200, { face: 'shout', arms: 'wave', talk: true }], [3800, angry({ arms: 'wave' })]],
      },
      idle: [angry({ arms: 'wave' }), angry({ arms: 'hips' }), angry({ arms: 'down' }), { face: 'shout', arms: 'point' }],
      idleEvery: 3700,
      explain: { looks: [[0, angry({ arms: 'hips' })], [4000, angry({ arms: 'cross' })]] },
      ignore: { looks: [[0, angry({ arms: 'hips' })], [5000, angry({ arms: 'cross' })]] },
    },
    {
      id: 'referee', team: 'referee', pitch: 122,
      build: { keys: [[0, 41.5, 23], [4500, 37.5, 18.5]], looks: [[0, { face: 'flat', arms: 'point' }], [1800, { face: 'flat' }]] },
      ignore: {
        keys: [[0, 37.5, 18.5], [1000, 37.5, 18.5], [4000, 37.0, 3.9], [6400, 37.0, 3.9], [12000, 33, 14]],
        looks: [[0, { face: 'flat' }], [4000, { face: 'flat', arms: 'calm', talk: true }], [5400, { face: 'flat', arms: 'point' }], [6400, { back: true }]],
      },
    },
    // ---- the other team: red, celebrating, then heading back to their half ----
    {
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165, other: true,
      build: {
        keys: [[0, 45.6, 21.6], [2600, 45.2, 21], [9000, 33, 17], [24000, 18, 15]],
        looks: [[0, { face: 'happy', arms: 'cheer', bob: 1 }], [2600, { back: true, arms: 'cheer' }], [6000, { back: true }]],
      },
    },
    {
      id: 'r11', team: 'red', number: 11, height: 1.05, pitch: 140, other: true,
      build: {
        keys: [[0, 47.2, 19.2], [2000, 46.4, 20], [8500, 34, 15], [22000, 22, 13]],
        looks: [[0, { face: 'happy', arms: 'cheer', bob: 0.8 }], [2000, { back: true, arms: 'cheer' }], [5000, { back: true }]],
      },
    },
    {
      id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195, other: true, glances: true,
      build: {
        keys: [[0, 31.5, 12.5], [3000, 31, 12], [16000, 22, 10], [28000, 14, 9]],
        looks: [[0, { face: 'happy', arms: 'cheer', bob: 1 }], [3000, { back: true }]],
      },
    },
    {
      id: 'red-coach', team: 'red', kind: 'coach', height: 1.02, pitch: 118, other: true,
      build: { keys: [[0, 8, 71.6]], looks: [[0, { face: 'happy', arms: 'cheer', bob: 0.6 }]] },
    },
  ],
  lines: [
    { at: 400, who: 'b4', text: 'OFFSIDE!', gesture: 'appeal' },
    { at: 2700, who: 'b5', text: 'He was miles off!', gesture: 'pointBack' },
    { at: 3200, who: 'blue-coach', text: 'That’s your call, ref!', hold: 2200, gesture: 'point' },
    { at: 4000, who: 'b2', text: 'Were you even watching?', style: 'loud', gesture: 'palms' },
    { at: 5300, who: 'b4', text: 'Where’s your flag?', hold: 2000, style: 'loud', gesture: 'disbelief' },
  ],
  extras: [
    { at: 0, who: 'b5', text: 'Come on, lino!', gesture: 'fling' },
    { at: 0, who: 'blue-coach', text: 'That’s a joke!', gesture: 'wave' },
    { at: 0, who: 'b2', text: 'Do your job!', gesture: 'toRef' },
    { at: 0, who: 'b4', text: 'Every time!', gesture: 'disbelief', shake: true },
  ],
  explain: {
    yours: 'From where I was standing, I thought he was—',
    typeMs: 30,
    lines: [
      { at: 1300, who: 'b4', text: 'No, he wasn’t!', style: 'shout', gesture: 'fling', shake: true },
      { at: 2300, who: 'b2', text: 'You’ve got to be kidding me.', gesture: 'disbelief', shake: true },
    ],
    endAt: 5600,
  },
  ignore: {
    lines: [
      { at: 500, who: 'b4', text: 'Seriously?', gesture: 'palms' },
      { at: 1600, who: 'b5', text: 'You’re not even going to explain it?', hold: 2200, gesture: 'palms' },
      { at: 2800, who: 'b2', text: 'Unbelievable.', gesture: 'hips', shake: true },
      { at: 4100, who: 'referee', text: 'That’s enough. Back up.', hold: 2000, gesture: 'calm' },
    ],
    whistleAt: 3700,
    endAt: 8200,
  },
};

/**
 * Play was stopped where the receiver reached the ball, between halfway and the penalty
 * area: the red scene is staged there (everything moved along the touchline), except
 * the goalkeeper, who stays in front of his goal.
 */
function along(b: Branch, dx: number, keep: string[]): Branch {
  const k = (keys: Key[]): Key[] => keys.map(([t, x, z]) => [t, x + dx, z]);
  const tr = <T extends { keys?: Key[] }>(o: T | undefined): T | undefined => (o && o.keys ? { ...o, keys: k(o.keys) } : o);
  return {
    ...b,
    ar: { x: b.ar.x + dx, z: b.ar.z },
    ball: [b.ball[0] + dx, b.ball[1]],
    cast: b.cast.map((a) =>
      keep.includes(a.id) ? a : { ...a, build: { ...a.build, keys: k(a.build.keys) }, explain: tr(a.explain), ignore: tr(a.ignore) },
    ),
  };
}
const RED = along(RED_STAGED, -24.4, ['keeper']);

export const BRANCHES: Record<Confronting, Branch> = { red: RED, blue: BLUE };

/**
 * After the second call: a shorter confrontation, depending on BOTH calls. Edit wording,
 * staging and timing here.
 *
 * The recurring players: red #9 (the headband: your first receiver, the nearest red voice
 * the first time) and blue #4 (the captain's armband: the second-last defender in the first
 * incident, the nearest blue voice the first time). Nothing says they're the same people.
 *
 *  A  first up, second up   (0–0): blue #4 comes at you; red #9 walks past — "Good call, ref."
 *  B  first up, second down (0–1): red #9 again; another red points to the referee; Blue celebrates
 *  C  first down, second up (1–0): blue #4 again; red #9, passing — "Good call."; Red sets up the restart
 *  D  first down, second down (1–1): blue #4, celebrating — "Good call, ref!" and a thumbs-up; red #9 — "He was off!"
 */
import type { Look } from '../../components/match/MatchView';
import type { Actor, Branch, Line } from './confrontation';
import { CONFRONT_T } from './confrontation';
import type { Key } from './match1';

export type Outcome2 = 'A' | 'B' | 'C' | 'D';

export const confrontation2 = {
  heading: 'After the second call',
  choices: { explain: 'Try to explain yourself.', ignore: 'Let it go.' },
  thoughts: {
    yelling: 'Wasn’t he just yelling at me?',
    onPurpose: 'Now they’re going to think I’m doing it on purpose.',
    keepTrying: 'Why do I keep trying?',
    hadOne: 'I had an explanation this time, too.',
  },
};

/** Timing (ms). A shorter scene than the first confrontation (about 9 s before the choice). */
export const CONFRONT2_T: typeof CONFRONT_T & { quietFrom: number; thought: [number, number] } = {
  ...CONFRONT_T,
  fadeIn: 450,
  flagDown: 900,
  lookFrom: 1e9, // no looking away this time
  choicesAt: 8700,
  idleFrom: 7000,
  quietFrom: 6200, // the crowd and the voices quieten...
  thought: [6900, 9400], // ...and a thought
};

const angry = (o: Look = {}): Look => ({ face: 'angry', ...o });
const back: Look = { back: true };

/** Shared by all four: you start to explain and are cut off, or you let it go. */
const yours = 'From where I was standing—';

/** The response tracks for the player who's facing you (cut off / looks back), and for everyone else (leave). */
function confronter(from: [number, number], leaveTo: [number, number], pose: Look): Pick<Actor, 'explain' | 'ignore'> {
  const [x, z] = from;
  return {
    explain: {
      keys: [[0, x, z], [1500, x, z], [3400, x + (leaveTo[0] - x) * 0.45, z + (leaveTo[1] - z) * 0.45], [8000, leaveTo[0], leaveTo[1]]],
      looks: [[0, pose], [800, { face: 'shout', arms: 'fling', lean: 0.4, talk: true }], [1500, back]],
    },
    ignore: {
      keys: [[0, x, z], [900, x, z], [2400, x + (leaveTo[0] - x) * 0.3, z + (leaveTo[1] - z) * 0.3], [3500, x + (leaveTo[0] - x) * 0.36, z + (leaveTo[1] - z) * 0.36], [8000, leaveTo[0], leaveTo[1]]],
      looks: [[0, pose], [900, back], [2500, { face: 'frown', arms: 'hips', shake: 0.6 }], [3600, back]],
    },
  };
}
function leaver(from: [number, number], to: [number, number], at = 600): Pick<Actor, 'explain' | 'ignore'> {
  const track = { keys: [[0, from[0], from[1]], [at, from[0], from[1]], [8000, to[0], to[1]]] as Key[], looks: [[0, back]] as [number, Look][] };
  return { explain: track, ignore: track };
}

const responseLines = (who: string): Branch['explain'] => ({
  yours,
  typeMs: 38,
  lines: [{ at: 850, who, text: 'Whatever, man.', gesture: 'fling' }],
  endAt: 5200,
});

/* ---------- A: first up, second up (0–0). AR near where play was stopped (x 18). ---------- */
const A: Branch = {
  ar: { x: 18, z: -1 },
  ball: [20.7, 5.7],
  cast: [
    {
      // blue #4 comes at you: "He was on!"
      id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 172,
      build: { keys: [[0, 24.5, 9.5], [700, 24.5, 9.5], [2700, 20, 3.6], [4200, 18.35, 0.7]], looks: [[0, angry({ arms: 'palms' })], [900, angry()], [4200, angry({ arms: 'hips', lean: 0.4 })]] },
      idle: [angry({ arms: 'hips', lean: 0.3 }), { face: 'frown', arms: 'cross', tilt: -3 }, angry({ arms: 'down' })],
      idleEvery: 3600,
      ...confronter([18.35, 0.7], [23, 9], angry({ arms: 'hips', lean: 0.3 })),
    },
    { id: 'b10', team: 'blue', number: 10, height: 0.98, pitch: 190, build: { keys: [[0, 20, 5.8], [8000, 20.5, 6.5]], looks: [[0, angry({ arms: 'palms' })], [2600, { face: 'frown', arms: 'hips' }]] }, ...leaver([20.4, 6.4], [25, 10]) },
    {
      // red #9 walks past: "Good call, ref." and a small nod; the view follows him a moment
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165,
      build: {
        keys: [[0, 11, 7.2], [2400, 11, 7.2], [4300, 16.0, 2.8], [4800, 16.9, 2.6], [6900, 22, 7], [9500, 26, 11]],
        looks: [[0, back], [2400, { face: 'neutral' }], [4800, { face: 'neutral', tilt: 4 }], [5600, back]],
      },
    },
    { id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195, build: { keys: [[0, 9, 11], [9000, 10, 12]], looks: [[0, { face: 'neutral', arms: 'hips' }]] } },
    { id: 'r11', team: 'red', number: 11, height: 1.05, pitch: 140, build: { keys: [[0, 13.5, 14], [9000, 14, 15]], looks: [[0, back]] } },
    { id: 'b5', team: 'blue', number: 5, height: 0.96, pitch: 150, build: { keys: [[0, 27, 12], [9000, 28, 13]], looks: [[0, back]] } },
    { id: 'keeper', team: 'red', role: 'keeper', number: 1, height: 1.06, pitch: 130, build: { keys: [[0, 46, 33]], looks: [[0, { face: 'neutral' }]] } },
    { id: 'referee', team: 'referee', pitch: 122, build: { keys: [[0, 11.5, 13.8], [9000, 12, 15]], looks: [[0, { face: 'flat' }]] } },
  ],
  lines: [
    { at: 1200, who: 'b4', text: 'He was on!', gesture: 'pointBack' },
    { at: 2700, who: 'b4', text: 'You’ve got to be kidding me!', gesture: 'disbelief', shake: true },
    { at: 4500, who: 'r9', text: 'Good call, ref.', style: 'normal' },
  ],
  extras: [],
  explain: responseLines('b4'),
  ignore: { lines: [], endAt: 5200 },
};

/* ---------- B: first up, second down (0–1). AR near the box (x 38). ---------- */
const B: Branch = {
  ar: { x: 38, z: -1 },
  ball: [53.6, 36],
  cast: [
    {
      // red #9 again
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165,
      build: { keys: [[0, 30.5, 10.5], [600, 30.5, 10.5], [2700, 35.6, 3.8], [4000, 38.2, 0.7]], looks: [[0, angry()], [4000, angry({ arms: 'palms', lean: 0.4 })]] },
      idle: [angry({ arms: 'hips', lean: 0.3 }), { face: 'frown', arms: 'down', tilt: 3 }, angry({ arms: 'palms' })],
      idleEvery: 3600,
      ...confronter([38.2, 0.7], [31, 10], angry({ arms: 'hips', lean: 0.3 })),
    },
    {
      // another red player turns to the referee
      id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195,
      build: { keys: [[0, 33, 7], [2200, 35, 4], [9000, 35.2, 4.3]], looks: [[0, angry()], [2300, angry({ arms: 'toRef' })], [5200, { face: 'frown', arms: 'hips' }]] },
      ...leaver([35.2, 4.3], [30, 11]),
    },
    // Blue celebrating, not looking at you
    { id: 'b10', team: 'blue', number: 10, height: 0.98, pitch: 190, other: true, build: { keys: [[0, 46.5, 18.5], [9000, 45, 17]], looks: [[0, { face: 'happy', arms: 'cheer', bob: 1 }]] } },
    { id: 'b2', team: 'blue', number: 2, height: 1.04, pitch: 200, other: true, build: { keys: [[0, 44.5, 20], [9000, 44, 18.5]], looks: [[0, { face: 'happy', arms: 'cheer', bob: 0.8 }]] } },
    { id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 172, other: true, build: { keys: [[0, 41.5, 22], [9000, 43, 19.5]], looks: [[0, { face: 'happy', arms: 'up' }], [3000, { face: 'happy', arms: 'cheer', bob: 0.6 }]] } },
    { id: 'keeper', team: 'red', role: 'keeper', number: 1, height: 1.06, pitch: 130, build: { keys: [[0, 50.4, 31.2]], looks: [[0, { face: 'frown', arms: 'headHands' }], [3500, { face: 'frown', arms: 'hips' }]] } },
    { id: 'referee', team: 'referee', pitch: 122, build: { keys: [[0, 40, 24], [9000, 33, 26]], looks: [[0, { face: 'flat', arms: 'point' }], [2500, back]] } },
  ],
  lines: [
    // (one speaker: each bubble clears before his next line)
    { at: 1100, who: 'r9', text: 'You called ours!', gesture: 'pointBack', hold: 1500 },
    { at: 2700, who: 'r9', text: 'How is that any different?', gesture: 'palms', hold: 1900 },
    { at: 4700, who: 'r9', text: 'Are you serious?', gesture: 'disbelief', shake: true },
  ],
  extras: [],
  explain: responseLines('r9'),
  ignore: { lines: [], endAt: 5200 },
};

/* ---------- C: first down, second up (1–0). AR near where play was stopped (x 18). ---------- */
const C: Branch = {
  ar: { x: 18, z: -1 },
  ball: [20.7, 5.7],
  cast: [
    {
      // blue #4 again
      id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 172,
      build: { keys: [[0, 24.5, 9.5], [600, 24.5, 9.5], [2600, 20, 3.6], [3900, 18.35, 0.7]], looks: [[0, angry()], [3900, angry({ arms: 'hips', lean: 0.4 })]] },
      idle: [angry({ arms: 'hips', lean: 0.3 }), { face: 'frown', arms: 'cross', tilt: -3 }, angry({ arms: 'down' })],
      idleEvery: 3600,
      ...confronter([18.35, 0.7], [23, 9], angry({ arms: 'hips', lean: 0.3 })),
    },
    { id: 'b10', team: 'blue', number: 10, height: 0.98, pitch: 190, build: { keys: [[0, 20.4, 6.4], [9000, 22, 8]], looks: [[0, angry({ arms: 'hips' })]] }, ...leaver([22, 8], [26, 11]) },
    {
      // red #9, passing: "Good call."
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165,
      build: {
        keys: [[0, 10.5, 7.6], [3600, 11.5, 6.4], [5200, 15.6, 3.0], [5600, 16.3, 2.9], [7600, 21, 7.5], [9500, 24, 11]],
        looks: [[0, back], [3600, { face: 'neutral' }], [5600, { face: 'neutral', tilt: 4 }], [6300, back]],
      },
    },
    // Red sets up the free kick
    { id: 'r5', team: 'red', number: 5, height: 1.02, pitch: 150, build: { keys: [[0, 18, 7.4], [2000, 19.9, 6.3], [9000, 19.9, 6.3]], looks: [[0, back], [2200, { face: 'neutral', arms: 'down' }]] } },
    { id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195, build: { keys: [[0, 9, 12], [9000, 6, 14]], looks: [[0, back]] } },
    { id: 'keeper', team: 'red', role: 'keeper', number: 1, height: 1.06, pitch: 130, build: { keys: [[0, 46, 33]], looks: [[0, { face: 'neutral', arms: 'point' }]] } },
    { id: 'referee', team: 'referee', pitch: 122, build: { keys: [[0, 12, 14], [9000, 14, 13]], looks: [[0, { face: 'flat', arms: 'point' }], [2600, { face: 'flat' }]] } },
  ],
  lines: [
    // (each of his bubbles clears before his next line)
    { at: 1100, who: 'b4', text: 'You let theirs go!', gesture: 'fling', hold: 1400 },
    { at: 2600, who: 'b4', text: 'And now you’re calling ours?', gesture: 'palms', hold: 1900 },
    { at: 4600, who: 'b4', text: 'Unbelievable.', gesture: 'hips', shake: true },
    { at: 5400, who: 'r9', text: 'Good call.', style: 'normal' },
  ],
  extras: [],
  explain: responseLines('b4'),
  ignore: { lines: [], endAt: 5200 },
};

/* ---------- D: first down, second down (1–1). AR near the box (x 38). ---------- */
const D: Branch = {
  ar: { x: 38, z: -1 },
  ball: [53.6, 36],
  cast: [
    {
      // blue #4, celebrating, runs past: "Good call, ref!" and a thumbs-up, then off to his teammates
      id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', pitch: 172,
      build: {
        keys: [[0, 44.5, 11], [900, 42, 5.5], [1700, 39.9, 3.0], [2500, 39.6, 3.0], [3700, 42.5, 8], [6000, 45.5, 15], [9000, 46, 17]],
        looks: [[0, { face: 'happy', arms: 'cheer' }], [1500, { face: 'happy', arms: 'thumbsUp', talk: true }], [2700, back], [3900, { back: true, arms: 'cheer' }]],
      },
    },
    { id: 'b10', team: 'blue', number: 10, height: 0.98, pitch: 190, other: true, build: { keys: [[0, 46.5, 18.5], [9000, 46, 17.5]], looks: [[0, { face: 'happy', arms: 'cheer', bob: 1 }]] } },
    { id: 'b2', team: 'blue', number: 2, height: 1.04, pitch: 200, other: true, build: { keys: [[0, 44.8, 20], [9000, 45, 18.5]], looks: [[0, { face: 'happy', arms: 'cheer', bob: 0.8 }]] } },
    {
      // red #9 from the other side: "He was off!"
      id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', pitch: 165,
      build: { keys: [[0, 29, 9.5], [900, 29, 9.5], [2900, 34.6, 3.2], [4300, 37.6, 0.8]], looks: [[0, angry()], [4300, angry({ arms: 'palms', lean: 0.4 })]] },
      idle: [angry({ arms: 'hips', lean: 0.3 }), { face: 'frown', arms: 'down', tilt: 3 }, angry({ arms: 'pointBack' })],
      idleEvery: 3600,
      ...confronter([37.6, 0.8], [31, 10], angry({ arms: 'hips', lean: 0.3 })),
    },
    { id: 'r7', team: 'red', number: 7, height: 0.95, pitch: 195, build: { keys: [[0, 32, 12], [9000, 33, 13]], looks: [[0, { face: 'frown', arms: 'hips' }]] }, ...leaver([33, 13], [28, 15]) },
    { id: 'keeper', team: 'red', role: 'keeper', number: 1, height: 1.06, pitch: 130, build: { keys: [[0, 50.4, 31.2]], looks: [[0, { face: 'frown', arms: 'headHands' }]] } },
    { id: 'referee', team: 'referee', pitch: 122, build: { keys: [[0, 40, 24], [9000, 33, 26]], looks: [[0, { face: 'flat', arms: 'point' }], [2500, back]] } },
  ],
  lines: [
    { at: 1700, who: 'b4', text: 'Good call, ref!', style: 'loud' },
    { at: 3000, who: 'r9', text: 'He was off!', gesture: 'pointBack' },
    { at: 4500, who: 'r9', text: 'Where’s your flag?', gesture: 'disbelief' },
  ],
  extras: [],
  explain: responseLines('r9'),
  ignore: { lines: [], endAt: 5200 },
};

export const OUTCOMES: Record<Outcome2, Branch> = { A, B, C, D };

/** Which outcome the two calls make. */
export function outcomeFor(first: 'raise' | 'down', second: 'raise' | 'down'): Outcome2 {
  if (first === 'raise') return second === 'raise' ? 'A' : 'B';
  return second === 'raise' ? 'C' : 'D';
}

/** Who comes at you in each outcome (the team), and the thought after the reactions. */
export const OUTCOME_INFO: Record<Outcome2, { team: 'red' | 'blue'; thought: string; label: string; follow?: { who: string; from: number; to: number } }> = {
  A: { team: 'blue', thought: confrontation2.thoughts.yelling, label: 'A blue player comes at you; the red player who shouted at you before walks past and nods.', follow: { who: 'r9', from: 4900, to: 6800 } },
  B: { team: 'red', thought: confrontation2.thoughts.onPurpose, label: 'The same red player comes at you again, while Blue celebrates.' },
  C: { team: 'blue', thought: confrontation2.thoughts.onPurpose, label: 'The same blue player comes at you again; a red player walks past.' },
  D: { team: 'red', thought: confrontation2.thoughts.yelling, label: 'The blue player who shouted at you before gives you a thumbs-up; a red player comes at you.' },
};

export type { Line };

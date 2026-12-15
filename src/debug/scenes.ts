/**
 * DEVELOPMENT ONLY (admin panel): every implemented scene and branch, with the
 * game state it needs, so it can be opened directly without replaying the game.
 */
import type { ScreenId } from '../screens/types';
import type { GameState, Match1Result } from '../story/gameState';

export interface SceneEntry {
  id: string;
  label: string;
  screen: ScreenId;
  /** Where inside the screen to begin (each screen reads its own start points). */
  start?: string;
  /** Prerequisite choices, on top of a fresh game. */
  game?: Partial<GameState>;
}

export interface SceneGroup {
  title: string;
  entries: SceneEntry[];
}

const slept: Partial<GameState> = { nightBefore: 'sleep', fieldIntroSeen: true };
const raised: Match1Result = { decision: 'raise', timedOut: false, correct: true, score: { red: 0, blue: 0 } };
const keptDown: Match1Result = { decision: 'down', timedOut: false, correct: false, score: { red: 1, blue: 0 } };
/** The whole match played (for the ending's scenes). */
const afterward: Partial<GameState> = { ...both('down', 'down', 'explain', 'ignore'), epilogue: { remembered: 'dialogue', judged: null } };

export const SCENE_GROUPS: SceneGroup[] = [
  {
    title: 'Opening',
    entries: [
      { id: 'title', label: 'Title screen', screen: 'title' },
      { id: 'bedroom', label: 'Bedroom introduction', screen: 'night-before' },
      { id: 'bedroom-choice', label: 'Bedroom decision', screen: 'night-before', start: 'choosing' },
      { id: 'sleep', label: 'Sleep cutscene', screen: 'night-before', start: 'sleep' },
      { id: 'timelapse', label: 'Scrolling timelapse', screen: 'night-before', start: 'scroll' },
      { id: 'morning-sleep', label: '“The next morning…” (slept)', screen: 'next-morning', game: { nightBefore: 'sleep' } },
      { id: 'morning-scroll', label: '“The next morning…” (scrolled)', screen: 'next-morning', game: { nightBefore: 'scroll' } },
      { id: 'woke-late', label: 'Waking up late', screen: 'woke-late', game: { nightBefore: 'scroll' } },
    ],
  },
  {
    title: 'Soccer field',
    entries: [
      { id: 'field-arrival', label: 'Field arrival', screen: 'field', game: { nightBefore: 'sleep' } },
      { id: 'field-turn', label: 'Field-to-ground transition', screen: 'field', start: 'turn', game: { nightBefore: 'sleep' } },
      { id: 'field-explore', label: 'Object exploration', screen: 'field', game: slept },
      { id: 'field-ball', label: 'Soccer ball explanation', screen: 'field', start: 'ball', game: slept },
      { id: 'field-clipboard', label: 'Clipboard explanation', screen: 'field', start: 'clipboard', game: slept },
      { id: 'field-flag', label: 'Assistant referee flag explanation', screen: 'field', start: 'flag', game: slept },
    ],
  },
  {
    title: 'Tutorial (guided)',
    entries: [
      { id: 'tut-intro', label: 'Offside introduction', screen: 'offside-tutorial', start: 'setup', game: slept },
      { id: 'tut-1', label: 'Scenario 1', screen: 'offside-tutorial', start: 'offside', game: slept },
      { id: 'tut-2', label: 'Scenario 2', screen: 'offside-tutorial', start: 'onside', game: slept },
      { id: 'tut-3', label: 'Scenario 3', screen: 'offside-tutorial', start: 'ball', game: slept },
    ],
  },
  {
    title: 'Practice (mini-game)',
    entries: [
      { id: 'prac-1', label: 'Example 1', screen: 'offside-practice', start: '0', game: slept },
      { id: 'prac-2', label: 'Example 2', screen: 'offside-practice', start: '1', game: slept },
      { id: 'prac-3', label: 'Example 3', screen: 'offside-practice', start: '2', game: slept },
      { id: 'prac-4', label: 'Example 4', screen: 'offside-practice', start: '3', game: slept },
    ],
  },
  {
    title: 'Match',
    entries: [
      { id: 'match', label: 'First match simulation', screen: 'match', game: slept },
      { id: 'match-msg-raise', label: 'Consequences message (flag raised)', screen: 'match', start: 'message-raise', game: slept },
      { id: 'match-msg-down', label: 'Consequences message (flag down)', screen: 'match', start: 'message-down', game: slept },
      { id: 'match-stop', label: 'Flag raised cutscene', screen: 'match', start: 'stop', game: { ...slept, match1: raised } },
      { id: 'match-goal', label: 'Goal scored cutscene', screen: 'match', start: 'goal', game: { ...slept, match1: keptDown } },
    ],
  },
  {
    title: 'Confrontation',
    entries: [
      { id: 'conf-red', label: 'Red team confrontation', screen: 'confrontation', game: { ...slept, match1: raised } },
      { id: 'conf-blue', label: 'Blue team confrontation', screen: 'confrontation', game: { ...slept, match1: keptDown } },
      { id: 'conf-red-explain', label: 'Red team — Explain', screen: 'confrontation', start: 'explain', game: { ...slept, match1: raised } },
      { id: 'conf-red-ignore', label: 'Red team — Ignore', screen: 'confrontation', start: 'ignore', game: { ...slept, match1: raised } },
      { id: 'conf-blue-explain', label: 'Blue team — Explain', screen: 'confrontation', start: 'explain', game: { ...slept, match1: keptDown } },
      { id: 'conf-blue-ignore', label: 'Blue team — Ignore', screen: 'confrontation', start: 'ignore', game: { ...slept, match1: keptDown } },
      { id: 'conf-ending', label: 'Aftermath (flag in hand)', screen: 'confrontation', start: 'ending', game: { ...slept, match1: raised } },
    ],
  },
  {
    title: 'Memory',
    entries: [
      { id: 'memory', label: 'Memory transition', screen: 'memory', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'memory-ignore', label: 'Memory transition (after ignoring)', screen: 'memory', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
      { id: 'memory-correct', label: 'Memory — Correct call', screen: 'memory', start: 'replay', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'memory-incorrect', label: 'Memory — Incorrect call', screen: 'memory', start: 'replay', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'explain' } } },
      { id: 'after-correct', label: 'Correct call aftermath', screen: 'memory', start: 'aftermath', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'after-incorrect', label: 'Incorrect call aftermath', screen: 'memory', start: 'aftermath', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
      { id: 'minute88-raised', label: '88th-minute transition (Red 0–0 Blue)', screen: 'minute88', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'minute88-down', label: '88th-minute transition (Red 1–0 Blue)', screen: 'minute88', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
    ],
  },
  {
    title: 'Second decision (88th minute)',
    entries: [
      { id: 'm2-correct', label: 'Second simulation — Previous call correct (0–0)', screen: 'match2', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'm2-incorrect', label: 'Second simulation — Previous call incorrect (1–0)', screen: 'match2', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
      { id: 'm2-confirm-raise', label: 'Second decision confirmation (flag raised)', screen: 'match2', start: 'message-raise', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'm2-confirm-down', label: 'Second decision confirmation (flag down)', screen: 'match2', start: 'message-down', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
      { id: 'm2-stop-00', label: 'Second flag raised cutscene (from 0–0)', screen: 'match2', start: 'stop', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'm2-stop-10', label: 'Second flag raised cutscene (from 1–0)', screen: 'match2', start: 'stop', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
      { id: 'm2-goal-00', label: 'Second goal scored cutscene (from 0–0)', screen: 'match2', start: 'goal', game: { ...slept, match1: raised, confrontation: { team: 'red', lookedAway: false, response: 'explain' } } },
      { id: 'm2-goal-10', label: 'Second goal scored cutscene (from 1–0)', screen: 'match2', start: 'goal', game: { ...slept, match1: keptDown, confrontation: { team: 'blue', lookedAway: false, response: 'ignore' } } },
    ],
  },
  {
    title: 'Second confrontation and full time',
    entries: [
      { id: 'c2-A', label: 'Second confrontation — Outcome A (0–0)', screen: 'confrontation2', game: both('raise', 'raise', 'explain') },
      { id: 'c2-B', label: 'Second confrontation — Outcome B (0–1)', screen: 'confrontation2', game: both('raise', 'down', 'explain') },
      { id: 'c2-C', label: 'Second confrontation — Outcome C (1–0)', screen: 'confrontation2', game: both('down', 'raise', 'explain') },
      { id: 'c2-D', label: 'Second confrontation — Outcome D (1–1)', screen: 'confrontation2', game: both('down', 'down', 'explain') },
      { id: 'c2-explain', label: 'Second explanation', screen: 'confrontation2', start: 'explain', game: both('raise', 'down', 'explain') },
      { id: 'c2-ignore', label: 'Let it go', screen: 'confrontation2', start: 'ignore', game: both('down', 'down', 'explain') },
      { id: 'ft-whistle', label: 'Final whistle', screen: 'fulltime', start: 'whistle', game: both('down', 'raise', 'ignore', 'explain') },
      { id: 'ft-empty', label: 'Empty field and flag', screen: 'fulltime', start: 'empty', game: both('raise', 'down', 'explain', 'ignore') },
    ],
  },
  {
    title: 'Ending',
    entries: [
      { id: 'later', label: 'Later that night', screen: 'later', game: both('down', 'down', 'explain', 'ignore') },
      { id: 'later-question', label: 'What do you remember?', screen: 'later', start: 'question', game: both('down', 'down', 'explain', 'ignore') },
      { id: 'later-positions', label: 'Memory — Player positions', screen: 'later', start: 'positions', game: both('raise', 'down', 'explain', 'explain') },
      { id: 'later-dialogue', label: 'Memory — Dialogue', screen: 'later', start: 'dialogue', game: both('down', 'down', 'explain', 'ignore') },
      ...[1, 2, 3, 4, 5].map((n) => ({ id: `story-p${n}`, label: `Personal narrative — Passage ${n}`, screen: 'narrative' as const, start: `p${n}`, game: afterward })),
      { id: 'story-reflect', label: 'Audience reflection', screen: 'narrative', start: 'reflect', game: afterward },
      { id: 'story-final', label: 'Final question', screen: 'narrative', start: 'final', game: afterward },
      { id: 'memoir', label: 'Six-word memoir', screen: 'ending', game: afterward },
      { id: 'memoir-done', label: 'Ending screen', screen: 'ending', start: 'done', game: afterward },
      { id: 'left-out', label: 'What I Left Out', screen: 'left-out', game: afterward },
    ],
  },
];

/** Both calls made (and the first confrontation answered), for the scenes after the second call. */
function both(first: 'raise' | 'down', second: 'raise' | 'down', firstResponse: 'explain' | 'ignore', secondResponse?: 'explain' | 'ignore'): Partial<GameState> {
  const m1 = first === 'raise' ? raised : keptDown;
  const score = { red: m1.score.red, blue: m1.score.blue + (second === 'down' ? 1 : 0) };
  const outcome = first === 'raise' ? (second === 'raise' ? 'A' : 'B') : second === 'raise' ? 'C' : 'D';
  return {
    ...slept,
    match1: m1,
    confrontation: { team: first === 'raise' ? 'red' : 'blue', lookedAway: false, response: firstResponse },
    match2: { decision: second, timedOut: false, correct: second === 'raise', responseMs: 1400, score },
    confrontation2: secondResponse ? { outcome, response: secondResponse } : null,
  };
}

export const ALL_SCENES = SCENE_GROUPS.flatMap((g) => g.entries);

/** A readable name for whatever is on screen. */
export function sceneName(screen: ScreenId, start?: string, entryId?: string, game?: GameState) {
  const picked = entryId ? ALL_SCENES.find((e) => e.id === entryId && e.screen === screen) : undefined;
  if (picked) return picked.label;
  if (screen === 'confrontation') return game?.match1?.decision === 'down' ? 'Blue team confrontation' : 'Red team confrontation';
  const hit = ALL_SCENES.find((e) => e.screen === screen && e.start === start) ?? ALL_SCENES.find((e) => e.screen === screen);
  return hit ? hit.label : screen;
}

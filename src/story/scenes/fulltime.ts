/**
 * The last minutes, the final whistle, and the field emptying until you're alone on the
 * touchline with your flag. Edit timing and staging here.
 *
 * You stand just outside the near touchline (x 22). Times are ms from the start of the scene.
 */
import type { Look } from '../../components/match/MatchView';
import type { Mover } from './match1';

export const fulltime = {
  heading: 'Full time',
  board: 'Full time',
};

export const FULLTIME_T = {
  fadeIn: 600,
  /** The match clock runs on through stoppage time while play goes on... */
  clockFrom: 88 * 60 + 50, // 88:50
  clockTo: 92 * 60 + 41, // 92:41
  clockMs: 4200,
  /** ...then the final whistle (short, short, long). */
  whistleAt: 4300,
  longWhistleAt: 4800,
  /** The full-time scoreboard. */
  boardFrom: 6600,
  boardTo: 11800,
  /** The field empties and the crowd thins out... */
  emptyFrom: 9200,
  quietBy: 15000,
  /** ...then the view lowers to your flag in your hand, holds, and fades to black. */
  lowerFrom: 15200,
  lowerMs: 2600,
  holdMs: 3000,
  fadeMs: 2600,
};

export const FT_AR = { x: 22, z: -1 };

export interface FtActor extends Mover {
  looks: [number, Look][];
}

const back: Look = { back: true };
const tired = (o: Look = {}): Look => ({ face: 'neutral', ...o });
const W = FULLTIME_T.whistleAt;

/** Play in midfield, then handshakes, the benches, the coaches; everyone leaves. */
export const FT_CAST: FtActor[] = [
  // the last attack, petering out
  { id: 'b10', team: 'blue', number: 10, height: 0.98, keys: [[0, 9, 22], [2000, 18, 26], [W, 22, 27], [W + 900, 22.4, 27.2], [10000, 22.4, 27.4], [17000, 24, 76]], looks: [[0, {}], [W + 900, tired({ arms: 'hips' })], [10000, back]] },
  { id: 'b2', team: 'blue', number: 2, height: 1.04, keys: [[0, 22, 33], [2600, 24.5, 30], [W, 30.5, 31], [W + 800, 31, 31.2], [9600, 31, 31.4], [16500, 32, 76]], looks: [[0, {}], [W + 800, tired()], [9600, back]] },
  { id: 'r11', team: 'red', number: 11, height: 1.05, keys: [[0, 14, 20], [2200, 20, 25.5], [W, 27, 29], [W + 900, 27.5, 29.4], [9800, 27.6, 29.6], [17000, 14, 76]], looks: [[0, {}], [W + 900, tired({ arms: 'hips' })], [9800, back]] },
  // a handshake near you: red #7 and blue #5
  {
    id: 'r7', team: 'red', number: 7, height: 0.95,
    keys: [[0, 13, 15], [2400, 17, 17], [W, 19, 15], [6400, 19.55, 9.6], [8500, 19.55, 9.6], [10500, 17, 14], [17500, 12, 76]],
    looks: [[0, {}], [W + 300, tired()], [6400, tired({ arms: 'shakeR' })], [8500, back]],
  },
  {
    id: 'b5', team: 'blue', number: 5, height: 0.96,
    keys: [[0, 26, 14], [2400, 25, 16], [W, 23.5, 14], [6400, 20.45, 9.6], [8500, 20.45, 9.6], [10600, 23, 14], [17500, 30, 76]],
    looks: [[0, {}], [W + 300, tired()], [6400, tired({ arms: 'shakeL' })], [8500, back]],
  },
  // another handshake, further off: red #5 and blue #3
  { id: 'r5', team: 'red', number: 5, height: 1.02, keys: [[0, 6, 26], [W, 14, 30], [6800, 15.65, 34], [8800, 15.65, 34], [17000, 14, 77]], looks: [[0, {}], [W + 300, tired()], [6800, tired({ arms: 'shakeR' })], [8800, back]] },
  { id: 'b3', team: 'blue', number: 3, height: 1.02, keys: [[0, 30, 24], [W, 22, 31], [6800, 16.55, 34], [8800, 16.55, 34], [17000, 30, 77]], looks: [[0, {}], [W + 300, tired()], [6800, tired({ arms: 'shakeL' })], [8800, back]] },
  // the two you'll remember: they walk off to their own benches
  { id: 'r9', team: 'red', number: 9, height: 1.0, mark: 'headband', keys: [[0, 4, 18], [W, 11, 21], [W + 1000, 11.5, 21.4], [7600, 11.5, 22], [16500, 12, 76]], looks: [[0, {}], [W + 1000, tired({ arms: 'hips' })], [7600, back]] },
  { id: 'b4', team: 'blue', number: 4, height: 1.0, mark: 'armband', keys: [[0, 30, 18], [W, 33, 20], [W + 900, 33.2, 20.3], [7800, 33.4, 21], [16500, 31, 76]], looks: [[0, {}], [W + 900, tired({ arms: 'hips' })], [7800, back]] },
  // the keepers
  { id: 'keeper', team: 'red', role: 'keeper', number: 1, height: 1.06, keys: [[0, 45, 33], [W + 2000, 44, 33], [16000, 30, 76]], looks: [[0, tired()], [W + 2200, back]] },
  { id: 'keeper-b', team: 'blue', role: 'keeper', number: 1, height: 1.06, keys: [[0, -42, 34], [W + 2000, -40, 33], [16000, -20, 76]], looks: [[0, tired()], [W + 2200, back]] },
  // the referee blows for full time, then heads off
  { id: 'referee', team: 'referee', keys: [[0, 6, 30], [W - 600, 14, 28], [W + 200, 15, 28], [8000, 15.2, 28.4], [16000, 22, 77]], looks: [[0, {}], [W - 100, { arms: 'whistle', face: 'flat' }], [W + 1600, tired()], [8000, back]] },
  // the coaches on the far side, gathering their teams
  { id: 'red-coach', team: 'red', kind: 'coach', height: 1.02, keys: [[0, 12, 71.6], [W + 1500, 12, 70.5], [13000, 12, 70.5], [17500, 12, 77]], looks: [[0, tired({ arms: 'cross' })], [W + 1500, tired({ arms: 'calm' })], [13000, back]] },
  { id: 'blue-coach', team: 'blue', kind: 'coach', height: 0.98, keys: [[0, 32, 71.6], [W + 1500, 32, 70.5], [13000, 32, 70.5], [17500, 32, 77]], looks: [[0, tired({ arms: 'hips' })], [W + 1500, tired({ arms: 'calm' })], [13000, back]] },
];

/** The ball: passed about, then left where it stopped. */
export const FT_BALL: [number, number, number][] = [[0, 9.7, 21.6], [2000, 18.7, 25.6], [2650, 25, 29.6], [W, 31, 31], [W + 900, 31.6, 31.2], [30000, 31.6, 31.2]];

import type { ScreenId } from '../screens/types';
import { setAmbience, type AmbienceKind } from './ambience';

/**
 * The background ambience of each screen as it opens: [kind, level, fade-in seconds].
 * Screens not listed are silent underneath (the match scenes have their own crowd).
 * A few screens change it as they go: the bedroom at night (fades as the room goes
 * dark), and later that night (the room's sounds come back with the room).
 */
const SCREEN_AMBIENCE: Partial<Record<ScreenId, [AmbienceKind | null, number, number]>> = {
  title: [null, 0, 0.8],
  'night-before': ['night', 1, 2.5],
  'next-morning': [null, 0, 1.2],
  'woke-late': ['morning', 1, 2.5],
  // arriving at the field (with the camera move), then quieter while learning offside
  field: ['field', 1, 3.5],
  'offside-tutorial': ['field', 0.35, 1.8],
  'offside-practice': ['field', 0.35, 1.8],
  // the match crowd fades in as the field fades out
  match: [null, 0, 2.5],
  // the bedroom again, later that night: silent at first; the room's sounds come in with the room
  later: [null, 0, 1.5],
};

export function ambienceForScreen(screen: ScreenId) {
  const [kind, level, seconds] = SCREEN_AMBIENCE[screen] ?? [null, 0, 1.5];
  setAmbience(kind, level, seconds);
}

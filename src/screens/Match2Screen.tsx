import { useMemo } from 'react';
import type { Look } from '../components/match/MatchView';
import type { Mover } from '../story/scenes/match1';
import { GOAL_AT2, MATCH2, MATCH2_SETTINGS, WHISTLE_AT2, match2 as content } from '../story/scenes/match2';
import IncidentScreen, { type IncidentConfig } from './IncidentScreen';
import type { ScreenProps } from './types';

/** The people's reactions in the second cutscenes. */
function cutLooks(goal: boolean, m: Mover, s: number): Look | undefined {
  if (goal) {
    // the keeper goes down to his left as the ball is struck, then the celebrations; a red defender turns to you
    if (m.id === 'keeper' && s >= 1950 && s < GOAL_AT2 + 900) return { arms: 'up', rotate: -62, since: 1950 };
    if (m.id === 'keeper' && s >= GOAL_AT2 + 900) return { arms: 'headHands', face: 'frown', since: GOAL_AT2 + 900 };
    if (m.id === 'receiver' && s >= GOAL_AT2) return { arms: 'cheer', bob: 0.9, face: 'happy', since: GOAL_AT2 };
    if (m.id === 'blue-mid' && s >= GOAL_AT2 + 300) return { arms: 'cheer', bob: 0.7, face: 'happy', since: GOAL_AT2 + 300 };
    if (m.id === 'defender' && s >= GOAL_AT2 + 200) return { arms: 'appeal', face: 'shout', since: GOAL_AT2 + 200 };
  } else {
    // after the whistle: the attacker stops and turns to you; the red defender, relieved
    if (m.id === 'receiver' && s >= WHISTLE_AT2 + 500) return { arms: 'palms', face: 'angry', since: WHISTLE_AT2 + 500 };
    if (m.id === 'defender' && s >= WHISTLE_AT2 + 300) return { arms: 'hips', face: 'neutral', tilt: 6, since: WHISTLE_AT2 + 300 };
  }
  return undefined;
}

/** The second decision, in the 88th minute: Blue attacks; then the second confrontation. */
export default function Match2Screen(props: ScreenProps) {
  const { game } = props;
  const first = game.match1;
  const startScore = first?.score ?? { red: 0, blue: 0 };
  const wrongBefore = first ? !first.correct : false;
  const config = useMemo<IncidentConfig>(
    () => ({
      heading: content.heading,
      startScore,
      save: (d) => ({ match2: d }),
      next: 'confrontation2',
      pressure: wrongBefore ? { text: content.pressure, from: MATCH2_SETTINGS.pressureFrom, to: MATCH2_SETTINGS.pressureTo } : null,
      tension: true,
      cutLooks,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startScore.red, startScore.blue, wrongBefore],
  );
  return <IncidentScreen {...props} incident={MATCH2} config={config} />;
}

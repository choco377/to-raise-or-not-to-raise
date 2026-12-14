import { useMemo } from 'react';
import type { Look } from '../components/match/MatchView';
import { GOAL_AT, MATCH1, match1 as content, type Mover } from '../story/scenes/match1';
import IncidentScreen, { type IncidentConfig } from './IncidentScreen';
import type { ScreenProps } from './types';

/** The people react a little in the first cutscene (no faces yet). */
function cutLooks(goal: boolean, m: Mover, s: number): Look | undefined {
  if (goal) {
    if (m.id === 'receiver' && s >= GOAL_AT) return { arms: 'cheer', bob: 0.8 };
    if (m.id === 'defender' && s >= GOAL_AT + 250) return { arms: 'appeal' };
    if (m.id === 'keeper' && s >= GOAL_AT + 450) return { arms: 'headHands' };
  } else if (m.id === 'receiver' && s >= 2200) return { arms: 'palms' };
  return undefined;
}

/** The first match decision: Red attacks; then on to the confrontation. */
export default function MatchScreen(props: ScreenProps) {
  const config = useMemo<IncidentConfig>(
    () => ({
      heading: content.heading,
      startScore: { red: 0, blue: 0 },
      save: (d) => ({ match1: { decision: d.decision, timedOut: d.timedOut, correct: d.correct, score: d.score } }),
      next: 'confrontation',
      cutLooks,
    }),
    [],
  );
  return <IncidentScreen {...props} incident={MATCH1} config={config} />;
}

import { useMemo } from 'react';
import { CONFRONT2_T, OUTCOMES, OUTCOME_INFO, confrontation2 as content, outcomeFor } from '../story/scenes/confrontation2';
import { ConfrontationView, type ConfrontVariant } from './ConfrontationScreen';
import type { ScreenProps } from './types';

/** After the second call: a shorter confrontation, shaped by both calls; then on to the final whistle. */
export default function Confrontation2Screen(props: ScreenProps) {
  const { game } = props;
  const first = game.match1?.decision ?? 'raise';
  const second = game.match2?.decision ?? 'raise';
  const outcome = outcomeFor(first, second);
  const firstExplained = game.confrontation?.response === 'explain';
  const score = game.match2?.score ?? game.match1?.score ?? { red: 0, blue: 0 };
  const variant = useMemo<ConfrontVariant>(() => {
    const info = OUTCOME_INFO[outcome];
    return {
      id: `second-${outcome}`,
      team: info.team,
      branch: OUTCOMES[outcome],
      T: CONFRONT2_T,
      score,
      heading: content.heading,
      label: info.label,
      choices: content.choices,
      flagUpAtStart: second === 'raise',
      crowd: second === 'down' ? 0.9 : 0.75,
      cheer: second === 'down',
      save: (r) => ({ confrontation2: { outcome, response: r.response } }),
      thoughts: [{ text: info.thought, from: CONFRONT2_T.thought[0], to: CONFRONT2_T.thought[1] }],
      responseThought: firstExplained
        ? { explain: { text: content.thoughts.keepTrying, at: 2400, to: 4600 }, ignore: { text: content.thoughts.hadOne, at: 2600, to: 4800 } }
        : undefined,
      quietFrom: CONFRONT2_T.quietFrom,
      follow: info.follow,
      ending: { kind: 'next', to: 'fulltime', afterMs: 400, fadeMs: 800 },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome, firstExplained, score.red, score.blue, second]);
  return <ConfrontationView {...props} variant={variant} />;
}

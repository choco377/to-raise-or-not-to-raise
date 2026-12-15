import type { ComponentType } from 'react';
import type { ScreenId, ScreenProps } from './types';
import TitleScreen from './TitleScreen';
import NightBeforeScreen from './NightBeforeScreen';
import NextMorningScreen from './NextMorningScreen';
import WokeLateScreen from './WokeLateScreen';
import FieldScreen from './FieldScreen';
import OffsideTutorialScreen from './OffsideTutorialScreen';
import OffsidePracticeScreen from './OffsidePracticeScreen';
import MatchScreen from './MatchScreen';
import ConfrontationScreen from './ConfrontationScreen';
import MemoryScreen from './MemoryScreen';
import Minute88Screen from './Minute88Screen';
import Match2Screen from './Match2Screen';
import Confrontation2Screen from './Confrontation2Screen';
import FulltimeScreen from './FulltimeScreen';
import LaterScreen from './LaterScreen';
import NarrativeScreen from './NarrativeScreen';
import EndingScreen from './EndingScreen';
import LeftOutScreen from './LeftOutScreen';

/** Maps each screen id to the component that draws it. */
export const SCREENS: Record<ScreenId, ComponentType<ScreenProps>> = {
  title: TitleScreen,
  'night-before': NightBeforeScreen,
  'next-morning': NextMorningScreen,
  'woke-late': WokeLateScreen,
  field: FieldScreen,
  'offside-tutorial': OffsideTutorialScreen,
  'offside-practice': OffsidePracticeScreen,
  match: MatchScreen,
  confrontation: ConfrontationScreen,
  memory: MemoryScreen,
  minute88: Minute88Screen,
  match2: Match2Screen,
  confrontation2: Confrontation2Screen,
  fulltime: FulltimeScreen,
  later: LaterScreen,
  narrative: NarrativeScreen,
  ending: EndingScreen,
  'left-out': LeftOutScreen,
};

/** Where the app opens. */
export const FIRST_SCREEN: ScreenId = 'title';

/** Where "Begin" (a new game) starts. */
export const FIRST_SCENE: ScreenId = 'night-before';

export type { ScreenId, ScreenProps };

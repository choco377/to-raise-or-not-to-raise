import type { ComponentType } from 'react';
import type { ScreenId, ScreenProps } from './types';
import TitleScreen from './TitleScreen';
import NightBeforeScreen from './NightBeforeScreen';
import NextMorningScreen from './NextMorningScreen';

/** Maps each screen id to the component that draws it. */
export const SCREENS: Record<ScreenId, ComponentType<ScreenProps>> = {
  title: TitleScreen,
  'night-before': NightBeforeScreen,
  'next-morning': NextMorningScreen,
};

/** Where the app opens. */
export const FIRST_SCREEN: ScreenId = 'title';

/** Where "Begin" (a new game) starts. */
export const FIRST_SCENE: ScreenId = 'night-before';

export type { ScreenId, ScreenProps };

import type { ComponentType } from 'react';
import type { ScreenId, ScreenProps } from './types';
import TitleScreen from './TitleScreen';
import StoryStartScreen from './StoryStartScreen';

/** Maps each screen id to the component that draws it. */
export const SCREENS: Record<ScreenId, ComponentType<ScreenProps>> = {
  title: TitleScreen,
  'story-start': StoryStartScreen,
};

export const FIRST_SCREEN: ScreenId = 'title';

export type { ScreenId, ScreenProps };

/**
 * Pictures for the You tab's rows and the interview card, in the same drawn style as the goal art
 * (lib/goalArt). Bundled locally so they show offline.
 */
import type { ImageSourcePropType } from 'react-native';

export const PROFILE_ART = {
  achievements: require('../assets/profile/achievements.png'),
  industry: require('../assets/profile/industry.png'),
  interviewBrief: require('../assets/profile/interview-brief.png'),
  interviewTarget: require('../assets/profile/interview-briefcase.png'),
  level: require('../assets/profile/level.png'),
  settings: require('../assets/profile/settings.png'),
} satisfies Record<string, ImageSourcePropType>;

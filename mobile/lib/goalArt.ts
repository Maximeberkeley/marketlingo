/**
 * The picture and colour for each learning goal. Every screen that shows a goal (onboarding, the
 * change-goal screen, the You tab) reads them from here, so a goal looks the same everywhere.
 */
import type { ImageSourcePropType } from 'react-native';

export type GoalId = 'join_industry' | 'invest' | 'build_startup' | 'curiosity';

export const GOAL_ART: Record<GoalId, { art: ImageSourcePropType; color: string }> = {
  join_industry: { art: require('../assets/onboarding/goal-join_industry.png'), color: '#22C55E' },
  invest: { art: require('../assets/onboarding/goal-invest.png'), color: '#8B5CF6' },
  build_startup: { art: require('../assets/onboarding/goal-build_startup.png'), color: '#F97316' },
  curiosity: { art: require('../assets/onboarding/goal-curiosity.png'), color: '#8B5CF6' },
};

export function goalArt(goal: string | null | undefined) {
  return goal && goal in GOAL_ART ? GOAL_ART[goal as GoalId] : null;
}

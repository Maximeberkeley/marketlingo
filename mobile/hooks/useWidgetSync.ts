import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { localDateString } from '../lib/dayMath';
import { writeWidgetSnapshot } from '../lib/widgetBridge';
import { buildWidgetSnapshot } from '../lib/widgetSnapshot';

export interface WidgetSyncInput {
  /** Home has loaded this learner's progress for this market. */
  ready: boolean;
  userId?: string | null;
  marketId?: string | null;
  streak?: number | null;
  lessonDone?: boolean;
  completionDay?: string | null;
  drillsCompleted?: number | null;
  gamesCompleted?: number | null;
}

/**
 * Mirrors what Home shows (streak and today's path) to the home-screen widgets:
 * whenever those values change, and again when the app returns to the
 * foreground so a new local day deals fresh terms and resets the path.
 */
export function useWidgetSync(input: WidgetSyncInput): void {
  const latest = useRef(input);
  latest.current = input;

  const sync = useCallback(() => {
    const now = latest.current;
    if (!now.ready || !now.userId || !now.marketId) return;
    writeWidgetSnapshot(buildWidgetSnapshot({
      day: localDateString(),
      userId: now.userId,
      marketId: now.marketId,
      streak: now.streak,
      lessonDone: now.lessonDone,
      completionDay: now.completionDay,
      drillsCompleted: now.drillsCompleted,
      gamesCompleted: now.gamesCompleted,
    }));
  }, []);

  useEffect(() => {
    sync();
  }, [
    sync, input.ready, input.userId, input.marketId, input.streak, input.lessonDone,
    input.completionDay, input.drillsCompleted, input.gamesCompleted,
  ]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
    });
    return () => subscription.remove();
  }, [sync]);
}

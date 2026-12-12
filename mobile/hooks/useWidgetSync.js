import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { localDateString } from "../lib/dayMath";
import { writeWidgetSnapshot } from "../lib/widgetBridge";
import { buildWidgetSnapshot } from "../lib/widgetSnapshot";
function useWidgetSync(input) {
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
      gamesCompleted: now.gamesCompleted
    }));
  }, []);
  useEffect(() => {
    sync();
  }, [
    sync,
    input.ready,
    input.userId,
    input.marketId,
    input.streak,
    input.lessonDone,
    input.completionDay,
    input.drillsCompleted,
    input.gamesCompleted
  ]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    return () => subscription.remove();
  }, [sync]);
}
export {
  useWidgetSync
};

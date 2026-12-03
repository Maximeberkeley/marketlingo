import { cancelRollingLeoNudges, scheduleRollingLeoNudges } from "./leoNudges";
import { rememberStreak } from "./streakGoal";
async function scheduleStreakNotifications(currentStreak, lessonCompletedToday) {
  await rememberStreak(currentStreak);
  await scheduleRollingLeoNudges(lessonCompletedToday);
}
async function cancelStreakNotifications() {
  await cancelRollingLeoNudges();
}
export {
  cancelStreakNotifications,
  scheduleStreakNotifications
};

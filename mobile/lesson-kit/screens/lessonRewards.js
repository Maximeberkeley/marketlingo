const LESSON_BASE_XP = 80;
const STREAK_BONUS_PER_DAY = 15;
const EXTRA_PRACTICE_XP = 15;
function finishLines(lessonLines, streakDays, doneToday) {
  const lessonXp = lessonLines.reduce((sum, l) => sum + l.xp, 0);
  if (doneToday) return { lines: [{ label: "Extra lesson today", xp: EXTRA_PRACTICE_XP }], lessonXp };
  const days = streakDays ?? 0;
  const lines = days > 0 ? [...lessonLines, { label: `${days}-day streak bonus`, xp: STREAK_BONUS_PER_DAY * days }] : lessonLines;
  return { lines, lessonXp };
}
function scoreHeadline(accuracy, total) {
  if (total === 0) return "Lesson complete";
  if (accuracy >= 90) return "Nailed it";
  if (accuracy >= 60) return "Nicely done";
  return "Lesson complete";
}
function lessonRewards(baseXp, accuracy, total, bestCombo, heartsLeft, timeSpentSeconds, doubleXp = false) {
  const lines = [{ label: "Daily lesson", xp: LESSON_BASE_XP }];
  if (baseXp > 0) lines.push({ label: "Answers", xp: baseXp });
  if (total > 0 && accuracy === 100) lines.push({ label: "Flawless run", xp: 25 });
  if (heartsLeft === 3 && accuracy < 100) lines.push({ label: "All hearts intact", xp: 10 });
  if (bestCombo >= 3) lines.push({ label: `${bestCombo} in a row`, xp: bestCombo * 3 });
  if (total > 0 && timeSpentSeconds > 0 && timeSpentSeconds < 180 && accuracy >= 80)
    lines.push({ label: "Sharp and quick", xp: 15 });
  if (doubleXp) lines.push({ label: "Double XP", xp: lines.reduce((sum, l) => sum + l.xp, 0) });
  return lines;
}
export {
  EXTRA_PRACTICE_XP,
  LESSON_BASE_XP,
  STREAK_BONUS_PER_DAY,
  finishLines,
  lessonRewards,
  scoreHeadline
};

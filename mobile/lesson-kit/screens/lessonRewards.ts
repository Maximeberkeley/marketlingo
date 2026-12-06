export interface XpLine { label: string; xp: number }

/** The daily lesson's guaranteed XP: at least twice a top Deep Case (see CASE_XP). */
export const LESSON_BASE_XP = 80;
/** Banked per streak day on top of the day's lesson (hooks/useUserXP XP_REWARDS.STREAK_BONUS). */
export const STREAK_BONUS_PER_DAY = 15;
/** A second lesson on a day already done banks only this (hooks/useSessionFlow). */
export const EXTRA_PRACTICE_XP = 15;

/**
 * What the completion screen lists, so it shows exactly what saving banks: the day's lesson lines plus
 * the streak bonus saving adds on top, or only the extra-practice XP for a second lesson that day.
 * `lessonXp` (the lesson lines alone) is what the screen hands to saving, which adds the bonus itself.
 */
export function finishLines(lessonLines: XpLine[], streakDays: number | undefined, doneToday: boolean): { lines: XpLine[]; lessonXp: number } {
  const lessonXp = lessonLines.reduce((sum, l) => sum + l.xp, 0);
  if (doneToday) return { lines: [{ label: 'Extra lesson today', xp: EXTRA_PRACTICE_XP }], lessonXp };
  const days = streakDays ?? 0;
  const lines = days > 0 ? [...lessonLines, { label: `${days}-day streak bonus`, xp: STREAK_BONUS_PER_DAY * days }] : lessonLines;
  return { lines, lessonXp };
}

export function scoreHeadline(accuracy: number, total: number): string {
  if (total === 0) return 'Lesson complete';
  if (accuracy >= 90) return 'Nailed it';
  if (accuracy >= 60) return 'Nicely done';
  return 'Lesson complete';
}

/**
 * One ledger supplies both the itemized display and the final total. While Double XP runs the subtotal is
 * matched by its own "Double XP" line, so the screen still shows exactly what is banked.
 */
export function lessonRewards(baseXp: number, accuracy: number, total: number,
  bestCombo: number, heartsLeft: number | undefined, timeSpentSeconds: number, doubleXp = false): XpLine[] {
  const lines: XpLine[] = [{ label: 'Daily lesson', xp: LESSON_BASE_XP }];
  if (baseXp > 0) lines.push({ label: 'Answers', xp: baseXp });
  if (total > 0 && accuracy === 100) lines.push({ label: 'Flawless run', xp: 25 });
  if (heartsLeft === 3 && accuracy < 100) lines.push({ label: 'All hearts intact', xp: 10 });
  if (bestCombo >= 3) lines.push({ label: `${bestCombo} in a row`, xp: bestCombo * 3 });
  if (total > 0 && timeSpentSeconds > 0 && timeSpentSeconds < 180 && accuracy >= 80)
    lines.push({ label: 'Sharp and quick', xp: 15 });
  if (doubleXp) lines.push({ label: 'Double XP', xp: lines.reduce((sum, l) => sum + l.xp, 0) });
  return lines;
}
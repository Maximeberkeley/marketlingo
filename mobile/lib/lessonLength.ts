/**
 * How long the daily lesson takes, as every screen states it. Lessons store duration_minutes
 * (5 for every hand-written lesson), and the app promises five minutes a day; a stack without a
 * value reads as LESSON_MINUTES.
 */
export const LESSON_MINUTES = 5;

export function lessonMinutes(durationMinutes?: number | null): number {
  return typeof durationMinutes === 'number' && durationMinutes > 0 ? Math.round(durationMinutes) : LESSON_MINUTES;
}

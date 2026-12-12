import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

import { EXTRA_PRACTICE_XP, STREAK_BONUS_PER_DAY, finishLines, lessonRewards } from '../mobile/lesson-kit/screens/lessonRewards';
import { LESSON_MINUTES, lessonMinutes } from '../mobile/lib/lessonLength';

const read = (f: string) => readFileSync(f, 'utf8');

describe('both lesson finish screens show the same XP', () => {
  const lesson = lessonRewards(40, 100, 4, 4, undefined, 120);
  const lessonXp = lesson.reduce((s, l) => s + l.xp, 0);

  it('lists the streak bonus saving adds, and hands saving the lesson XP alone', () => {
    const { lines, lessonXp: saved } = finishLines(lesson, 4, false);
    expect(lines.at(-1)).toEqual({ label: '4-day streak bonus', xp: 4 * STREAK_BONUS_PER_DAY });
    expect(lines.reduce((s, l) => s + l.xp, 0)).toBe(lessonXp + 60);
    expect(saved).toBe(lessonXp);
  });

  it('shows only the extra-practice XP for a second lesson that day', () => {
    expect(finishLines(lesson, 4, true).lines).toEqual([{ label: 'Extra lesson today', xp: EXTRA_PRACTICE_XP }]);
  });

  it('uses the same numbers as saving', () => {
    expect(read('mobile/hooks/useUserXP.ts')).toContain(`STREAK_BONUS: ${STREAK_BONUS_PER_DAY},`);
    const flow = read('mobile/hooks/useSessionFlow.ts');
    expect(flow).toContain(`isExtraPractice ? ${EXTRA_PRACTICE_XP} :`);
    expect(read('mobile/app/(tabs)/home.tsx')).toContain('doneToday={Boolean(lessonCompletedToday)}');
    expect(read('mobile/lesson-kit/screens/LessonComplete.tsx')).toContain('await onDone(ledger.lessonXp)');
  });

  it('does not warn about the streak when today is already done', () => {
    expect(read('mobile/lesson-kit/screens/LessonScreen.tsx')).toContain('{!doneToday && typeof streakDays');
  });
});

describe('lesson length', () => {
  it('says 5 minutes like the data, everywhere', () => {
    expect(LESSON_MINUTES).toBe(5);
    expect(lessonMinutes(null)).toBe(5);
    expect(lessonMinutes(7)).toBe(7);
    for (const f of ['mobile/components/course/CourseJourney.tsx', 'mobile/components/home/LessonGoalsScreen.tsx']) expect(read(f)).not.toMatch(/6 min/);
  });
});

describe('change password', () => {
  it('uses an in-app sheet that works on Android, not the iOS-only Alert.prompt', async () => {
    expect(read('mobile/app/settings.tsx')).not.toContain('Alert.prompt');
    const { passwordProblem } = await import('../mobile/lib/passwordRules');
    expect(passwordProblem('abc', 'abc')).toMatch(/at least 6/);
    expect(passwordProblem('abcdef', 'abcdeg')).toMatch(/don’t match/);
    expect(passwordProblem('abcdef', 'abcdef')).toBeNull();
  });
});

describe('robotics Day 30', () => {
  it('Spot the fake no longer gives away the next question', () => {
    const src = read('scripts/lessons/robotics/days_25_30.py');
    const day30 = src.slice(src.indexOf("'day': 30"));
    const fake = day30.slice(day30.indexOf("'kind': 'spotFake'"), day30.indexOf("'kind': 'multipleChoice'"));
    expect(fake).not.toContain('20,000');
    expect(day30).toContain("'Optimus has more than 10,000 unique parts.'");
    expect(read('supabase/functions/load-handwritten-lessons-3/data/robotics.ts')).toContain('Optimus has more than 10,000 unique parts.');
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('Intel quiz never fills in with generic questions', () => {
  const news = read('mobile/components/home/DailyNews.tsx');
  it('has no filler quiz whose answer is always the first option', () => {
    expect(news).not.toContain('buildFallbackQuiz');
    expect(news).not.toContain('It is mostly unrelated background noise.');
    expect(news).toContain("Couldn't write a quiz for this story right now.");
  });
  it('drops a generated question without a valid answer instead of grading it against option one', () => {
    expect(news).toContain('if (!Number.isInteger(rawCorrectIndex) || rawCorrectIndex < 0 || rawCorrectIndex >= options.length) return null;');
    expect(news).not.toMatch(/rawCorrectIndex : 0/);
  });
});

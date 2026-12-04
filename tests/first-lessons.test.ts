import { describe, expect, it } from 'vitest';
import { FIRST_LESSONS, firstLessonFor } from '../mobile/lib/firstLessons';
import { markets } from '../mobile/lib/markets';

const lessons = Object.values(FIRST_LESSONS);

describe('onboarding first lessons', () => {
  it('covers every industry in the picker (AI plays the demo lesson)', () => {
    for (const m of markets) {
      if (m.id === 'ai') expect(firstLessonFor('ai')).toBeNull();
      else expect(firstLessonFor(m.id), m.id).not.toBeNull();
    }
  });

  it.each(lessons.map(l => [l.marketId, l] as const))('%s is playable', (_id, l) => {
    expect(l.guess.options.filter(o => o.correct)).toHaveLength(1);
    expect(l.quiz.answer).toBeGreaterThanOrEqual(0);
    expect(l.quiz.answer).toBeLessThan(l.quiz.options.length);
    expect(new Set(l.quiz.options).size).toBe(l.quiz.options.length);
    const h = l.handsOn;
    if (h.kind === 'sort') {
      for (const item of h.items) expect(h.buckets, item.label).toContain(item.bucket);
      for (const b of h.buckets) expect(h.items.some(i => i.bucket === b), b).toBe(true);
    }
    if (h.kind === 'order') expect(h.steps.length).toBeGreaterThanOrEqual(3);
    if (h.kind === 'reveal') expect(h.items.length).toBeGreaterThanOrEqual(3);
  });

  it.each(lessons.map(l => [l.marketId, l] as const))('%s cites a source for every step and stays plain', (_id, l) => {
    for (const src of [l.guess.source, l.handsOn.source, l.quiz.source]) expect(src.url).toMatch(/^https:\/\//);
    const copy = JSON.stringify(l);
    expect(copy).not.toMatch(/[—–]/); // house style: no dashes
  });
});

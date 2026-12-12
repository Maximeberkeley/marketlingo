import { describe, expect, it } from 'vitest';
import { buildWidgetSnapshot, dailyTerms, WIDGET_MAX_TERMS } from '../mobile/lib/widgetSnapshot';
import { glossaryEntriesFor } from '../mobile/lesson-kit/glossary';
import { DAILY_CASES } from '../mobile/lib/homeSteps';

const DAY = '2026-11-28';

describe('widget snapshot', () => {
  it('shows nobody\'s progress when signed out', () => {
    const snap = buildWidgetSnapshot({ day: DAY, userId: null, marketId: 'aerospace', streak: 9, lessonDone: true });
    expect(snap).toEqual({
      day: DAY, signedIn: false, streak: 0, lessonDone: false, arenaDone: false,
      casesDone: 0, casesTotal: DAILY_CASES, market: '', terms: [],
    });
  });

  it('mirrors Home for a signed-in learner', () => {
    const snap = buildWidgetSnapshot({
      day: DAY, userId: 'u1', marketId: 'aerospace', streak: 12, lessonDone: true,
      completionDay: DAY, drillsCompleted: 1, gamesCompleted: 2,
    });
    expect(snap.signedIn).toBe(true);
    expect(snap.streak).toBe(12);
    expect(snap.lessonDone).toBe(true);
    expect(snap.arenaDone).toBe(true);
    expect(snap.casesDone).toBe(2);
    expect(snap.casesTotal).toBe(DAILY_CASES);
    expect(snap.market).toBe('aerospace');
  });

  it('never carries yesterday\'s Arena or cases into today', () => {
    const snap = buildWidgetSnapshot({
      day: DAY, userId: 'u1', marketId: 'aerospace', streak: 12, lessonDone: false,
      completionDay: '2026-11-27', drillsCompleted: 3, gamesCompleted: 3,
    });
    expect(snap.arenaDone).toBe(false);
    expect(snap.casesDone).toBe(0);
  });

  it('clamps cases to the daily quota and cleans odd numbers', () => {
    const snap = buildWidgetSnapshot({
      day: DAY, userId: 'u1', marketId: 'aerospace', streak: -4 as number, lessonDone: true,
      completionDay: DAY, drillsCompleted: 0, gamesCompleted: 99,
    });
    expect(snap.casesDone).toBe(DAILY_CASES);
    expect(snap.arenaDone).toBe(false);
    expect(snap.streak).toBe(0);
  });
});

describe('daily flip-card terms', () => {
  it('uses only the app\'s own glossary, word for word', () => {
    const glossary = new Map(glossaryEntriesFor('aerospace').map(e => [e.term.trim(), e.definition.trim()]));
    const terms = dailyTerms('aerospace', DAY);
    expect(terms.length).toBeGreaterThan(0);
    for (const t of terms) expect(glossary.get(t.term)).toBe(t.definition);
  });

  it('fits the widget: short terms, short definitions, no duplicates', () => {
    const terms = dailyTerms('aerospace', DAY);
    expect(terms.length).toBeLessThanOrEqual(WIDGET_MAX_TERMS);
    expect(new Set(terms.map(t => t.term)).size).toBe(terms.length);
    expect(new Set(terms.map(t => t.definition.toLowerCase())).size).toBe(terms.length);
    for (const t of terms) {
      expect(t.term.length).toBeLessThanOrEqual(22);
      expect(t.definition.length).toBeLessThanOrEqual(110);
    }
  });

  it('deals the same deck all day and a different order the next day', () => {
    const a = dailyTerms('aerospace', DAY).map(t => t.term);
    const b = dailyTerms('aerospace', DAY).map(t => t.term);
    const next = dailyTerms('aerospace', '2026-11-29').map(t => t.term);
    expect(b).toEqual(a);
    expect(next).not.toEqual(a);
  });

  it('gives no terms without a market', () => {
    expect(dailyTerms(null, DAY)).toEqual([]);
    expect(dailyTerms('', DAY)).toEqual([]);
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildArena } from '../mobile/lesson-kit/arena/buildArena';
import { DANGLING_PRONOUN, quickFireFrom } from '../mobile/lesson-kit/arena/arenaGames';
import { studiedMaterial } from '../mobile/lesson-kit/practice/studiedMaterial';
import aerospace from './fixtures/aerospace-day1.json';

const fake = (statements: string[], fakeIndex: number) => ({ kind: 'spotFake' as const, id: 'f', prompt: 'One of these is false. Tap it.', statements, fakeIndex });

describe('Quick fire cards read on their own', () => {
  it('leaves out lesson lines that lean on a pronoun, but keeps term cards whose definition says "it"', () => {
    const deck = quickFireFrom({
      spotFakes: [fake([
        'The FAA calls it the first new civil category since helicopters.',
        'The FAA issued its final rule for powered-lift aircraft in October 2024.',
        'Powered-lift pilots must train with two sets of controls.',
        'Powered-lift aircraft take off vertically and cruise like airplanes.',
      ], 2)],
      terms: [{ term: 'FAA', definition: 'The US regulator. It certifies every airliner design.' }],
    }, 'q')!;
    const texts = deck.cards.map(card => card.text);
    expect(texts).not.toContain('The FAA calls it the first new civil category since helicopters.');
    expect(texts).not.toContain('The FAA issued its final rule for powered-lift aircraft in October 2024.');
    expect(texts).toContain('FAA: The US regulator. It certifies every airliner design.');
    expect(deck.cards.some(card => !card.isTrue)).toBe(true);
  });

  it('treats only real pronouns as dangling', () => {
    expect(DANGLING_PRONOUN.test('They cruise like airplanes.')).toBe(true);
    expect(DANGLING_PRONOUN.test('This year the FAA wrote the rule.')).toBe(false);
    expect(DANGLING_PRONOUN.test('Itinerary and Italy are not pronouns.')).toBe(false);
  });

  it('shows the lesson key terms on every Arena Quick fire deck', () => {
    const lesson = { ...aerospace, ...studiedMaterial(aerospace.authored_lesson) };
    let decks = 0;
    for (let run = 0; run < 20; run++) {
      for (const q of buildArena({ marketId: 'aerospace', marketName: 'Aerospace', trainer: [], drills: [], stats: [], studied: [lesson] }).flatMap(w => w.exercises)) {
        if (q.kind !== 'quickFire') continue;
        decks++;
        expect(q.terms).toEqual(['fuselage', 'OEM', 'avionics']);
      }
    }
    expect(decks).toBeGreaterThan(0);
  });

  it('draws the terms above the line to judge', () => {
    const screen = readFileSync('mobile/lesson-kit/modules/QuickFire.tsx', 'utf8');
    expect(screen).toContain('Lesson terms: {exercise.terms.join');
  });
});

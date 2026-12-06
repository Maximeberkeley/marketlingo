import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFINITION_PROMPT } from '../mobile/lesson-kit/arena/buildArena';
import { reviewAnswer, reviewQuestion } from '../mobile/lesson-kit/arena/arenaReview';
import { withCaseBrief } from '../mobile/lib/reviewLedger';
import type { Exercise } from '../mobile/lesson-kit/types';

const read = (p: string) => readFileSync(p, 'utf8');

describe('the Arena summary agrees with what was asked', () => {
  it('lists every bucket of a sort', () => {
    const sort: Exercise = { kind: 'sortSignal', id: 's', prompt: 'Match each job to its orbit.', buckets: ['Low', 'Medium', 'Geostationary'],
      items: [{ text: 'Space station crew lab', bucket: 0 }, { text: 'GPS navigation', bucket: 1 }, { text: 'DISH TV broadcasting', bucket: 2 }] };
    expect(reviewAnswer(sort)).toBe('Low: Space station crew lab · Medium: GPS navigation · Geostationary: DISH TV broadcasting');
  });

  it('keeps the question after a set-up sentence', () => {
    const q: Exercise = { kind: 'numberSense', id: 'n', min: 0, max: 1000, value: 240, unit: 'ms',
      prompt: 'A signal travels about 71,600 km up to a geostationary satellite and back down. At 300,000 km per second, how many milliseconds does that take?' };
    expect(reviewQuestion(q)).toContain('how many milliseconds does that take?');
  });

  it('quotes the gapped line whole, with both quote marks, and a long definition whole', () => {
    const gap: Exercise = { kind: 'multipleChoice', id: 'g', prompt: "Fill the gap in the lesson's takeaway.", options: ['anode', 'cathode', 'electrolyte'], correctIndex: 0,
      context: 'China refines 90% of battery-grade graphite, the main _____ material, and has required export licenses since December 2023.' };
    expect(reviewQuestion(gap)).toBe("Fill the gap in the lesson's takeaway. \"China refines 90% of battery-grade graphite, the main _____ material, and has required export licenses since December 2023.\"");
    const two: Exercise = { ...gap, context: 'Falcon 9 reuses its booster, but throws away the _____. In 2025, 157 of 165 launches used boosters that had flown before.' };
    expect(reviewQuestion(two)).toBe("Fill the gap in the lesson's takeaway. \"Falcon 9 reuses its booster, but throws away the _____.\"");
    const def: Exercise = { ...gap, prompt: DEFINITION_PROMPT, context: 'The Agricultural Foreign Investment Disclosure Act requires foreign farmland owners to report their holdings to USDA.' };
    expect(reviewQuestion(def)).toContain('report their holdings to USDA."');
  });

  it('shows both false cards of a Quick fire deck', () => {
    const deck: Exercise = { kind: 'quickFire', id: 'q', prompt: 'True or false?', cards: [
      { text: 'Adaptation: A database linking fossil fuel and cement emissions to the companies and states that produced them.', isTrue: false },
      { text: 'The final deal set a fossil fuel phase-out date.', isTrue: false },
      { text: 'Mitigation: cutting emissions.', isTrue: true },
    ] };
    expect(reviewAnswer(deck)).toContain('The final deal set a fossil fuel phase-out date.');
  });

  it('names a review round as itself, not as the Daily Arena', () => {
    expect(read('mobile/lesson-kit/arena/ArenaScreen.tsx')).toContain("fixedXp !== undefined && waves.length === 1 && waves[0]?.name ? waves[0].name : 'Daily Arena'");
  });
});

describe('feedback shows the answer', () => {
  it('shows a Deep Case stage its case brief when it comes back alone, unless the brief holds the answer', () => {
    const brief = 'In October 2024, Raytheon agreed to pay $428 million to settle claims it gave untruthful certified cost data to the Pentagon. It was part of more than $950 million in settlements.';
    const chain: Exercise = { kind: 'buildChain', id: 'c', prompt: 'Follow the case in order.', steps: ['A', 'B', 'C'] };
    const number: Exercise = { kind: 'numberSense', id: 'n', prompt: 'How many millions did Raytheon agree to pay?', min: 0, max: 1000, value: 428 };
    const call: Exercise = { kind: 'theCall', id: 't', situation: 'You run compliance.', prompt: 'What do you do?', options: ['a', 'b'], correctIndex: 0 };
    const [a, b, c] = withCaseBrief([chain, number, call], brief);
    expect(a.brief).toBe(brief);
    expect(b.brief).toBeUndefined();
    expect(c.brief).toBeUndefined();
    expect(read('mobile/app/deep-case.tsx')).toContain('withCaseBrief(result.missed ?? [], deepCase.situation)');
    expect(read('mobile/lesson-kit/arena/ArenaScreen.tsx')).toContain('Case: {exercise.brief}');
  });
  it('fills the whole chain when the clock runs out mid-chain', () => {
    const chain = read('mobile/lesson-kit/modules/BuildChain.tsx');
    expect(chain).toContain("const filled = slot < placed.length || phase === 'feedback';");
    expect(chain).toContain('exercise.steps[placed[slot] ?? slot]');
  });
});

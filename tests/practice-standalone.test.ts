import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildArena } from '../mobile/lesson-kit/arena/buildArena';
import { fillBlankFrom, termShape } from '../mobile/lesson-kit/arena/arenaGames';
import { withoutExpansion } from '../mobile/lesson-kit/sequencer/lessonChecks';
import { practiceSourceLabel, questionSourceLabel, revealsAnswer, studiedMaterial } from '../mobile/lesson-kit/practice/studiedMaterial';
import type { Exercise } from '../mobile/lesson-kit/types';
import cyberRows from '../supabase/functions/load-handwritten-lessons/data/cybersecurity';
import spaceRows from '../supabase/functions/load-handwritten-lessons/data/spacetech';

const read = (p: string) => readFileSync(p, 'utf8');
type Row = { id: string; title: string; tags: string[]; authored_lesson: unknown; slides: { slide_number: number; title: string; body: string }[] };
const lessonOf = (rows: unknown[], day: number) => {
  const row = (rows as Row[]).find(r => r.tags.includes(`day-${day}`) && r.tags.includes('goal:career'))!;
  return {
    stackId: row.id, title: row.title, day,
    slides: row.slides.map(s => ({ slideNumber: s.slide_number, title: s.title, body: s.body })),
    ...studiedMaterial(row.authored_lesson),
  };
};

describe('hand-written lessons play only the terms they wrote', () => {
  it('never turns a "Label: text" card line into a term to name', () => {
    // Cybersecurity day 18 and Space Tech day 8 write no key terms; their cards say
    // "The claim: public security statements..." and "Geostationary: a few large satellites far away."
    const lessons = [lessonOf(cyberRows, 18), lessonOf(spaceRows, 8), lessonOf(spaceRows, 7), lessonOf(spaceRows, 9)];
    expect(lessons[0].keyTerms).toHaveLength(0);
    expect(lessons[0].questions.length).toBeGreaterThan(0);
    for (let run = 0; run < 25; run++) {
      const text = JSON.stringify(buildArena({ marketId: 'spacetech', marketName: 'Space Tech', trainer: [], drills: [], stats: [], studied: lessons }));
      expect(text).not.toContain('public security statements did not match reality');
      expect(text).not.toContain('a few large satellites far away');
      expect(text).not.toContain('"The claim"');
    }
  });
});

describe('a question read days later stands on its own', () => {
  const faceOff = (title: string, day = 26): Exercise => ({
    kind: 'faceOff', id: 'f', prompt: 'What is the savings estimate CMS gave for the rule?',
    left: { name: '$150 billion' }, right: { name: '$15 billion' }, correctIndex: 1,
    source: { type: 'lesson', day, title },
  });

  it('leaves a lesson title out of the unanswered question when it states the answer', () => {
    expect(questionSourceLabel(faceOff('$15 billion from faster approvals'))).toBe('From Day 26');
    // After the answer, and for titles that give nothing away, the full label stays.
    expect(practiceSourceLabel(faceOff('$15 billion from faster approvals'))).toBe('From Day 26 · $15 billion from faster approvals');
    expect(questionSourceLabel(faceOff('Faster approvals'))).toBe('From Day 26 · Faster approvals');
    const number: Exercise = { kind: 'numberSense', id: 'n', prompt: 'How many euros per gram over target does the EU fine, per car sold?', min: 0, max: 200, value: 95, unit: '€', source: { type: 'lesson', day: 28, title: '€95 per gram, per car' } };
    expect(questionSourceLabel(number)).toBe('From Day 28');
    // A figure both options share proves nothing.
    expect(revealsAnswer('Two 10-year bets', { ...faceOff('x'), left: { name: '10 years, A' }, right: { name: '10 years, B' } })).toBe(false);
    expect(read('mobile/lesson-kit/arena/ArenaScreen.tsx')).toContain("phase === 'feedback' ? practiceSourceLabel(exercise) : questionSourceLabel(exercise)");
  });


  it('keeps fill-the-gap decoys shaped like the answer', () => {
    expect(termShape('GWh')).toBe('acronym');
    expect(termShape('anode')).toBe('words');
    const terms = [{ term: 'anode', definition: 'The battery electrode that stores lithium while charging.' }];
    const decoys = [
      { term: 'GWh', definition: 'Gigawatt-hour, a unit of battery production capacity.' },
      { term: 'ICE', definition: 'Internal combustion engine, the petrol or diesel engine.' },
      { term: 'cathode', definition: 'The battery electrode that sets most of its chemistry and cost.' },
      { term: 'electrolyte', definition: 'The material that carries lithium ions between electrodes.' },
    ];
    for (let run = 0; run < 20; run++) {
      const q = fillBlankFrom('China refines 90% of battery-grade graphite, the main anode material, and requires export licenses.', terms, decoys, 'g')!;
      expect(q.options.sort()).toEqual(['anode', 'cathode', 'electrolyte']);
    }
  });

  it('does not spell an acronym out after a comma either', () => {
    expect(withoutExpansion('LEO', 'Low Earth orbit, about 160 to 2,000 km up.')).toBe('About 160 to 2,000 km up.');
    expect(withoutExpansion('AFIDA', 'The Agricultural Foreign Investment Disclosure Act, which requires foreign farmland owners to report holdings.'))
      .toBe('Requires foreign farmland owners to report holdings.');
    expect(withoutExpansion('OEM', 'Original equipment manufacturer. In aerospace, the company that builds the aircraft.')).toBe('In aerospace, the company that builds the aircraft.');
    expect(withoutExpansion('FAA', 'The US regulator, which certifies every airliner design.')).toBe('The US regulator, which certifies every airliner design.');
  });
});

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import { buildBeats } from '../mobile/lesson-kit/sequencer/buildBeats';
import { cardCopy, normalizedCopy } from '../mobile/lesson-kit/cardPresentation';
import { shortText } from '../mobile/lesson-kit/text';

const read = (path: string) => readFileSync(path, 'utf8');
const transform = (source: string, loader = 'tsx', format = 'cjs') => execFileSync(process.execPath,
  ['--input-type=module', '-e', `import {transformSync} from 'esbuild'; process.stdout.write(transformSync(${JSON.stringify(source)}, {loader:${JSON.stringify(loader)},jsx:'transform',format:${JSON.stringify(format)},target:'es2020'}).code);`], { encoding: 'utf8' });

type Node = { type: any; props: any; children: any[] };
const createElement = (type: any, props: any, ...children: any[]): Node => ({ type, props: props || {}, children: children.flat() });
/** Every string rendered anywhere in a plain element tree. */
const strings = (node: any): string[] => node == null || node === false ? [] : typeof node === 'string' || typeof node === 'number'
  ? [String(node)] : Array.isArray(node) ? node.flatMap(strings) : [...strings(node.props?.text), ...strings(node.children)];
/** Runs a lesson-kit module without React Native: hooks keep their first value, components stay as tags. */
function load(path: string, extra: Record<string, unknown> = {}) {
  const animated = { Value: class { interpolate() { return 0; } }, ValueXY: class { x = 0; y = 0; }, View: 'Animated.View', spring: () => ({ start() {} }), sequence: () => ({ start() {} }), timing: () => ({}) };
  const context: any = {
    module: { exports: {} }, exports: {},
    React: { createElement, Fragment: 'Fragment' },
    useState: (initial: any) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useMemo: (fn: () => any) => fn(), useEffect: () => {}, useRef: (value: any) => ({ current: value }),
    View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity', Animated: animated, Feather: 'Feather',
    StyleSheet: { create: (styles: any) => styles }, PanResponder: { create: () => ({ panHandlers: {} }) },
    ColorText: 'ColorText', tokens: new Proxy({}, { get: () => new Proxy({}, { get: () => 1 }) }),
    Prompt: 'Prompt', shuffle: (items: any[]) => [...items].reverse(), tap: () => {}, tick: () => {},
    useShake: () => ({ shake: () => {}, translateX: 0 }), stepScore: () => 1, shortLabel: (text: string) => text,
    ...extra,
  };
  runInNewContext(transform(read(path).replace(/^import [\s\S]*?;\n/gm, '')), context);
  return context.module.exports;
}

describe('Daily lesson UX pass', () => {
  it('keys the XP pop apart from the feedback footer so finished pops unmount', () => {
    const screen = read('mobile/lesson-kit/screens/LessonScreen.tsx');
    // Both are children of the lesson root; a shared key kept stale "+XP" pops on screen for the whole lesson.
    expect(screen).toMatch(/<FeedbackFooter\s+key=\{exercise\.id\}/);
    expect(screen).toContain('key={`xp-pop-${exercise.id}`}');
    expect(screen).not.toMatch(/<Animated\.View\s+key=\{exercise\.id\}/);
  });

  it('shows the whole Number sense question, not only its setup sentence', () => {
    const prompt = 'A cache hit costs 0.1 times the input price. If input costs $3 per million tokens, what do a million cached tokens cost, in cents?';
    const shown: string[] = [];
    const { Prompt } = load('mobile/lesson-kit/modules/shared.tsx', {
      ColorText: (props: any) => { shown.push(props.text); return null; }, shortText,
    });
    const render = (props: any) => { const tree = Prompt(props); strings(tree); const walk = (n: any): void => { if (!n || typeof n !== 'object') return; if (typeof n.type === 'function') n.type(n.props); (n.children || []).forEach(walk); }; walk(tree); };
    render({ text: prompt, eyebrow: 'Number sense' });
    expect(shown.at(-1)).toBe('A cache hit costs 0.1 times the input price.');
    render({ text: prompt, eyebrow: 'Number sense', maxLength: 160 });
    expect(shown.at(-1)).toBe(prompt);
    const numberSense = read('mobile/lesson-kit/modules/NumberSense.tsx');
    expect(numberSense).toContain('maxLength={NUMBER_SENSE_PROMPT_MAX}');
    expect(numberSense).toMatch(/NUMBER_SENSE_PROMPT_MAX = 160/);
    expect(read('scripts/lessons/fitcheck.mjs')).toContain('numberSense: { prompt: [2, 160] }');
  });

  it('never shows the same fallback rule on two cards in a row in a reading-only lesson', () => {
    const slides = [
      { slideNumber: 1, title: 'Layer 1', body: 'The OEM designs the aircraft, assembles it and gets the design approved by the regulator.' },
      { slideNumber: 2, title: 'The rule', body: 'The OEM signs for the whole aircraft. The tiers below it build much of what flies.' },
    ];
    const cards = buildBeats('Who builds an airliner', slides).lesson.exercises;
    for (let i = 1; i < cards.length; i++) {
      const before = normalizedCopy(cardCopy(cards[i - 1]).join(' '));
      const now = normalizedCopy(cardCopy(cards[i]).join(' '));
      expect(before.includes(now), `card ${i} repeats card ${i - 1}`).toBe(false);
    }
    // A written takeaway still closes the lesson.
    const withRule = buildBeats('Who builds an airliner', slides, { key_takeaway: 'The tiers below it build much of what flies.' }).lesson.exercises;
    expect(withRule.at(-1)?.id).toBe('beat-takeaway');
  });

  it('shows the finished chain and sort when a graded card is reopened with Back', () => {
    const { BuildChain } = load('mobile/lesson-kit/modules/BuildChain.tsx');
    const chain = { kind: 'buildChain', id: 'chain', prompt: 'Put it in order.', steps: ['First step', 'Second step', 'Third step'] };
    const reopened = strings(BuildChain({ exercise: chain, phase: 'feedback', onChange: () => {} }));
    expect(reopened).not.toContain('Starts here');
    expect(reopened.indexOf('First step')).toBeLessThan(reopened.indexOf('Second step'));
    expect(strings(BuildChain({ exercise: chain, phase: 'answering', onChange: () => {} }))).toContain('Starts here');

    const { SortSignal } = load('mobile/lesson-kit/modules/SortSignal.tsx');
    const sort = { kind: 'sortSignal', id: 'sort', prompt: 'Sort them.', buckets: ['OEM', 'MRO'],
      items: [{ text: 'Boeing', bucket: 0 }, { text: 'AAR', bucket: 1 }, { text: 'Airbus', bucket: 0 }] };
    const sorted = strings(SortSignal({ exercise: sort, phase: 'feedback', onChange: () => {} })).join(' ').replace(/\s+/g, ' ');
    expect(sorted).not.toContain('Drag me');
    expect(sorted).toContain('All sorted.');
    expect(sorted).toMatch(/OEM 2/);
    expect(sorted).toContain('3 / 3 sorted');
    expect(strings(SortSignal({ exercise: sort, phase: 'answering', onChange: () => {} })).join(' ')).toContain('Drag me');
  });

  it('keeps the finish button on screen, promises no XP on a review run and measures time at the tap', () => {
    const complete = read('mobile/lesson-kit/screens/LessonComplete.tsx');
    expect(complete.indexOf('</ScrollView>')).toBeLessThan(complete.indexOf('<PrimaryButton'));
    expect(complete).toMatch(/\{review \? \(/);
    expect(complete).toContain('{total > 0 && !review &&');
    const screen = read('mobile/lesson-kit/screens/LessonScreen.tsx');
    expect(screen).toContain('review={isReview}');
    expect(screen).toMatch(/onDone=\{xp =>[\s\S]{0,400}timeSpentSeconds: Math\.round\(\(Date\.now\(\) - startedAt\.current\) \/ 1000\)/);
    expect(read('mobile/components/slides/LessonKitReader.tsx')).toContain('isReview={isReview}');
  });

  it('keeps every touched JavaScript copy in sync with its source', () => {
    for (const path of ['lesson-kit/screens/LessonScreen.tsx', 'lesson-kit/screens/LessonComplete.tsx', 'lesson-kit/modules/shared.tsx',
      'lesson-kit/modules/NumberSense.tsx', 'lesson-kit/modules/BuildChain.tsx', 'lesson-kit/modules/SortSignal.tsx',
      'lesson-kit/sequencer/buildBeats.ts', 'components/slides/LessonKitReader.tsx']) {
      const js = read(`mobile/${path.replace(/\.tsx?$/, '.js')}`);
      expect(js, path).toBe(transform(read(`mobile/${path}`), path.endsWith('tsx') ? 'tsx' : 'ts', 'esm'));
      if (js.includes('React.createElement')) expect(js, path).toMatch(/import React\b/);
    }
  }, 60000);
});

import type { Exercise, KeyTerm } from '../types';

export type AuthoredQuestion = Extract<Exercise, { kind: 'multipleChoice' | 'numberSense' | 'sortSignal' | 'buildChain' | 'theCall' | 'faceOff' | 'spotFake' }>;

export interface StudiedMaterial {
  questions: AuthoredQuestion[];
  keyTerms: KeyTerm[];
  /** The lesson's one-line rule, its takeaway and its opening headline, word for word. */
  rule?: string;
  takeaway?: string;
  headline?: string;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isTextList = (value: unknown, min: number) => Array.isArray(value) && value.length >= min && value.every(isText);

/** Read the verified lesson, without rewriting its copy or answers. */
export function studiedMaterial(value: unknown): StudiedMaterial {
  const questions: AuthoredQuestion[] = [];
  const terms = new Map<string, KeyTerm>();
  let rule: string | undefined;
  let takeaway: string | undefined;
  let headline: string | undefined;
  if (!value || typeof value !== 'object' || !('exercises' in value) || !Array.isArray(value.exercises)) {
    return { questions, keyTerms: [] };
  }
  for (const exercise of value.exercises) {
    if (!exercise || typeof exercise !== 'object') continue;
    if (exercise.id === 'rule' && isText(exercise.text)) rule = exercise.text.trim();
    if (exercise.kind === 'sayIt' && isText(exercise.takeaway)) takeaway = exercise.takeaway.trim();
    if (exercise.kind === 'coldOpen' && isText(exercise.headline) && !headline) headline = exercise.headline.trim();
    for (const entry of [...(Array.isArray(exercise.keyTerms) ? exercise.keyTerms : []), ...(exercise.keyTerm ? [exercise.keyTerm] : [])]) {
      if (typeof entry?.term !== 'string' || typeof entry?.definition !== 'string') continue;
      const term = entry.term.trim();
      const definition = entry.definition.trim();
      if (term && definition && !terms.has(term.toLowerCase())) terms.set(term.toLowerCase(), { term, definition });
    }
    if (exercise.kind === 'multipleChoice' && typeof exercise.prompt === 'string' &&
      Array.isArray(exercise.options) && exercise.options.every((s: unknown) => typeof s === 'string') &&
      Number.isInteger(exercise.correctIndex) && exercise.correctIndex >= 0 && exercise.correctIndex < exercise.options.length) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'numberSense' && typeof exercise.prompt === 'string' &&
      [exercise.min, exercise.max, exercise.value].every(Number.isFinite) && exercise.min < exercise.max &&
      exercise.value >= exercise.min && exercise.value <= exercise.max) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'sortSignal' && typeof exercise.prompt === 'string' &&
      Array.isArray(exercise.buckets) && exercise.buckets.every((s: unknown) => typeof s === 'string') &&
      Array.isArray(exercise.items) && exercise.items.length && exercise.items.every((item: any) =>
        typeof item.text === 'string' && Number.isInteger(item.bucket) && item.bucket >= 0 && item.bucket < exercise.buckets.length)) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'buildChain' && typeof exercise.prompt === 'string' &&
      Array.isArray(exercise.steps) && exercise.steps.length >= 2 &&
      exercise.steps.every((s: unknown) => typeof s === 'string' && s.trim().length > 0)) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'theCall' && isText(exercise.situation) && isText(exercise.prompt) &&
      isTextList(exercise.options, 2) && Number.isInteger(exercise.correctIndex) &&
      exercise.correctIndex >= 0 && exercise.correctIndex < exercise.options.length) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'faceOff' && isText(exercise.prompt) && isText(exercise.left?.name) &&
      isText(exercise.right?.name) && (exercise.correctIndex === 0 || exercise.correctIndex === 1)) {
      questions.push(exercise as AuthoredQuestion);
    } else if (exercise.kind === 'spotFake' && isText(exercise.prompt) && isTextList(exercise.statements, 3) &&
      Number.isInteger(exercise.fakeIndex) && exercise.fakeIndex >= 0 && exercise.fakeIndex < exercise.statements.length) {
      questions.push(exercise as AuthoredQuestion);
    }
  }
  return { questions, keyTerms: [...terms.values()], ...(rule ? { rule } : {}), ...(takeaway ? { takeaway } : {}), ...(headline ? { headline } : {}) };
}

export function lessonSource(lesson: { stackId?: string; day?: number | null; title: string }) {
  return { type: 'lesson' as const, stackId: lesson.stackId, day: lesson.day, title: lesson.title };
}

export function practiceSourceLabel(exercise: Exercise): string {
  if (!exercise.source) return '';
  if (exercise.source.type === 'industry') return 'From the wider industry';
  return `From ${exercise.source.day ? `Day ${exercise.source.day} · ` : ''}${exercise.source.title}`;
}
/** Figures in a line, digits only: "$1.9 billion" gives 1.9. */
function figuresIn(text: string): number[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(n => Number(n.replace(/,/g, ''))).filter(Number.isFinite);
}

/** The right answer and the wrong ones, for the kinds whose answer can be a figure. */
function answerParts(exercise: Exercise): { right: string; wrong: string[] } | null {
  if (exercise.kind === 'numberSense') return { right: String(exercise.value), wrong: [] };
  if (exercise.kind === 'multipleChoice' || exercise.kind === 'theCall') {
    return { right: exercise.options[exercise.correctIndex] ?? '', wrong: exercise.options.filter((_, i) => i !== exercise.correctIndex) };
  }
  if (exercise.kind === 'faceOff') {
    const names = [exercise.left.name, exercise.right.name];
    return { right: names[exercise.correctIndex] ?? '', wrong: [names[1 - exercise.correctIndex] ?? ''] };
  }
  return null;
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9%$€ ]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Does this line hand over the answer? True when it states the right answer's
 * figure (and no wrong option shares it), or quotes the right option whole.
 */
export function revealsAnswer(text: string, exercise: Exercise): boolean {
  const parts = answerParts(exercise);
  if (!parts || !text) return false;
  const inText = new Set(figuresIn(text));
  const right = figuresIn(parts.right).filter(n => inText.has(n));
  if (right.length && !parts.wrong.some(option => figuresIn(option).some(n => right.includes(n)))) return true;
  if (exercise.kind === 'numberSense') return false;
  const line = ` ${plain(text)} `;
  const quoted = (option: string) => plain(option).length >= 6 && line.includes(` ${plain(option)} `);
  return quoted(parts.right) && !parts.wrong.some(quoted);
}

/**
 * The source line above a question that is not answered yet. A lesson title
 * that states the answer ("$15 billion from faster approvals" above "What
 * savings did CMS estimate?") gives it away, so the title stays out until the
 * question is answered; the day still shows.
 */
export function questionSourceLabel(exercise: Exercise): string {
  const full = practiceSourceLabel(exercise);
  const source = exercise.source;
  if (!source || source.type !== 'lesson' || !revealsAnswer(source.title || '', exercise)) return full;
  return source.day ? `From Day ${source.day}` : 'From your lessons';
}

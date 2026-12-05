/** Data model for a lesson and its exercises. */

export interface Source {
  label: string;
  url: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

/** Full-bleed opening beat: one arresting fact, one tap. */
export interface ColdOpenExercise {
  kind: 'coldOpen';
  id: string;
  eyebrow?: string;
  headline: string;
  kicker?: string;
  /** Complete authored context opened in the focused reading layer. */
  fullText?: string;
  detailTitle?: string;
  keyTerms?: KeyTerm[];
  sources?: Source[];
}

/** Max two lines of text, huge type, one idea. */
export interface MicroInsightExercise {
  kind: 'microInsight';
  id: string;
  eyebrow?: string;
  text: string;
  /** Visible secondary copy when adjacent thin reading cards are combined. */
  body?: string;
  /** Original reading cards retained until their combined native layout fits. */
  mergedCards?: MicroInsightExercise[];
  /** Source mapping remains stable when a combined card is split for layout. */
  sourceSlideNumber?: number;
  highlight?: string;
  keyTerm?: KeyTerm;
  keyTerms?: KeyTerm[];
  sources?: Source[];
  /** Complete source copy retained behind progressive disclosure. */
  fullText?: string;
  detailTitle?: string;
}

/** A teaching card — no answer required, just "Continue". */
export interface InfoExercise {
  kind: 'info';
  id: string;
  /** Small uppercase label above the title. */
  eyebrow?: string;
  title?: string;
  body: string;
  bullets?: string[];
  keyTerms?: KeyTerm[];
  sources?: Source[];
  /** Complete source copy retained behind progressive disclosure. */
  fullText?: string;
  detailTitle?: string;
}

/** Classic single-answer multiple choice. */
export interface MultipleChoiceExercise {
  kind: 'multipleChoice';
  id: string;
  prompt: string;
  /**
   * A line the question is about, shown in full under the prompt: a definition
   * to name, or a lesson sentence with a gap. Keeps the prompt itself short, so
   * the question is never cut off.
   */
  context?: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  /** Per option: what a learner who picked it got wrong (null for the right one). */
  whyWrong?: (string | null)[];
}

/** Assemble a sentence from shuffled word tiles. */
export interface WordBankExercise {
  kind: 'wordBank';
  id: string;
  prompt: string;
  /** The correct sentence, in order. */
  answer: string[];
  /** Extra decoy tiles mixed into the bank. */
  distractors?: string[];
  explanation?: string;
}

/** Drag each item into the bucket it belongs to. */
export interface SortSignalExercise {
  kind: 'sortSignal';
  id: string;
  prompt: string;
  buckets: string[];
  items: { text: string; bucket: number; why?: string }[];
  explanation?: string;
}

/** Tap the steps in the right order to build the chain. */
export interface BuildChainExercise {
  kind: 'buildChain';
  id: string;
  prompt: string;
  /** Steps in the correct order. */
  steps: string[];
  explanation?: string;
}

/** Two players, one question, swipe or tap to pick. */
export interface FaceOffExercise {
  kind: 'faceOff';
  id: string;
  prompt: string;
  left: { name: string; note?: string };
  right: { name: string; note?: string };
  /** 0 = left, 1 = right */
  correctIndex: number;
  explanation?: string;
  /** Per option: what a learner who picked it got wrong (null for the right one). */
  whyWrong?: (string | null)[];
}

/** Timed rapid-fire round of tiny questions. */
export interface SpeedRoundExercise {
  kind: 'speedRound';
  id: string;
  prompt: string;
  seconds?: number;
  rounds: { question: string; options: string[]; correctIndex: number }[];
}

/** Drag the slider to guess a magnitude. */
export interface NumberSenseExercise {
  kind: 'numberSense';
  id: string;
  prompt: string;
  min: number;
  max: number;
  value: number;
  unit?: string;
  /** How close counts as right, as a share of the range. Default 0.12 */
  tolerance?: number;
  explanation?: string;
}

/** Three statements, one is false. Tap the lie. */
export interface SpotFakeExercise {
  kind: 'spotFake';
  id: string;
  prompt: string;
  statements: string[];
  /** Index of the false statement. */
  fakeIndex: number;
  explanation?: string;
  /** Per option: what a learner who picked it got wrong (null for the right one). */
  whyWrong?: (string | null)[];
}

/** Tap the right node on a stylised market map. */
export interface MapMarketExercise {
  kind: 'mapMarket';
  id: string;
  prompt: string;
  nodes: { label: string; sub?: string }[];
  correctIndex: number;
  explanation?: string;
}

/** Pick which shape the line takes next. */
export interface ChartReadExercise {
  kind: 'chartRead';
  id: string;
  prompt: string;
  /** Values 0..1 for the shown history. */
  history: number[];
  /** Three candidate continuations, values 0..1. */
  options: number[][];
  correctIndex: number;
  explanation?: string;
}

/** Boss beat: make the call, set confidence, watch it play out. */
export interface TheCallExercise {
  kind: 'theCall';
  id: string;
  situation: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  /** Three short beats revealed one by one after the choice. */
  consequences?: string[];
  explanation?: string;
}

/**
 * Last beat: the learner writes one sentence into their dossier, then compares
 * it with the lesson's takeaway. Ungraded; skipping costs nothing.
 * Hand-written lessons may include `{ kind: 'sayIt' }`; the reader fills the rest.
 */
export interface SayItExercise {
  kind: 'sayIt';
  id: string;
  /** Shown under the learner's sentence as "Compare with the lesson". */
  takeaway?: string;
  /** Local lesson day stamped on the saved line. */
  dayNumber?: number;
  learningGoal?: string | null;
  /** Lesson-matched dossier section; the learner may change it. */
  sectionKey?: string;
  /** What today's lesson named (a company, a figure, the industry), for a concrete question. */
  context?: { company?: string; number?: string; industry?: string };
}

/** Tap a term, then the definition it belongs to, until every pair is matched. */
export interface MatchPairsExercise {
  kind: 'matchPairs';
  id: string;
  prompt: string;
  /** left = the term, right = its definition, as the lesson wrote them. */
  pairs: { left: string; right: string }[];
  explanation?: string;
}

/** Quick true-or-false cards; each card shows right or wrong the moment it is answered. */
export interface QuickFireExercise {
  kind: 'quickFire';
  id: string;
  prompt: string;
  cards: { text: string; isTrue: boolean; why?: string }[];
  /** Up to three of the lesson's key terms, shown on every card so a line read weeks later still has its subject. Names only, never an answer. */
  terms?: string[];
  explanation?: string;
}

/** A short in-character line from Leo, shown above the beat. */
export interface LeoBeat {
  /** What Leo says while the learner is working on this beat. */
  line?: string;
  /** Leo's mood for the coach strip. Defaults to 'idle'. */
  mood?: 'idle' | 'thinking' | 'celebrate';
}

type AnyExercise =
  | ColdOpenExercise
  | MicroInsightExercise
  | InfoExercise
  | MultipleChoiceExercise
  | WordBankExercise
  | SortSignalExercise
  | BuildChainExercise
  | FaceOffExercise
  | SpeedRoundExercise
  | NumberSenseExercise
  | SpotFakeExercise
  | MapMarketExercise
  | ChartReadExercise
  | TheCallExercise
  | MatchPairsExercise
  | QuickFireExercise
  | SayItExercise;

/** Every beat can carry a Leo line, whatever its kind. */
export type Exercise = AnyExercise & {
  leo?: LeoBeat;
  source?: { type: 'lesson'; stackId?: string; day?: number | null; title: string } | { type: 'industry' };
  /** The lesson card a learner can reopen after a wrong answer ("Review this in the lesson"). */
  review?: ReviewCard;
  /** The case a stage belongs to, shown above it when it comes back alone in a review round. */
  brief?: string;
};

export interface ReviewCard {
  title: string;
  body: string;
}

export interface Lesson {
  id: string;
  title: string;
  subtitle?: string;
  exercises: Exercise[];
  /** Leo's reaction lines for this market, used on feedback. */
  leoReactions?: { win: string[]; miss: string[] };
  /** Optional hearts/lives mode. Omit to hide lives entirely. */
  lives?: number;

}

/**
 * The first lesson in onboarding is the real Day 1 lesson of the industry the learner picked,
 * tailored to their goal, played before the account exists (lesson content is public). After
 * sign-up, Home credits it as today's lesson (once, same local day and industry), so the streak
 * the onboarding lights is real and Day 1 is not asked again.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { log } from './logger';
import { localDateString } from './dayMath';
import { goalContentTag } from './goals';
import { lessonPriority } from './handwritten';
import { realLessonTitle } from './lessonIdentity';
import { lessonForGoal } from '../lesson-kit/sequencer/buildBeats';
import { buildLesson } from '../components/slides/LessonKitReader';
import { getMarketName } from './markets';
import type { Lesson } from '../lesson-kit/types';

const PENDING_KEY = '@marketlingo/onboarding_lesson';

export interface FirstLesson {
  stackId: string;
  title: string;
  lesson: Lesson;
}

export interface PendingLessonCredit {
  stackId: string;
  marketId: string;
  xp: number;
  date: string; // local day the lesson was finished
}

function isAuthored(value: unknown): value is Lesson {
  const v = value as Lesson | null;
  return !!v && typeof v === 'object' && Array.isArray(v.exercises) && v.exercises.length > 0;
}

/**
 * Day 1 of `marketId` for this goal, hand-written first (same rule as Home). A written lesson is
 * played as written; a slides-only Day 1 is turned into beats the way Home does. "Say it" is left
 * out: it writes to the learner's Brief, which needs an account. Null when there is none or the
 * network is down; onboarding then plays the built-in demo lesson instead.
 */
export async function fetchFirstLesson(marketId: string, goal: string | null): Promise<FirstLesson | null> {
  try {
    const { data, error } = await supabase
      .from('stacks')
      .select('id, title, tags, authored_lesson, metadata, slides (id, slide_number, title, body, sources)')
      .eq('market_id', marketId)
      .contains('tags', ['day-1'])
      .not('published_at', 'is', null);
    if (error || !Array.isArray(data)) return null;
    const goalTag = goalContentTag(goal);
    const slidesOf = (row: any) => (Array.isArray(row.slides) ? row.slides : [])
      .sort((a: any, b: any) => a.slide_number - b.slide_number)
      .map((sl: any) => ({
        slideNumber: sl.slide_number,
        title: sl.title,
        body: sl.body,
        sources: Array.isArray(sl.sources)
          ? sl.sources.map((src: any) => (typeof src === 'string' ? { label: 'Source', url: src } : src)).filter(Boolean)
          : [],
      }));
    const best = data
      .filter((row: any) => isAuthored(row.authored_lesson) || slidesOf(row).length > 0)
      .sort((a: any, b: any) => lessonPriority(b.tags as string[], goalTag, 1) - lessonPriority(a.tags as string[], goalTag, 1))[0] as any;
    if (!best) return null;
    const title = realLessonTitle(best);
    const base: Lesson = isAuthored(best.authored_lesson)
      ? lessonForGoal(best.authored_lesson as Lesson, goal)
      : buildLesson(best.title || title, slidesOf(best), marketId, best.metadata ?? undefined,
        { marketId, marketName: getMarketName(marketId), learningGoal: goal }, true).lesson;
    const exercises = base.exercises.filter(ex => ex.kind !== 'sayIt');
    if (exercises.length === 0) return null;
    return { stackId: best.id, title, lesson: { ...base, id: best.id, title: base.title || title, exercises } };
  } catch (error) {
    log.warn('[OnboardingLesson] Could not load Day 1:', error);
    return null;
  }
}

export async function savePendingLessonCredit(credit: Omit<PendingLessonCredit, 'date'>): Promise<void> {
  try {
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify({ ...credit, date: localDateString() }));
  } catch (error) {
    log.warn('[OnboardingLesson] Could not keep the lesson for crediting:', error);
  }
}

export async function takePendingLessonCredit(marketId: string): Promise<PendingLessonCredit | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const credit = JSON.parse(raw) as PendingLessonCredit;
    // Only the same industry, and only on the day it was played: a later day starts fresh.
    if (credit.marketId !== marketId) return null;
    await AsyncStorage.removeItem(PENDING_KEY);
    return credit.date === localDateString() ? credit : null;
  } catch {
    return null;
  }
}

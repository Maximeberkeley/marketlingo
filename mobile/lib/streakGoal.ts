/**
 * The learner's streak goal (7, 14, 30... days), chosen at the end of onboarding and
 * changeable from the streak badge on Home. It lives on this device, like the other
 * choices made before sign-up: a goal set as a guest is adopted by the first learner who
 * signs in here, and a goal saved for one learner is never shown to another.
 *
 * Home shows it on the streak badge (3/14) and in the goal sheet; the evening reminders
 * mention it (see leoNudges). When the streak reaches the goal, Home opens the sheet once
 * to celebrate and offer the next goal.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { log } from './logger';

const KEY = '@marketlingo/streak_goal';
const STREAK_KEY = '@marketlingo/last_known_streak';

export const STREAK_GOAL_OPTIONS = [7, 14, 30, 60, 100, 365] as const;

export interface StreakGoal {
  days: number;
  setAt: string;          // ISO time
  userId: string | null;  // null while the learner is still a guest
  celebratedAt?: string;  // set once the reached-goal celebration has been shown
}

type Listener = (goal: StreakGoal | null) => void;
const listeners = new Set<Listener>();
const emit = (goal: StreakGoal | null) => listeners.forEach(fn => fn(goal));

async function readRaw(): Promise<StreakGoal | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StreakGoal;
    return typeof parsed?.days === 'number' && parsed.days > 0 ? parsed : null;
  } catch (error) {
    log.warn('[StreakGoal] Could not read goal:', error);
    return null;
  }
}

async function write(goal: StreakGoal | null): Promise<void> {
  try {
    if (goal) await AsyncStorage.setItem(KEY, JSON.stringify(goal));
    else await AsyncStorage.removeItem(KEY);
  } catch (error) {
    log.warn('[StreakGoal] Could not save goal:', error);
  }
  emit(goal);
}

/** The goal for this learner (or the guest goal, which this learner then adopts). */
export async function getStreakGoal(userId?: string | null): Promise<StreakGoal | null> {
  const goal = await readRaw();
  if (!goal) return null;
  if (!userId) return goal;
  if (goal.userId === userId) return goal;
  if (goal.userId === null) {
    const adopted = { ...goal, userId };
    await write(adopted);
    return adopted;
  }
  return null; // someone else's goal on a shared device
}

export async function setStreakGoal(days: number, userId?: string | null): Promise<StreakGoal> {
  const goal: StreakGoal = { days, setAt: new Date().toISOString(), userId: userId ?? null };
  await write(goal);
  return goal;
}

export async function markStreakGoalCelebrated(userId?: string | null): Promise<void> {
  const goal = await getStreakGoal(userId);
  if (goal && !goal.celebratedAt) await write({ ...goal, celebratedAt: new Date().toISOString() });
}

/** The next goal above `days`, for the "goal reached" offer. */
export function nextStreakGoal(days: number): number {
  return STREAK_GOAL_OPTIONS.find(d => d > days) ?? days * 2;
}

export function streakGoalProgress(streak: number, goal: StreakGoal | null) {
  if (!goal) return null;
  const done = Math.max(0, Math.min(streak, goal.days));
  return { done, left: Math.max(0, goal.days - streak), pct: done / goal.days, reached: streak >= goal.days };
}

/** Reminders are scheduled away from Home, so Home leaves the latest streak here for them. */
export async function rememberStreak(streak: number): Promise<void> {
  try { await AsyncStorage.setItem(STREAK_KEY, String(Math.max(0, Math.floor(streak)))); } catch { /* best effort */ }
}

export async function lastKnownStreak(): Promise<number> {
  try { return Number(await AsyncStorage.getItem(STREAK_KEY)) || 0; } catch { return 0; }
}

/** The current learner's goal, kept in step with changes made anywhere in the app. */
export function useStreakGoal(userId?: string | null) {
  const [goal, setGoal] = useState<StreakGoal | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    void getStreakGoal(userId).then(g => { if (alive) { setGoal(g); setLoaded(true); } });
    const fn: Listener = g => {
      if (!g || !userId || g.userId === userId || g.userId === null) setGoal(g);
    };
    listeners.add(fn);
    return () => { alive = false; listeners.delete(fn); };
  }, [userId]);
  const save = useCallback((days: number) => setStreakGoal(days, userId), [userId]);
  const celebrate = useCallback(() => markStreakGoalCelebrated(userId), [userId]);
  return { goal, loaded, save, celebrate };
}

/**
 * The goal line for an evening or last-call reminder, or null when there is no goal to
 * mention (none set, or already reached). `streak` is the streak before today's lesson.
 */
export function streakGoalReminder(window: 'evening' | 'urgent', streak: number, goal: StreakGoal | null): { title: string; body: string } | null {
  if (!goal || streak >= goal.days) return null;
  const left = goal.days - streak;
  if (left <= 1) {
    return window === 'urgent'
      ? { title: `Your ${goal.days}-day goal ends tonight`, body: '{name}, finish today’s lesson before midnight and it’s yours.' }
      : { title: 'One lesson from your goal', body: `{name}, today’s lesson completes your ${goal.days}-day streak goal.` };
  }
  if (streak <= 0 && window === 'evening') {
    return { title: `Day 1 of your ${goal.days}-day goal`, body: '{name}, one lesson tonight lights Leo’s fire. The streak starts here.' };
  }
  return window === 'urgent'
    ? { title: `Your ${goal.days}-day goal is on the line`, body: `{name}, ${left} days to go. Finish today’s lesson before midnight.` }
    : { title: `${streak} of ${goal.days} days`, body: `{name}, one lesson tonight keeps Leo’s fire going toward your ${goal.days}-day goal.` };
}

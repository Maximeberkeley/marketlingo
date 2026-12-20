import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { log } from "./logger";
const KEY = "@marketlingo/streak_goal";
const STREAK_KEY = "@marketlingo/last_known_streak";
const STREAK_GOAL_OPTIONS = [7, 14, 30, 60, 100, 365];
const listeners = /* @__PURE__ */ new Set();
const emit = (goal) => listeners.forEach((fn) => fn(goal));
async function readRaw() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.days === "number" && parsed.days > 0 ? parsed : null;
  } catch (error) {
    log.warn("[StreakGoal] Could not read goal:", error);
    return null;
  }
}
async function write(goal) {
  try {
    if (goal) await AsyncStorage.setItem(KEY, JSON.stringify(goal));
    else await AsyncStorage.removeItem(KEY);
  } catch (error) {
    log.warn("[StreakGoal] Could not save goal:", error);
  }
  emit(goal);
}
async function getStreakGoal(userId) {
  const goal = await readRaw();
  if (!goal) return null;
  if (!userId) return goal;
  if (goal.userId === userId) return goal;
  if (goal.userId === null) {
    const adopted = { ...goal, userId };
    await write(adopted);
    return adopted;
  }
  return null;
}
async function setStreakGoal(days, userId) {
  const goal = { days, setAt: (/* @__PURE__ */ new Date()).toISOString(), userId: userId ?? null };
  await write(goal);
  return goal;
}
async function markStreakGoalCelebrated(userId) {
  const goal = await getStreakGoal(userId);
  if (goal && !goal.celebratedAt) await write({ ...goal, celebratedAt: (/* @__PURE__ */ new Date()).toISOString() });
}
function nextStreakGoal(days) {
  return STREAK_GOAL_OPTIONS.find((d) => d > days) ?? days * 2;
}
function streakGoalProgress(streak, goal) {
  if (!goal) return null;
  const done = Math.max(0, Math.min(streak, goal.days));
  return { done, left: Math.max(0, goal.days - streak), pct: done / goal.days, reached: streak >= goal.days };
}
async function rememberStreak(streak) {
  try {
    await AsyncStorage.setItem(STREAK_KEY, String(Math.max(0, Math.floor(streak))));
  } catch {
  }
}
async function lastKnownStreak() {
  try {
    return Number(await AsyncStorage.getItem(STREAK_KEY)) || 0;
  } catch {
    return 0;
  }
}
function useStreakGoal(userId) {
  const [goal, setGoal] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    void getStreakGoal(userId).then((g) => {
      if (alive) {
        setGoal(g);
        setLoaded(true);
      }
    });
    const fn = (g) => {
      if (!g || !userId || g.userId === userId || g.userId === null) setGoal(g);
    };
    listeners.add(fn);
    return () => {
      alive = false;
      listeners.delete(fn);
    };
  }, [userId]);
  const save = useCallback((days) => setStreakGoal(days, userId), [userId]);
  const celebrate = useCallback(() => markStreakGoalCelebrated(userId), [userId]);
  return { goal, loaded, save, celebrate };
}
function streakGoalReminder(window, streak, goal) {
  if (!goal || streak >= goal.days) return null;
  const left = goal.days - streak;
  if (left <= 1) {
    return window === "urgent" ? { title: `Your ${goal.days}-day goal ends tonight`, body: "{name}, finish today\u2019s lesson before midnight and it\u2019s yours." } : { title: "One lesson from your goal", body: `{name}, today\u2019s lesson completes your ${goal.days}-day streak goal.` };
  }
  if (streak <= 0 && window === "evening") {
    return { title: `Day 1 of your ${goal.days}-day goal`, body: "{name}, one lesson tonight lights Leo\u2019s fire. The streak starts here." };
  }
  return window === "urgent" ? { title: `Your ${goal.days}-day goal is on the line`, body: `{name}, ${left} days to go. Finish today\u2019s lesson before midnight.` } : { title: `${streak} of ${goal.days} days`, body: `{name}, one lesson tonight keeps Leo\u2019s fire going toward your ${goal.days}-day goal.` };
}
export {
  STREAK_GOAL_OPTIONS,
  getStreakGoal,
  lastKnownStreak,
  markStreakGoalCelebrated,
  nextStreakGoal,
  rememberStreak,
  setStreakGoal,
  streakGoalProgress,
  streakGoalReminder,
  useStreakGoal
};

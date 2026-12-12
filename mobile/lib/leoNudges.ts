import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDateString } from './dayMath';
import { normalizeDisplayName } from './displayName';
import { log } from './logger';
import { storage } from './storage';
import type { DateTriggerInput, SchedulableTriggerInputTypes } from 'expo-notifications';

// The native notifications bridge is loaded lazily: this module is imported
// eagerly by launch-path code (useUserXP → Home), so a top-level native import
// can crash the app before the first screen mounts on a stale archive.
type NotificationsModule = typeof import('expo-notifications');
// expo-notifications' documented date-trigger form. The literal 'date' is the
// value of SchedulableTriggerInputTypes.DATE; reading the enum off the lazily
// loaded module would need the native bridge before scheduling and, if absent,
// would silently turn the trigger into an immediate notification.
const dateTrigger = (date: Date): DateTriggerInput => ({ type: 'date' as SchedulableTriggerInputTypes.DATE, date });
let notificationsCache: NotificationsModule | null = null;
async function loadNotifications(): Promise<NotificationsModule | null> {
  if (notificationsCache) return notificationsCache;
  try {
    notificationsCache = await import('expo-notifications');
    return notificationsCache;
  } catch (error) {
    log.warn('[LeoNudges] Notifications bridge unavailable:', error);
    return null;
  }
}

const NUDGE_STATE_KEY = 'ml_leo_nudge_state';
const LEGACY_STREAK_KEY = 'ml_streak_notif_ids';
// Serialize native scheduling so an app-open task cannot recreate an alert
// after lesson completion has cancelled it.
let reminderWork: Promise<void> = Promise.resolve();
function serializeReminders(task: () => Promise<void>): Promise<void> {
  const next = reminderWork.then(task, task);
  reminderWork = next.catch(() => {});
  return next;
}

export type LeoNudgeWindow = 'midday' | 'afternoon' | 'evening' | 'urgent' | 'idle';

const SCRIPTS: Record<LeoNudgeWindow, Array<{ title: string; body: string }>> = {
  midday: [
    { title: 'Your briefing is ready', body: '{name}, take one focused lesson now and keep today’s idea in motion.' },
    { title: 'Build today’s fluency', body: 'A short lesson now gives you one more industry mechanism you can explain.' },
  ],
  afternoon: [
    { title: 'One useful idea today', body: '{name}, your next course lesson is ready when you have a few focused minutes.' },
    { title: 'Continue the thread', body: 'Pick up where you left off and turn today’s concept into something you can use.' },
  ],
  evening: [
    { title: 'Protect your learning streak', body: '{name}, complete today’s lesson before your local day ends.' },
    { title: 'Close the loop', body: 'Finish today’s briefing and keep your insider streak intact.' },
  ],
  urgent: [
    { title: 'Your local day ends soon', body: '{name}, one completed lesson will protect your streak before midnight.' },
    { title: 'Last briefing window', body: 'Complete today’s lesson now to carry your progress into tomorrow.' },
  ],
  idle: [
    { title: 'Ready when you are', body: '{name}, today’s lesson is the clearest next step on your course map.' },
  ],
};

/**
 * The learner's streak goal and latest streak, for the goal lines in the evening reminders.
 * Loaded lazily and never allowed to fail: without it the usual reminders go out unchanged.
 */
async function goalContext(): Promise<{ goal: import('./streakGoal').StreakGoal | null; streak: number; line: typeof import('./streakGoal').streakGoalReminder } | null> {
  try {
    const mod = await import('./streakGoal');
    if (!mod?.getStreakGoal) return null;
    const userId = typeof storage.getUserId === 'function' ? await storage.getUserId() : null;
    const [goal, streak] = await Promise.all([mod.getStreakGoal(userId), mod.lastKnownStreak()]);
    return { goal, streak, line: mod.streakGoalReminder };
  } catch {
    return null;
  }
}

interface NudgeState {
  date: string;
  scheduledIds: string[];
  shown: string[];
}

function personalized(text: string, displayName: string): string {
  return text.replace(/\{name\}/g, normalizeDisplayName(displayName));
}

function pick(window: LeoNudgeWindow, date = new Date()): { title: string; body: string } {
  const choices = SCRIPTS[window];
  const index = (date.getDate() + date.getHours()) % choices.length;
  return choices[index];
}

export function getLeoNudge(window: LeoNudgeWindow, displayName: string): { title: string; body: string } {
  const script = pick(window);
  return {
    title: script.title,
    body: personalized(script.body, displayName),
  };
}

export function currentLeoNudgeWindow(date = new Date()): Exclude<LeoNudgeWindow, 'idle'> | null {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 12 * 60 && minutes <= 14 * 60) return 'midday';
  if (minutes >= 17 * 60 && minutes <= 18 * 60 + 30) return 'afternoon';
  if (minutes >= 20 * 60 && minutes < 22 * 60) return 'evening';
  if (minutes >= 22 * 60 && minutes <= 22 * 60 + 30) return 'urgent';
  return null;
}

async function readState(): Promise<NudgeState> {
  const today = localDateString();
  try {
    const parsed = JSON.parse((await AsyncStorage.getItem(NUDGE_STATE_KEY)) || '{}') as Partial<NudgeState>;
    if (parsed.date === today) {
      return { date: today, scheduledIds: parsed.scheduledIds || [], shown: parsed.shown || [] };
    }
  } catch (error) {
    log.warn('[LeoNudges] Could not read state:', error);
  }
  return { date: today, scheduledIds: [], shown: [] };
}

async function writeState(state: NudgeState): Promise<void> {
  await AsyncStorage.setItem(NUDGE_STATE_KEY, JSON.stringify(state));
}

export async function claimLeoNudge(key: string): Promise<boolean> {
  const state = await readState();
  if (state.shown.includes(key)) return false;
  state.shown.push(key);
  await writeState(state);
  return true;
}

export async function cancelRollingLeoNudges(): Promise<void> {
  return serializeReminders(cancelPendingToday);
}

async function cancelPendingToday(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const state = await readState();
    await Promise.all(state.scheduledIds.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled
      .filter(item => item.content.data?.type === 'leo_rolling_nudge' || item.content.data?.type === 'streak_warning'
        || (item.content.data?.type === 'daily_fallback'
          && (!item.content.data?.localDate || item.content.data.localDate === localDateString())))
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {})));
    await AsyncStorage.removeItem(LEGACY_STREAK_KEY);
    await writeState({ ...state, scheduledIds: [] });
  } catch (error) {
    log.warn('[LeoNudges] Could not cancel reminders:', error);
  }
}

export async function scheduleRollingLeoNudges(lessonCompletedToday: boolean): Promise<void> {
  return serializeReminders(() => scheduleRolling(lessonCompletedToday));
}

async function scheduleRolling(lessonCompletedToday: boolean): Promise<void> {
  await cancelPendingToday();
  if (lessonCompletedToday) return;

  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') return;

    const displayName = normalizeDisplayName(await storage.getDisplayName());
    const now = new Date();
    const windows: Array<{ key: Exclude<LeoNudgeWindow, 'idle'>; hour: number; minute: number }> = [
      { key: 'midday', hour: 12, minute: 35 },
      { key: 'afternoon', hour: 17, minute: 25 },
      { key: 'evening', hour: 20, minute: 20 },
      { key: 'urgent', hour: 22, minute: 10 },
    ];
    const ids: string[] = [];
    // The evening and last-call reminders speak to the learner's streak goal when there is one.
    const goalCtx = await goalContext();

    for (const window of windows) {
      const fireAt = new Date(now);
      fireAt.setHours(window.hour, window.minute, 0, 0);
      if (fireAt <= now) continue;
      const goalLine = goalCtx && (window.key === 'evening' || window.key === 'urgent') ? goalCtx.line(window.key, goalCtx.streak, goalCtx.goal) : null;
      const script = goalLine ? { title: goalLine.title, body: personalized(goalLine.body, displayName) } : getLeoNudge(window.key, displayName);
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: script.title,
          body: script.body,
          sound: true,
          data: { type: 'leo_rolling_nudge', route: '/(tabs)/home', localDate: localDateString(now) },
        },
        trigger: dateTrigger(fireAt),
      });
      ids.push(id);
    }

    const state = await readState();
    await writeState({ ...state, scheduledIds: ids });
  } catch (error) {
    log.warn('[LeoNudges] Could not schedule reminders:', error);
  }
}

/**
 * Dated daily reminders survive days without opening the app, but today's
 * can be cancelled independently without disabling tomorrow's reminder.
 */
const DAILY_FALLBACKS: Array<{ key: string; hour: number; minute: number; title: string; body: string }> = [
  {
    key: 'morning',
    hour: 9,
    minute: 0,
    title: 'Your daily briefing is ready',
    body: '{name}, one focused lesson and today\u2019s market idea is yours.',
  },
  {
    key: 'evening',
    hour: 20,
    minute: 30,
    title: 'Keep your streak alive',
    body: '{name}, today\u2019s lesson takes about five minutes. Then the day is closed.',
  },
];

export async function scheduleDailyFallbackReminders(): Promise<void> {
  return serializeReminders(scheduleDailyFallbacks);
}

async function scheduleDailyFallbacks(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') return;

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled
      .filter(item => item.content.data?.type === 'daily_fallback')
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {})));

    const displayName = normalizeDisplayName(await storage.getDisplayName());
    const now = new Date();
    // Only a successful read proving an unfinished day may arm today's alerts.
    // A failed/offline read must not contradict a previously credited lesson.
    let todayUnfinished = false;
    try {
      const { supabase } = await import('./supabase');
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (auth.user && !authError) {
        const { data, error } = await supabase.from('daily_completions')
          .select('id').eq('user_id', auth.user.id)
          .eq('completion_date', localDateString(now)).eq('lesson_completed', true).limit(1);
        todayUnfinished = !error && Array.isArray(data) && data.length === 0;
      }
    } catch (error) {
      log.warn('[LeoNudges] Could not verify today’s lesson:', error);
    }

    const goalCtx = await goalContext();
    const goal = goalCtx?.goal ?? null;
    const goalOpen = !!goal && (goalCtx?.streak ?? 0) < goal.days;

    for (let day = 0; day < 7; day += 1) {
      if (day === 0 && !todayUnfinished) continue;
      for (const slot of DAILY_FALLBACKS) {
      const fireAt = new Date(now);
      fireAt.setDate(fireAt.getDate() + day);
      fireAt.setHours(slot.hour, slot.minute, 0, 0);
      if (fireAt <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: slot.title,
          body: personalized(slot.key === 'evening' && goalOpen && goal
            ? `{name}, one lesson keeps your ${goal.days}-day streak goal on track.`
            : slot.body, displayName),
          sound: true,
          data: { type: 'daily_fallback', route: '/(tabs)/home', slot: slot.key, localDate: localDateString(fireAt) },
        },
        trigger: dateTrigger(fireAt),
      });
      }
    }
  } catch (error) {
    log.warn('[LeoNudges] Could not schedule daily fallbacks:', error);
  }
  await scheduleLapseNudges();
  await scheduleAdventReminders();
}

/**
 * The Advent calendar's two mornings: the first door (Dec 12) and the big one (Dec 24), at 9:00 local time.
 * Re-armed with the daily reminders, so each fires once and never after its day.
 */
export const ADVENT_REMINDERS = [
  { day: '2026-12-12', title: 'Door 12 is open', body: '{name}, the Advent calendar starts today. Do your lesson and unwrap your first gift.' },
  { day: '2026-12-24', title: 'The big door is open', body: '{name}, door 24 holds the Angel wings and the Sun diamond necklace. One lesson to unwrap them.' },
] as const;

async function scheduleAdventReminders(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    if ((await Notifications.getPermissionsAsync()).status !== 'granted') return;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled
      .filter(item => item.content.data?.type === 'advent')
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {})));
    const displayName = normalizeDisplayName(await storage.getDisplayName());
    const now = new Date();
    for (const r of ADVENT_REMINDERS) {
      const [y, m, d] = r.day.split('-').map(Number);
      const fireAt = new Date(y, m - 1, d, 9, 0, 0, 0);
      if (fireAt <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: personalized(r.body, displayName), sound: true, data: { type: 'advent', route: '/advent', localDate: r.day } },
        trigger: dateTrigger(fireAt),
      });
    }
  } catch (error) {
    log.warn('[LeoNudges] Could not schedule Advent reminders:', error);
  }
}

/**
 * Sassy "days of NOT learning" messages. Re-armed on every app open, so they
 * only ever fire for learners who actually stayed away that long.
 */
export const LAPSE_DAYS = [2, 3, 5, 7, 14, 30] as const;

export function lapseNudge(days: number, industry: string, displayName: string): { title: string; body: string } {
  const lines: Record<number, { title: string; body: string }> = {
    2: { title: `2 days of NOT learning ${industry}`, body: 'Bold strategy. Leo is taking notes.' },
    3: { title: `3 days of NOT learning ${industry}`, body: 'Your streak called. It wants to talk.' },
    5: { title: `5 days of NOT learning ${industry}`, body: `{name}, Leo is pretending he isn't hurt.` },
    7: { title: `A whole week of NOT learning ${industry}`, body: 'Impressive. Not in a good way.' },
    14: { title: `14 days of NOT learning ${industry}`, body: 'Leo has started talking to your empty seat.' },
    30: { title: `30 days of NOT learning ${industry}`, body: 'Congrats!' },
  };
  const line = lines[days] ?? { title: `${days} days of NOT learning ${industry}`, body: 'Leo is still waiting.' };
  return { title: line.title, body: personalized(line.body, displayName) };
}

async function scheduleLapseNudges(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled
      .filter(item => item.content.data?.type === 'lapse_nudge')
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {})));
    const permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') return;

    const { markets } = await import('./markets');
    const industryId = await storage.getIndustry();
    const industry = markets.find(m => m.id === industryId)?.name ?? 'your industry';
    const displayName = normalizeDisplayName(await storage.getDisplayName());

    for (const days of LAPSE_DAYS) {
      const fireAt = new Date();
      fireAt.setDate(fireAt.getDate() + days);
      fireAt.setHours(18, 45, 0, 0);
      const script = lapseNudge(days, industry, displayName);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: script.title,
          body: script.body,
          sound: true,
          data: { type: 'lapse_nudge', route: '/(tabs)/home', days },
        },
        trigger: dateTrigger(fireAt),
      });
    }
  } catch (error) {
    log.warn('[LeoNudges] Could not schedule lapse nudges:', error);
  }
}

export async function cancelDailyFallbackReminders(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled
      .filter(item => (item.content.data?.type === 'daily_fallback' || item.content.data?.type === 'advent'))
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {})));
  } catch (error) {
    log.warn('[LeoNudges] Could not cancel daily fallbacks:', error);
  }
}
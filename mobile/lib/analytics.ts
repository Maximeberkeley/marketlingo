/**
 * Lightweight analytics event tracker.
 * Logs events to the `analytics_events` table (or console in dev).
 * Drop-in replacement when Mixpanel/Amplitude is added later.
 */
import { supabase } from './supabase';
import { log } from './logger';

export type AnalyticsEvent =
  | 'social_nudge_shown'
  | 'streak_repair_offered'
  | 'streak_repaired'
  | 'double_xp_started'
  | 'social_nudge_opened'
  | 'lesson_complete'
  | 'lesson_start'
  | 'streak_milestone'
  | 'level_up'
  | 'achievement_unlocked'
  | 'friend_request_sent'
  | 'friend_request_accepted'
  | 'nudge_sent'
  | 'trainer_complete'
  | 'game_complete'
  | 'drill_complete'
  | 'weekly_case_submitted'
  | 'subscription_view'
  | 'app_open'
  | 'onboarding_complete'
  | 'share_milestone'
  | 'review_session'
  // Decision Engine + AI funnel
  | 'onboarding_started'
  | 'first_lesson_started'
  | 'first_lesson_completed'
  | 'lesson_abandoned'
  | 'decision_submitted'
  | 'consequence_viewed'
  | 'explanation_requested'
  | 'ai_consent_prompted'
  | 'ai_consent_accepted'
  | 'ai_consent_declined'
  | 'ai_failure'
  | 'ai_latency'
  | 'ai_cancelled'
  | 'notification_permission_requested'
  | 'notification_permission_accepted'
  | 'session_return'
  | 'say_it_shown'
  | 'say_it_saved'
  | 'say_it_skipped'
  | 'say_it_starter_used'
  | 'leo_clip_failed'
  | 'friend_streak_invited'
  | 'friend_streak_accepted'
  | 'friend_race_challenged'
  | 'friend_race_accepted'
  | 'friend_reward_claimed'
  | 'dossier_opened'
  | 'dossier_line_saved'
  | 'dossier_exported'
  | 'leo_call_started'
  | 'leo_call_ended'
  | 'leo_call_brief_line_saved'
  | 'interview_practice_started'
  | 'interview_feedback_received'
  | 'interview_target_saved'
  | 'quiz_started'
  | 'quiz_finished'
  | 'case_started'
  | 'case_finished'
  | 'lesson_exit'
  // Shop (launch Dec 7)
  | 'shop_view'
  | 'shop_item_view'
  | 'shop_purchase'
  | 'shop_not_enough'
  | 'shop_goal_set'
  | 'shop_gift_claimed'
  | 'advent_door_opened'
  | 'advent_opened_from_shop'
  | 'advent_lesson_cta'
  | 'shop_waitlist_join';


interface EventProperties {
  [key: string]: string | number | boolean | null | undefined;
}

// In-memory queue to batch events
const queue: { event: AnalyticsEvent; properties: EventProperties; timestamp: string }[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Track an analytics event. Fires immediately in dev, batches in prod.
 */
export function trackEvent(event: AnalyticsEvent, properties: EventProperties = {}) {
  const entry = {
    event,
    properties,
    timestamp: new Date().toISOString(),
  };

  if (__DEV__) {
    log.debug(`[Analytics] ${event}`, properties);
  }

  queue.push(entry);

  // Flush after 5 seconds or 10 events
  if (queue.length >= 10) {
    flushEvents();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushEvents, 5000);
  }
}

async function flushEvents() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  if (queue.length === 0) return;

  const batch = queue.splice(0, queue.length);

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const rows = batch.map((entry) => ({
      user_id: user.id,
      event: entry.event,
      properties: entry.properties as Record<string, unknown>,
      occurred_at: entry.timestamp,
    }));

    const { error } = await supabase.from('analytics_events').insert(rows);
    if (error && __DEV__) log.warn('[Analytics] Insert failed:', error.message);

    if (__DEV__) {
      log.debug(`[Analytics] Flushed ${batch.length} events`);
    }

  } catch (e) {
    // Non-critical — don't crash the app
    if (__DEV__) log.warn('[Analytics] Flush failed:', e);
  }
}

/**
 * Identify user for analytics (call on login).
 */
export function identifyUser(userId: string, traits: EventProperties = {}) {
  if (__DEV__) {
    log.debug(`[Analytics] Identify: ${userId}`, traits);
  }
}

/**
 * Reset analytics (call on logout).
 */
export function resetAnalytics() {
  queue.length = 0;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}

import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { localDateString } from '../lib/dayMath';
import { getMarketName } from '../lib/markets';
import { COLORS, SHADOWS } from '../lib/constants';
import { LeoAnim } from '../components/mascot/LeoCharacter';
import { LeoAnimated } from '../components/mascot/LeoAnimated';
import type { LeoClip } from '../components/mascot/leoClips';
import { SpeechBubble } from '../components/ui/SpeechBubble';
import { triggerHaptic } from '../lib/haptics';
import { log } from '../lib/logger';
import { streakGoalProgress, useStreakGoal } from '../lib/streakGoal';

type Reminder = { market: string; streak: number; expiresAt: string | null };

const STARTUP_TIMEOUT_MS = 6000;

function withStartupTimeout<T>(request: PromiseLike<T>): Promise<T> {
  return Promise.race([
    Promise.resolve(request),
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Daily check-in timed out')), STARTUP_TIMEOUT_MS);
    }),
  ]);
}

/**
 * A warm welcome, never a countdown. Leo greets the learner by time of day and
 * points at what is waiting, without deadlines or guilt.
 */
function presentation(data: Reminder) {
  const hour = new Date().getHours();
  const market = getMarketName(data.market);

  if (hour >= 21) {
    return {
      mood: 'reading' as LeoAnim,
      eyebrow: 'GOOD EVENING',
      line: `Today's ${market} idea is ready.`,
    };
  }
  if (hour >= 18) {
    return {
      mood: 'thinking' as LeoAnim,
      eyebrow: 'GOOD EVENING',
      line: `Today's ${market} idea is ready.`,
    };
  }
  if (hour >= 12) {
    return {
      mood: 'sassy' as LeoAnim,
      eyebrow: 'GOOD AFTERNOON',
      line: `Today's ${market} idea is ready.`,
    };
  }
  return {
    mood: 'reading' as LeoAnim,
    eyebrow: 'GOOD MORNING',
    line: `Today's ${market} idea is ready.`,
  };
}


/**
 * Leo waves hello, then idles; after 9 pm he is reading instead.
 * This screen is replaced when the learner continues, so it needs no focus handling.
 */
function WelcomeBackLeo() {
  const [greeted, setGreeted] = useState(false);
  const night = new Date().getHours() >= 21;
  const clip: LeoClip = night ? 'leo-reading-loop' : greeted ? 'leo-idle-loop' : 'leo-greet';
  return <LeoAnimated size={200} clip={clip} fallback={night ? 'reading' : 'idle'} onEnd={() => setGreeted(true)} />;
}

export default function DailyLeoScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [data, setData] = useState<Reminder | null>(null);
  const [loading, setLoading] = useState(true);
  const { goal } = useStreakGoal(user?.id);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user) {
        router.replace('/auth');
        return;
      }
      try {
        const { data: profile, error: profileError } = await withStartupTimeout(
          supabase.from('profiles').select('selected_market').eq('id', user.id).maybeSingle()
        );
        if (profileError) throw profileError;
        const market = profile?.selected_market;
        if (!market) {
          router.replace('/(tabs)/home');
          return;
        }
        const [{ data: daily, error: dailyError }, { data: progress, error: progressError }] = await withStartupTimeout(Promise.all([
          supabase.from('daily_completions').select('lesson_completed').eq('user_id', user.id).eq('market_id', market).eq('completion_date', localDateString()).maybeSingle(),
          supabase.from('user_progress').select('current_streak, streak_expires_at').eq('user_id', user.id).eq('market_id', market).maybeSingle(),
        ]));
        if (dailyError) throw dailyError;
        if (progressError) throw progressError;
        if (!active) return;
        if (daily?.lesson_completed) {
          router.replace('/(tabs)/home');
          return;
        }
        setData({ market, streak: progress?.current_streak ?? 0, expiresAt: progress?.streak_expires_at ?? null });
      } catch (error) {
        log.warn('[DailyLeo] Could not load daily check-in:', error);
        router.replace('/(tabs)/home');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user]);

  const content = useMemo(() => data ? presentation(data) : null, [data]);

  if (loading || !data || !content) {
    return <View style={styles.loading}><ActivityIndicator color={COLORS.accent} /></View>;
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 22 }]}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>{content.eyebrow}</Text>
        <Text style={styles.title}>
          {data.streak > 0
            ? `Welcome back — ${data.streak} ${data.streak === 1 ? 'day' : 'days'} in a row`
            : `Welcome back to ${getMarketName(data.market)}`}
        </Text>
        {(() => {
          // The streak goal picked in onboarding, so every day starts with it in view.
          const progress = streakGoalProgress(data.streak, goal);
          if (!goal || !progress || progress.reached) return null;
          return (
            <View style={styles.goal} accessibilityLabel={`${progress.done} of ${goal.days} days toward your streak goal`}>
              <View style={styles.goalHead}>
                <MaterialCommunityIcons name="fire" size={18} color={COLORS.streak} />
                <Text style={styles.goalTitle}>
                  {data.streak > 0 ? `${progress.done} of ${goal.days} days` : `Day 1 of your ${goal.days}-day goal`}
                </Text>
                {data.streak > 0 && <Text style={styles.goalLeft}>{progress.left === 1 ? 'Today completes it' : `${progress.left} to go`}</Text>}
              </View>
              <View style={styles.goalTrack}><View style={[styles.goalFill, { width: `${progress.pct * 100}%` }]} /></View>
            </View>
          );
        })()}
      </View>

      <View style={styles.scene}>
        <SpeechBubble text={content.line} tail="bottom-center" showLabel style={styles.bubble} />
        <View style={styles.leoWrap}><WelcomeBackLeo /></View>
      </View>


      <View style={styles.footer}>
        <Text style={styles.caption}>One lesson. About five minutes.</Text>
        <TouchableOpacity
          style={styles.continueButton}
          activeOpacity={0.88}
          onPress={() => { triggerHaptic('medium'); router.replace('/(tabs)/home'); }}
        >
          <Text style={styles.continueText}>Continue</Text>
          <Feather name="arrow-right" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 22, justifyContent: 'space-between' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg0 },
  heading: { paddingTop: 20 },
  eyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.accent, letterSpacing: 1.2, marginBottom: 10 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '900', color: COLORS.textPrimary, maxWidth: 330 },
  goal: { marginTop: 16, padding: 12, borderRadius: 16, backgroundColor: COLORS.streakBadgeSurface, borderWidth: 1, borderColor: COLORS.streakBadgeBorder, gap: 8 },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  goalTitle: { flex: 1, fontSize: 15, fontWeight: '900', color: COLORS.streak },
  goalLeft: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  goalTrack: { height: 6, borderRadius: 3, backgroundColor: COLORS.streakBadgeBorder, overflow: 'hidden' },
  goalFill: { height: '100%', borderRadius: 3, backgroundColor: COLORS.streak },
  scene: { flex: 1, minHeight: 310, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  // Full width and no clipping: the umbrella and tail must stay in frame.
  leoWrap: { width: 208, height: 208, justifyContent: 'center', alignItems: 'center' },
  // Centered over Leo's head so the bubble reads as coming from him.
  bubble: { maxWidth: 260, marginBottom: 8, alignSelf: 'center' },

  footer: { gap: 14 },
  caption: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', fontWeight: '600' },
  continueButton: { height: 58, borderRadius: 18, backgroundColor: COLORS.accentFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, ...SHADOWS.accent },
  continueText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
});

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Image,
  Animated,
  Alert,
} from 'react-native';
import { AchievementPopup } from '../../components/achievements/AchievementPopup';
import { HomeSkeleton, LoadingLeoHost } from '../../components/home/HomeSkeleton';
import { FriendNudgeBanner } from '../../components/home/FriendNudgeBanner';
import { FriendStandingChip } from '../../components/home/FriendStandingChip';
import { AnimatedSection } from '../../components/home/AnimatedSection';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { COLORS, TYPE, SHADOWS } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import { getMarketName } from '../../lib/markets';
import { useAuth } from '../../hooks/useAuth';
import { useUserProgress } from '../../hooks/useUserProgress';
import { useUserXP, XP_REWARDS } from '../../hooks/useUserXP';
import { StreakBadge } from '../../components/ui/StreakBadge';
import { XPBadge } from '../../components/ui/XPBadge';
import { WelcomeBackModal } from '../../components/home/WelcomeBackModal';
import { LeoStreakGift } from '../../components/home/LeoStreakGift';
import { useReturnVisit } from '../../hooks/useReturnVisit';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { LessonKitReader as SlideReader } from '../../components/slides/LessonKitReader';
import { StreakAtRisk } from '../../components/home/StreakAtRisk';
import { StreakCriticalTimer } from '../../components/home/StreakCriticalTimer';
import { SocialNudge } from '../../components/home/SocialNudge';
import { Feather } from '@expo/vector-icons';
import { SessionCompleteCard } from '../../components/home/SessionCompleteCard';
import { DailyQuests } from '../../components/home/DailyQuests';
import { useDailyQuests } from '../../hooks/useDailyQuests';
import { useQuestRewards } from '../../hooks/useQuestRewards';
import { useHomeData } from '../../hooks/useHomeData';
import { useSessionFlow } from '../../hooks/useSessionFlow';
import { triggerHaptic } from '../../lib/haptics';
import { useStreakFreeze } from '../../hooks/useStreakFreeze';
import { playSound } from '../../lib/sounds';
import { useSpacedRepetition } from '../../hooks/useSpacedRepetition';
import { useOfflineCache } from '../../hooks/useOfflineCache';
import { useDisplayName } from '../../hooks/useDisplayName';
import { LeoCharacter } from '../../components/mascot/LeoCharacter';
import { FoxMascot } from '../../components/mascot/FoxMascot';
import { LeoPopup } from '../../components/mascot/LeoPopup';
import { useLeoPopups } from '../../hooks/useLeoPopups';
import { useSocialNudges } from '../../hooks/useSocialNudges';
import { useRepairOffer } from '../../hooks/useRepairOffer';
import { useShop } from '../../hooks/useShop';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { goalReminder, goalReminderKey } from '../../lib/shopGoal';
import { OPENING_GIFT, giftKey, giftOpen } from '../../lib/shopGift';
import { cosmetic, priceOf } from '../../lib/shopCatalog';
import { XPSheet } from '../../components/shop/XPSheet';
import { trackEvent } from '../../lib/analytics';
import { useAchievements } from '../../hooks/useAchievements';
import { LeoVoiceChatOverlay } from '../../components/ai/LeoVoiceChatOverlay';
import { log } from '../../lib/logger';
import { SundayRecapCard } from '../../components/home/SundayRecapCard';
import { useWeeklyRecap } from '../../hooks/useWeeklyRecap';
import { useCollectibles, CollectibleCard } from '../../hooks/useCollectibles';
import { CardRevealModal } from '../../components/collectibles/CardRevealModal';
import { lessonDayLabel } from '../../lib/lessonIdentity';
import { LessonGoalsScreen } from '../../components/home/LessonGoalsScreen';
import { SpeechBubble } from '../../components/ui/SpeechBubble';
import { InsiderIdentityCard } from '../../components/home/InsiderIdentityCard';
import { useDeliverable } from '../../hooks/useDeliverable';
import { useFocusTopic } from '../../hooks/useFocusTopic';
import { FocusTopicCard } from '../../components/home/FocusTopicCard';
import { CourseJourney } from '../../components/course/CourseJourney';
import { useIntelHabit } from '../../hooks/useIntelHabit';
import { localDateString, streakCountdownLabel } from '../../lib/dayMath';
import { claimLeoNudge, currentLeoNudgeWindow, getLeoNudge } from '../../lib/leoNudges';
import { contextualLeoLine } from '../../lib/leoLines';
import { useLessonTabsHidden } from '../../lib/lessonNavigation';
import { casesDoneToday } from '../../lib/homeSteps';
import { useWidgetSync } from '../../hooks/useWidgetSync';
import { takePendingLessonCredit } from '../../lib/onboardingLesson';
import { TourOffer } from '../../components/home/TourOffer';


const MARKET_ILLUSTRATIONS: Record<string, any> = {
  aerospace: require('../../assets/illustrations/aerospace.png'),
  ai: require('../../assets/illustrations/ai.png'),
  biotech: require('../../assets/illustrations/biotech.png'),
  cleanenergy: require('../../assets/illustrations/cleanenergy.png'),
  fintech: require('../../assets/illustrations/fintech.png'),
  ev: require('../../assets/illustrations/ev.png'),
  cybersecurity: require('../../assets/illustrations/cybersecurity.png'),
  robotics: require('../../assets/illustrations/robotics.png'),
  spacetech: require('../../assets/illustrations/spacetech.png'),
  healthtech: require('../../assets/illustrations/healthtech.png'),
  web3: require('../../assets/illustrations/web3.png'),
  agtech: require('../../assets/illustrations/agtech.png'),
  logistics: require('../../assets/illustrations/logistics.png'),
  climatetech: require('../../assets/illustrations/climatetech.png'),
  neuroscience: require('../../assets/illustrations/neuroscience.png'),
};

const MARKET_GRADIENTS: Record<string, [string, string]> = {
  aerospace: ['#8B5CF6', '#6D28D9'],
  ai: ['#3B82F6', '#1D4ED8'],
  biotech: ['#EC4899', '#DB2777'],
  cleanenergy: ['#F59E0B', '#D97706'],
  fintech: ['#10B981', '#059669'],
  ev: ['#06B6D4', '#0891B2'],
  cybersecurity: ['#EF4444', '#DC2626'],
  robotics: ['#64748B', '#475569'],
  spacetech: ['#6366F1', '#4F46E5'],
  healthtech: ['#0EA5E9', '#0284C7'],
  web3: ['#7C3AED', '#6D28D9'],
  agtech: ['#22C55E', '#16A34A'],
  logistics: ['#F97316', '#EA580C'],
  climatetech: ['#14B8A6', '#0D9488'],
  neuroscience: ['#F43F5E', '#E11D48'],
};

// Leo messages — contextual
const LEO_GREETINGS = {
  morning: [
    "Rise and learn! Your industry awaits.",
    "Good morning! Let's make today count.",
    "Fresh day, fresh insights. Let's go!",
  ],
  afternoon: [
    "Perfect time for a quick lesson!",
    "Afternoon brain boost? I'm ready!",
    "Let's keep the momentum going!",
  ],
  evening: [
    "Wind down with some learning!",
    "Evening session? Love the dedication!",
    "One more lesson before rest?",
  ],
  completed: [
    "You crushed it today! Come back tomorrow.",
    "Lesson done! Your streak is safe.",
    "Great work! Rest up for tomorrow.",
  ],
};

function getRandomGreeting(key: keyof typeof LEO_GREETINGS): string {
  const msgs = LEO_GREETINGS[key];
  return msgs[Math.floor(Math.random() * msgs.length)];
}

function HomeScreenContent() {
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useAuth();
  const { openStackId } = useLocalSearchParams<{ openStackId?: string }>();

  const [selectedMarketLocal, setSelectedMarketLocal] = useState<string | null>(null);
  const [revealedCard, setRevealedCard] = useState<Partial<CollectibleCard> | null>(null);
  const { progress, completeStack, updateStreak, refetch: refetchProgress, loading: progressLoading } = useUserProgress(selectedMarketLocal || undefined);
  const {
    xpData, dailyCompletion, completeLessonForToday,
    getCurrentStage, getProgressToNextStage, isLessonCompletedToday, addXP,
    refetch: refetchXP,
    loading: xpLoading,
    completionReady,
  } = useUserXP(selectedMarketLocal || undefined);

  const lessonCompletedToday = isLessonCompletedToday();

  /** Day number a stack belongs to, from its own `day-N` tag. */
  const stackDayNumber = (stack: any): number | null => {
    const tag = ((stack?.tags as string[]) || []).find((t) => t.startsWith('day-'));
    const parsed = tag ? parseInt(tag.replace('day-', ''), 10) : NaN;
    return Number.isFinite(parsed) ? parsed : null;
  };
  const currentStage = getCurrentStage();
  const streak = progress?.current_streak || 0;

  const homeData = useHomeData(user?.id, progress, xpData, lessonCompletedToday);
  const {
    selectedMarket, isProUser, lessonStack, newsStack, newsItems,
    streakRiskHours, socialNudge, tomorrowLesson,
    loading, refreshing, currentDay, learningGoal, fetchData, onRefresh,
  } = homeData;
  // Home-screen widgets mirror the streak and today's path shown here.
  useWidgetSync({
    ready: !loading && !authLoading && !progressLoading && !xpLoading,
    userId: user?.id,
    marketId: selectedMarketLocal,
    streak,
    lessonDone: Boolean(lessonCompletedToday),
    completionDay: dailyCompletion?.completion_date,
    drillsCompleted: dailyCompletion?.drills_completed,
    gamesCompleted: dailyCompletion?.games_completed,
  });
  const { evaluateRewards } = useCollectibles(selectedMarket || undefined);

  const { canFreeze, freezesUsedThisWeek, maxFreezes, useFreeze } = useStreakFreeze(
    selectedMarketLocal || undefined, isProUser
  );

  // Sunday recap
  const recap = useWeeklyRecap(selectedMarketLocal || undefined);
  const [recapDismissed, setRecapDismissed] = useState(false);
  const showRecap = recap.isRecapDay && !recap.loading && !recap.seen && !recapDismissed && recap.xpThisWeek >= 0;

  useEffect(() => {
    if (selectedMarket) setSelectedMarketLocal(selectedMarket);
  }, [selectedMarket]);

  // Missing-market early returns clear loading before the real queries start.
  // Gate on resolved data for this learner/market, not those transient flags.
  const bootReady = Boolean(
    user && selectedMarket && selectedMarketLocal === selectedMarket &&
    progress?.user_id === user.id && progress?.market_id === selectedMarket &&
    xpData?.user_id === user.id && xpData?.market_id === selectedMarket &&
    completionReady && lessonStack?.id && currentDay > 0
  );

  // The Day 1 lesson played in onboarding (before the account existed) counts as today's lesson,
  // through the same writes as finishing it here: stack, today's credit and XP, then the streak.
  const onboardingCreditTried = useRef(false);
  useEffect(() => {
    if (!bootReady || !selectedMarket || onboardingCreditTried.current) return;
    onboardingCreditTried.current = true;
    void (async () => {
      const credit = await takePendingLessonCredit(selectedMarket);
      if (!credit || isLessonCompletedToday()) return;
      try {
        await completeStack(credit.stackId);
        await completeLessonForToday(credit.stackId, credit.xp);
        await updateStreak();
        await Promise.all([refetchProgress(), refetchXP()]);
      } catch (error) {
        log.warn('[Home] Could not credit the onboarding lesson:', error);
      }
    })();
  }, [bootReady, selectedMarket]);

  const { dueCount } = useSpacedRepetition(selectedMarketLocal || undefined);
  const deliverable = useDeliverable(selectedMarketLocal || undefined, learningGoal);
  const focusTopic = useFocusTopic(selectedMarketLocal || undefined, currentDay || 1);
  const intelHabit = useIntelHabit(selectedMarketLocal || undefined);

  const { syncLessons } = useOfflineCache(selectedMarketLocal || undefined);

  useEffect(() => {
    if (currentDay && selectedMarket) syncLessons(currentDay);
  }, [currentDay, selectedMarket]);


  const { checkAndUnlockAchievements, newUnlocks, clearNewUnlocks } = useAchievements();

  // Check achievements after session data changes
  useEffect(() => {
    if (!user || !xpData || !progress) return;
    const completedLessons = progress?.completed_stacks?.length || 0;
    checkAndUnlockAchievements({
      streak: progress?.current_streak || 0,
      xp: xpData?.total_xp || 0,
      lessons: completedLessons,
      drills: 0,
      games: 0,
      days: completedLessons,
      level: xpData?.current_level || 1,
    });
  }, [xpData?.total_xp, progress?.current_streak, progress?.completed_stacks?.length]);

  // Achievement popup state
  const [achievementPopup, setAchievementPopup] = useState<typeof newUnlocks[0] | null>(null);

  // Show achievement unlock popup
  useEffect(() => {
    if (newUnlocks.length > 0) {
      setAchievementPopup(newUnlocks[0]);
      clearNewUnlocks();
    }
  }, [newUnlocks]);

  const session = useSessionFlow({
    user, selectedMarket, lessonStack, progress, xpData,
    lessonCompletedToday: Boolean(dailyCompletion?.lesson_completed && dailyCompletion.completion_date === localDateString()), currentDay,
    completeStack, updateStreak, completeLessonForToday, addXP,
    xpRewardLessonComplete: XP_REWARDS.LESSON_COMPLETE,
    xpRewardStreakBonus: XP_REWARDS.STREAK_BONUS,
    onDataRefresh: async () => {
      await Promise.all([fetchData(), refetchXP()]);
    },
  });

  // Handle deep-link from roadmap: open a specific stack by ID
  const openStackHandled = useRef<string | null>(null);
  useEffect(() => {
    if (!openStackId || !selectedMarket || !user || session.showReader) return;
    if (openStackHandled.current === openStackId) return;
    openStackHandled.current = openStackId;

    (async () => {
      const { data: stack } = await supabase
        .from('stacks')
        .select('id, title, stack_type, tags, duration_minutes, metadata, authored_lesson, slides (id, slide_number, title, body, sources)')
        .eq('id', openStackId)
        .not('published_at', 'is', null)
        .single();

      if (stack && (stack.slides as any[])?.length > 0) {
        const formatted = {
          ...stack,
          tags: stack.tags || [],
          slides: ((stack.slides as any[]) || [])
            .sort((a: any, b: any) => a.slide_number - b.slide_number)
            .map((s: any) => ({
              ...s,
              sources: Array.isArray(s.sources)
                ? s.sources.map((src: any) => typeof src === 'string' ? { label: 'Source', url: src } : src).filter(Boolean)
                : [],
            })),
        };
        session.handleOpenStack(formatted as any);
      }
    })().finally(() => {
      // Always release the request, even when the lesson failed to load or
      // another screen (e.g. streak rescue) interrupted it. A stale value
      // made the next tap on the circle a no-op.
      router.setParams({ openStackId: undefined });
      openStackHandled.current = null;
    });
  }, [openStackId, selectedMarket, user, session.showReader]);

  // Direct lesson open for the Course circle. Route params could keep a stale
  // lesson id after a detour (streak rescue), which made later taps no-ops.
  const openingLesson = useRef(false);
  const openLessonById = useCallback(async (stackId: string, day?: number) => {
    if (openingLesson.current) return;
    openingLesson.current = true;
    try {
      const { data: stack } = await supabase
        .from('stacks')
        .select('id, title, stack_type, tags, duration_minutes, metadata, authored_lesson, slides (id, slide_number, title, body, sources)')
        .eq('id', stackId)
        .not('published_at', 'is', null)
        .single();

      if (stack && (stack.slides as any[])?.length > 0) {
        const formatted = {
          ...stack,
          tags: stack.tags || [],
          slides: ((stack.slides as any[]) || [])
            .sort((a: any, b: any) => a.slide_number - b.slide_number)
            .map((s: any) => ({
              ...s,
              sources: Array.isArray(s.sources)
                ? s.sources.map((src: any) => typeof src === 'string' ? { label: 'Source', url: src } : src).filter(Boolean)
                : [],
            })),
        };
        session.handleOpenStack(formatted as any);
      } else {
        Alert.alert('Lesson unavailable', 'This lesson could not load. Your progress is safe.');
      }
    } catch {
      Alert.alert('Lesson unavailable', 'Please reconnect and try again. Your progress is safe.');
    } finally {
      openingLesson.current = false;
    }
  }, [session.handleOpenStack]);

  const [showSocialNudge, setShowSocialNudge] = useState(true);
  const [showLeoChat, setShowLeoChat] = useState(false);
  const [tourOfferActive, setTourOfferActive] = useState(false);
  const [courseFocused, setCourseFocused] = useState(true);
  const [clockNow, setClockNow] = useState(() => new Date());
  const refreshStreakData = useRef({ refetchXP, refetchProgress });
  refreshStreakData.current = { refetchXP, refetchProgress };
  useEffect(() => {
    const ticker = setInterval(() => setClockNow(new Date()), 15000);
    return () => clearInterval(ticker);
  }, []);

  useFocusEffect(useCallback(() => {
    setCourseFocused(true);
    setClockNow(new Date());
    void refreshStreakData.current.refetchXP();
    void refreshStreakData.current.refetchProgress();
    return () => setCourseFocused(false);
  }, []));

  // Dossier lines are written in lessons and on the dossier screen; refresh the count on return.
  const reloadDossier = deliverable.reload;
  useFocusEffect(useCallback(() => { void reloadDossier(); }, [reloadDossier]));
  useEffect(() => { if (!session.showReader) void reloadDossier(); }, [session.showReader, reloadDossier]);

  // Crossing local midnight invalidates yesterday's completion even if the screen stays open.
  const clockDay = localDateString(clockNow);
  const refreshIntel = intelHabit.refresh;
  useEffect(() => { if (courseFocused) void refreshIntel(); }, [courseFocused, clockDay, refreshIntel]);
  const [notesCompletedToday, setNotesCompletedToday] = useState(false);
  useEffect(() => {
    let active = true;
    setNotesCompletedToday(false);
    if (!courseFocused || !user?.id || !selectedMarketLocal) return;
    // Device-local midnight boundaries, serialized to UTC for the timestamp query.
    const start = new Date(clockNow);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    void (async () => {
      const { data, error } = await supabase.from('notes').select('id')
        .eq('user_id', user.id).eq('market_id', selectedMarketLocal)
        .gte('created_at', start.toISOString()).lt('created_at', end.toISOString()).limit(1);
      if (active && !error) setNotesCompletedToday(Boolean(data?.length));
    })().catch(error => log.warn('[Home] Could not refresh daily notes:', error));
    return () => { active = false; };
  }, [courseFocused, user?.id, selectedMarketLocal, clockDay]);
  const completedOnClockDay = Boolean(dailyCompletion?.lesson_completed && dailyCompletion.completion_date === clockDay);
  // CourseJourney unmounts during lessons: preserve this visual-only edge here.
  const leoDayScope = `${user?.id ?? 'guest'}/${selectedMarketLocal}/${clockDay}`;
  const leoCompletionEdge = useRef({ scope: leoDayScope, ready: false, done: false });
  const [leoCelebrationScope, setLeoCelebrationScope] = useState<string | null>(null);
  useEffect(() => {
    const ready = completionReady && Boolean(user && selectedMarketLocal && xpData?.user_id === user.id && xpData?.market_id === selectedMarketLocal);
    const previous = leoCompletionEdge.current;
    if (ready && previous.scope === leoDayScope && previous.ready && !previous.done && completedOnClockDay) {
      setLeoCelebrationScope(leoDayScope);
    }
    leoCompletionEdge.current = { scope: leoDayScope, ready, done: completedOnClockDay };
  }, [completionReady, user?.id, selectedMarketLocal, xpData?.user_id, xpData?.market_id, leoDayScope, completedOnClockDay]);
  useEffect(() => {
    if (clockDay !== localDateString()) return;
    void refreshStreakData.current.refetchXP();
    void refreshStreakData.current.refetchProgress();
  }, [clockDay]);
  const streakCountdown = streakCountdownLabel(streak, completedOnClockDay, clockNow);
  // The lesson intro always shows the lesson's own day, never the calendar tap day.
  const introDay = stackDayNumber(session.activeStack) ?? currentDay;

  // Calculate if we're in the critical 2-hour window
  // Daily quests
  const { quests, completedCount, totalBonusXP, allComplete } = useDailyQuests(dailyCompletion, streak);
  // Bonus XP is banked as soon as a quest flips to complete (once per day).
  useQuestRewards(quests, selectedMarketLocal || selectedMarket, addXP);

  // Leo popup system
  const { displayName } = useDisplayName();
  const leoPopups = useLeoPopups({ cooldownMs: 45000, maxPerSession: 4, displayName });

  // The level recap appears after 4h away; XP remains visible in the top bar.
  const returnVisit = useReturnVisit(!!xpData && !loading);
  const hasTriggeredWelcome = useRef(false);

  const previousLessonComplete = useRef(lessonCompletedToday);
  useEffect(() => {
    if (lessonCompletedToday) {
      playSound('lessonComplete');
      leoPopups.clear();

    }
    previousLessonComplete.current = lessonCompletedToday;
  }, [lessonCompletedToday]);

  // Rolling Course nudges use the device's local clock and stop for the day
  // the instant the lesson is complete.
  useEffect(() => {
    if (loading || authLoading || hasTriggeredWelcome.current) return;
    if (!selectedMarket || !user) return;
    if (!courseFocused || session.showGoals || session.showReader || session.showSessionComplete) return;
    hasTriggeredWelcome.current = true;
    if (lessonCompletedToday) return;

    const openLesson = () => {
      if (lessonStack) { session.handleOpenStack(lessonStack); }
    };
    const timedWindow = currentLeoNudgeWindow();
    const timedTimer = timedWindow ? setTimeout(() => {
      void claimLeoNudge(`window:${timedWindow}`).then(claimed => {
        if (!claimed) return;
        const script = getLeoNudge(timedWindow, displayName);
        leoPopups.triggerSassyNudge(script.title, contextualLeoLine({ day: currentDay, streak, todayHook: lessonStack?.title }), openLesson);
      });
    }, 6500) : null;
    const idleTimer = setTimeout(() => {
      void claimLeoNudge('idle').then(claimed => {
        if (!claimed) return;
        const script = getLeoNudge('idle', displayName);
        leoPopups.triggerSassyNudge(script.title, contextualLeoLine({ day: currentDay, streak, todayHook: lessonStack?.title }), openLesson);
      });
    }, 90000);

    return () => {
      if (timedTimer) clearTimeout(timedTimer);
      clearTimeout(idleTimer);
    };
  }, [loading, authLoading, selectedMarket, user, lessonCompletedToday, lessonStack?.id, displayName, courseFocused, session.showGoals, session.showReader, session.showSessionComplete]);

  // Friend race and reward reminders: Leo says them, through the same queue as his lesson nudges.
  const socialNudgesActive = !loading && !authLoading && !!user && courseFocused && !session.showGoals && !session.showReader && !session.showSessionComplete;
  useSocialNudges(user?.id, socialNudgesActive, nudge => leoPopups.enqueue({
    category: 'social',
    title: nudge.title,
    body: nudge.body,
    actionLabel: nudge.action,
    onAction: () => { trackEvent('social_nudge_opened', { kind: nudge.key.split(':')[0] }); router.push('/friends' as any); },
    duration: 9000,
  }));

  // A 7+ day streak that broke in the last 48 hours: Leo offers Streak Repair once a day.
  useRepairOffer(user?.id, selectedMarketLocal, streak, socialNudgesActive, offer => leoPopups.enqueue({
    category: 'streak',
    title: `Your ${offer.lostStreak}-day streak broke`,
    body: 'Repair it before it is gone for good.',
    actionLabel: 'Repair',
    onAction: () => router.push('/shop-repair' as any),
    duration: 10000,
  }));

  // XP to spend on the pill once the shop is live (spending never lowers XP earned), and the XP sheet behind it.
  const shop = useShop();
  const [xpSheetOpen, setXpSheetOpen] = useState(false);
  const pillXP = shop.available ? shop.balance.balance : (xpData?.total_xp || 0);
  // The shop opening gift: claimed once when they open the app inside its window, then Leo says so.
  useEffect(() => {
    if (!shop.available || !shop.ready || !user || !giftOpen(localDateString())) return;
    let alive = true;
    void (async () => {
      try { if ((await AsyncStorage.getItem(giftKey(user.id))) === 'done') return; } catch { /* ask the server */ }
      const r = await shop.claimGift(OPENING_GIFT.id);
      if (!alive || !r.ok) return;
      try { await AsyncStorage.setItem(giftKey(user.id), 'done'); } catch { /* the server keeps it to one claim */ }
      if (!r.claimed) return;
      trackEvent('shop_gift_claimed', { gift: OPENING_GIFT.id, amount: r.amount });
      leoPopups.enqueue({
        category: 'achievement',
        title: `The shop is open: ${r.amount.toLocaleString('en-US')} XP on us`,
        body: `The shop is open! ${r.amount.toLocaleString('en-US')} XP on me.`,
        actionLabel: 'Open the shop',
        onAction: () => router.push('/(tabs)/shop' as any),
        duration: 9000,
      });
    })();
    return () => { alive = false; };
  }, [shop.available, shop.ready, user?.id]);

  // The item they're saving for: one small Leo reminder a day, never a card on Home.
  const goalId = shop.available && shop.ready ? shop.goal : null;
  useEffect(() => {
    if (!socialNudgesActive || !goalId || !user) return;
    const item = cosmetic(goalId);
    const price = item ? priceOf(item) : null;
    if (!item || price === null || shop.owns(item.id)) return;
    const t = setTimeout(() => {
      void (async () => {
        const today = localDateString();
        try { if ((await AsyncStorage.getItem(goalReminderKey(user.id))) === today) return; } catch { return; }
        const r = goalReminder(item, price, shop.balance.balance, lessonCompletedToday);
        try { await AsyncStorage.setItem(goalReminderKey(user.id), today); } catch { /* shown again tomorrow at worst */ }
        leoPopups.enqueue({
          category: r.ready ? 'achievement' : 'learning',
          title: r.title,
          body: r.body,
          actionLabel: r.actionLabel,
          onAction: () => {
            if (r.action === 'lesson' && lessonStack) session.handleOpenStack(lessonStack);
            else router.push(`/shop-item?id=${item.id}` as any);
          },
          duration: 6000,
          compact: { icon: r.ready ? 'gift' : 'target', color: r.ready ? COLORS.success : COLORS.accentFill },
        });
      })();
    }, 4000);
    return () => clearTimeout(t);
  }, [socialNudgesActive, goalId, user?.id, lessonCompletedToday]);

  // Earn-only items unlock on the server; Leo announces each new one once, through his popup queue.
  const shopCheckRewards = shop.checkRewards;
  useEffect(() => {
    if (!socialNudgesActive || !shop.available) return;
    const t = setTimeout(() => {
      void shopCheckRewards().then(granted => {
        const first = granted[0];
        if (!first) return;
        leoPopups.enqueue({
          category: 'achievement',
          title: granted.length > 1 ? `${granted.length} new items unlocked!` : `You unlocked the ${first.name}!`,
          body: granted.length > 1 ? `${granted.length} new items unlocked!` : `You unlocked the ${first.name}!`,
          actionLabel: 'See it',
          onAction: () => router.push(`/shop-item?id=${first.id}&claimed=1` as any),
          duration: 9000,
        });
      });
    }, 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socialNudgesActive, shop.available]);

  // Opening a lesson cancels the dashboard-idle nudge lifecycle until Course
  // is visible again; completion also clears any queued in-app messages.
  useEffect(() => {
    if (session.showGoals || session.showReader || lessonCompletedToday) leoPopups.clear();
  }, [session.showGoals, session.showReader, lessonCompletedToday]);

  // Guard against onboarding redirect loops: only redirect once per mount.
  // If the backend write from familiarity.tsx hasn't propagated yet, a second
  // bounce back here would create an infinite loop. Stay on home and let the
  // user retry from settings instead.
  const onboardingRedirectAttempted = useRef(false);
  useEffect(() => {
    if (!authLoading && !user) { router.replace('/'); return; }
    fetchData().then((result) => {
      if (result === 'onboarding' || result === 'familiarity') {
        if (onboardingRedirectAttempted.current) {
          log.warn('[Home] Skipping repeat onboarding redirect to avoid loop:', result);
          return;
        }
        onboardingRedirectAttempted.current = true;
        if (result === 'onboarding') router.replace('/onboarding');
        else router.replace('/onboarding/familiarity');
      }
    });
  }, [user, authLoading]);

  // Re-fetch when tab regains focus (after changing goal/level in profile)
  const hasLoadedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasLoadedOnce.current && user && !authLoading) {
        void Promise.all([fetchData(), refetchXP()]);
      }
      hasLoadedOnce.current = true;
    }, [user, authLoading, fetchData, refetchXP])
  );

  // Stable greeting (don't re-randomize on re-render)
  const [greeting] = useState(() => {
    const hour = new Date().getHours();
    if (lessonCompletedToday) return getRandomGreeting('completed');
    if (hour < 12) return getRandomGreeting('morning');
    if (hour < 17) return getRandomGreeting('afternoon');
    return getRandomGreeting('evening');
  });

  const activeLessonScreen = session.showGoals || session.showReader || session.showSessionComplete;
  useLessonTabsHidden(courseFocused && activeLessonScreen);
  if (!activeLessonScreen && (loading || authLoading || !bootReady)) return <HomeSkeleton />;

  const marketIllustration = MARKET_ILLUSTRATIONS[selectedMarket || 'aerospace'] || MARKET_ILLUSTRATIONS.aerospace;
  const marketGradient = MARKET_GRADIENTS[selectedMarket || 'aerospace'] || MARKET_GRADIENTS.aerospace;
  const marketAccent = marketGradient[0];
  const journeyProgress = ((currentDay || 1) / 180) * 100;

  return (
    <View style={styles.container}>
      {/* Pro interstitial ad */}
      {/* Leo popup overlay */}
      {/* A learner who just signed up hears the tour offer first; Leo's popups wait until it is answered. */}
      <LeoPopup message={tourOfferActive ? null : leoPopups.currentMessage} onDismiss={leoPopups.dismiss} />
      <TourOffer
        blocked={activeLessonScreen || !!achievementPopup || returnVisit.isReturningVisit || showLeoChat}
        marketId={selectedMarket}
        goal={learningGoal}
        onActiveChange={setTourOfferActive}
      />
      <XPSheet visible={xpSheetOpen} onClose={() => setXpSheetOpen(false)} />

      <WelcomeBackModal
        visible={returnVisit.isReturningVisit && !session.showReader}
        level={xpData?.current_level || 1}
        xp={xpData?.total_xp || 0}
        xpToNextLevel={(xpData as any)?.xp_to_next_level}
        streak={streak}
        marketId={selectedMarketLocal || selectedMarket || 'aerospace'}
        marketName={getMarketName(selectedMarketLocal || selectedMarket || 'aerospace')}
        onClose={returnVisit.dismiss}
        onStart={() => {
          returnVisit.dismiss();
          if (lessonCompletedToday || !lessonStack) return;
          session.handleOpenStack(lessonStack);
        }}
        lessonDone={lessonCompletedToday}
      />
      <LeoStreakGift
        marketId={selectedMarketLocal || selectedMarket}
        userId={user?.id}
        blocked={session.showReader || returnVisit.isReturningVisit}
        onRestored={() => fetchData?.()}
      />

      {/* Leo voice chat — fullscreen immersive */}
      <LeoVoiceChatOverlay
        visible={showLeoChat}
        onClose={() => setShowLeoChat(false)}
        marketId={selectedMarket || undefined}
        lessonContext={`${getMarketName(selectedMarket || 'aerospace')} industry learning — Day ${currentDay}`}
        lessonTitle={lessonStack?.title}
      />
      {/* Collectible cards are hidden for now; only streak, Interview Brief and readiness stay visible. */}

      {session.showGoals && session.activeStack ? (
        <LessonGoalsScreen
          title={session.activeStack.title}
          slides={session.activeStack.slides}
          objectives={(session.activeStack as any).metadata?.learning_objectives}
          marketId={selectedMarket || undefined}
          day={introDay}
          dayLabel={introDay < currentDay && !completedOnClockDay ? lessonDayLabel(introDay, currentDay, false) : undefined}
          isBite={session.activeBiteIndex !== null}
          durationMinutes={(session.activeStack as any).duration_minutes}
          onStart={session.beginLesson}
          onBack={session.closeReader}
        />
      ) : session.showReader && session.activeStack ? (
        <SlideReader
          stackTitle={session.activeStack.title}
          stackType={session.activeStack.stack_type as 'NEWS' | 'HISTORY' | 'LESSON'}
          slides={session.activeStack.slides.map((s) => ({
            slideNumber: s.slide_number, title: s.title, body: s.body, sources: s.sources,
          }))}
          onClose={session.closeReader}
          onComplete={session.activeBiteIndex !== null
            ? session.handleBiteComplete
            : async (reviewMode, timeSpentSeconds, accuracy, lessonXp) => {
                const synced = await session.handleStackComplete(reviewMode, timeSpentSeconds, lessonXp);
                if (!synced || reviewMode || !selectedMarket || !session.activeStack?.id) return;
                const rewards = await evaluateRewards(
                  'lesson',
                  `lesson:${selectedMarket}:${session.activeStack.id}`,
                  accuracy,
                );
              }}
          onSaveInsight={session.handleSaveInsight}
          onAddNote={session.handleAddNote}
          marketId={selectedMarket || undefined}
          stackId={session.activeStack.id}
          learningGoal={learningGoal}

          // Completed lessons reopen as review. An unfinished past lesson is
          // catch-up work and must still be able to count toward its section.
          isReview={(() => {
            return (progress?.completed_stacks || []).includes(session.activeStack.id);
          })()}
          isProUser={isProUser}
          streakDays={streak}
          doneToday={Boolean(lessonCompletedToday)}
          dayNumber={stackDayNumber(session.activeStack) || currentDay}
          metadata={(session.activeStack as any).metadata}
          authoredLesson={(session.activeStack as any).authored_lesson}
        />
      ) : session.showSessionComplete ? (
        <SessionCompleteCard
          dayNumber={session.activeStack ? stackDayNumber(session.activeStack) || currentDay : currentDay}
          marketName={getMarketName(selectedMarket || 'aerospace')}
          marketEmoji=""
          xpEarned={session.sessionXPEarned}
          streak={streak}
          lessonTitle={session.activeStack?.title || lessonStack?.title || 'Lesson'}
          totalXP={xpData?.total_xp || 0}
          stageName={currentStage.name}
          onContinue={() => {
            session.dismissSessionComplete();
          }}
          onDismiss={() => {
            session.dismissSessionComplete();
          }}
        />
      ) : selectedMarket ? (
      <>
          <CourseJourney
            marketId={selectedMarket}
            currentDay={currentDay}
            learningGoal={learningGoal}
            completedStackIds={(progress?.completed_stacks as string[]) || []}
            streak={streak}
            totalXp={pillXP}
            onXPPress={() => { triggerHaptic('light'); setXpSheetOpen(true); }}
            level={xpData?.current_level || 1}
            lessonCompletedToday={completedOnClockDay}
            completedTodayStackId={completedOnClockDay ? dailyCompletion?.completed_stack_id : null}
            isFocused={courseFocused}
            leoCallOpen={showLeoChat}
            leoCelebrationPending={leoCelebrationScope === leoDayScope}
            onLeoCelebrated={() => setLeoCelebrationScope(null)}
            arenaCompletedToday={(dailyCompletion?.drills_completed || 0) > 0}
            casesCompletedToday={casesDoneToday(dailyCompletion?.games_completed)}
            notesCompletedToday={notesCompletedToday}
            intelReadToday={intelHabit.done ? intelHabit.target : intelHabit.readToday}
            intelTarget={intelHabit.target}
            rescueAvailable={Boolean(streakCountdown)}
            streakCountdown={streakCountdown}
            safeTop={insets.top}
            onOpenLesson={(stackId, day) => { void openLessonById(stackId, day); }}
            onAskLeo={() => setShowLeoChat(true)}
            belowToday={(
              <>
                {deliverable.loading ? null : (
                  <TouchableOpacity
                    style={styles.dossierChip}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    onPress={() => { triggerHaptic('light'); router.push('/deliverable'); }}
                  >
                    <Feather name="file-text" size={14} color={COLORS.accent} />
                    <Text style={styles.dossierChipText} numberOfLines={1}>
                      {`${deliverable.template.title} · ${deliverable.filledSections} of ${deliverable.template.sections.length} sections`}
                    </Text>
                    <Feather name="chevron-right" size={14} color={COLORS.textMuted} />
                  </TouchableOpacity>
                )}
                <FriendStandingChip userId={user?.id} marketId={selectedMarket} focused={courseFocused} />
              </>
            )}
          />
        <FriendNudgeBanner top={insets.top + 8} />
      </>
      ) : (
        <HomeSkeleton />
      )}

      <AchievementPopup
        visible={!!achievementPopup && !leoPopups.currentMessage}
        achievement={achievementPopup}
        onDismiss={() => setAchievementPopup(null)}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  dossierChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.accentMedium,
    maxWidth: '90%',
  },
  dossierChipText: { ...TYPE.caption, color: COLORS.textPrimary, fontWeight: '700', flexShrink: 1 },
  container: { flex: 1, backgroundColor: COLORS.bg0 },
  scrollContent: { paddingHorizontal: 20 },
  rescueLink: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderColor: 'rgba(249,115,22,0.3)', backgroundColor: COLORS.orangeSoft,
    borderRadius: 14, paddingVertical: 12, marginBottom: 16,
  },
  rescueLinkText: { fontSize: 13, fontWeight: '700', color: COLORS.streak },

  // Top bar
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start',
    gap: 8, marginBottom: 20,
  },

  // Leo section
  leoSection: {
    alignItems: 'center', marginBottom: 16,
  },
  speechBubble: {
    maxWidth: '85%', marginTop: 8,
  },
  speechText: {
    ...TYPE.body, color: COLORS.textPrimary, textAlign: 'center', fontWeight: '500',
  },

  // Lesson card — the hero
  lessonCard: {
    backgroundColor: COLORS.bg2, borderRadius: 28,
    overflow: 'hidden', marginBottom: 16,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 12,
  },
  lessonHero: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 28, paddingHorizontal: 20,
    position: 'relative',
    minHeight: 180,
  },
  heroOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  heroOrbLeft: {
    width: 200, height: 200,
    top: -60, left: -40,
  },
  heroOrbRight: {
    width: 160, height: 160,
    bottom: -40, right: -30,
  },
  lessonIllustration: { width: 180, height: 150, zIndex: 2 },
  dayBadge: {
    position: 'absolute', top: 16, right: 16,
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 10, zIndex: 3,
  },
  dayBadgeText: {
    fontSize: 11, fontWeight: '800', color: '#FFFFFF',
    letterSpacing: 1,
  },
  lessonContent: { padding: 18, paddingTop: 16 },
  lessonOverline: {
    ...TYPE.overline, marginBottom: 8,
  },
  lessonTitle: {
    fontSize: 21, fontWeight: '800', color: COLORS.textPrimary,
    letterSpacing: -0.4, lineHeight: 27, marginBottom: 14,
  },
  lessonMeta: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  lessonMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lessonMetaText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  xpChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  xpChipText: { fontSize: 12, fontWeight: '700' },
  lessonCTA: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center',
    gap: 8,
  },
  lessonCTAText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.3 },

  // Progress
  progressSection: { marginBottom: 20, paddingHorizontal: 4 },
  progressHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: { ...TYPE.caption, color: COLORS.textSecondary },
  progressPct: { ...TYPE.caption, color: COLORS.textMuted },

  // Review banner
  reviewBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.accentSoft, borderRadius: 14,
    padding: 14, marginBottom: 16,
    borderWidth: 1, borderColor: COLORS.accent + '15',
  },
  reviewText: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },

  // Tomorrow
  tomorrowCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.bg1, borderRadius: 14,
    padding: 14, marginBottom: 16,
    borderWidth: 1, borderColor: COLORS.border,
  },
  tomorrowLabel: { ...TYPE.caption, color: COLORS.textMuted },
  tomorrowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
});

/** One loading Leo serves every loading step on Home, so he never flashes or restarts (see HomeSkeleton). */
export default function HomeScreen() {
  return (
    <LoadingLeoHost>
      <HomeScreenContent />
    </LoadingLeoHost>
  );
}

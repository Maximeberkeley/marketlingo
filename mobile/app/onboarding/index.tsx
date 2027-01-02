/**
 * First open: welcome, three questions (industry, goal, level), the plan, the widget pitch,
 * the first lesson (a short, playful Day 1 of the chosen industry from lib/firstLessons; the AI demo
 * lesson for AI), the reward, Leo's campfire streak, a streak goal, then
 * sign-up. Choices are kept on the device as they are made; after sign-up,
 * onboarding/familiarity?resume=1 attaches them to the account and shows the walkthrough.
 * A signed-in learner without an industry goes through the same screens and lands there too.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FAMILIARITY_LEVELS } from '../../lib/constants';
import { isDark } from '../../lib/theme';
import { markets } from '../../lib/markets';
import { STARTUP_STAGES } from '../../hooks/useUserXP';
import { setStreakGoal as saveStreakGoal } from '../../lib/streakGoal';
import { storage } from '../../lib/storage';
import { trackFunnel } from '../../lib/funnel';
import { clearDemoXP, getDemoXP, saveDemoXP } from '../../lib/demoXPBridge';
import { useAuth } from '../../hooks/useAuth';
import { DemoLesson } from '../../components/demo/DemoLesson';
import { FirstLessonPlayer } from '../../components/demo/FirstLessonPlayer';
import { AI_FIRST_LESSON_TITLE, firstLessonFor } from '../../lib/firstLessons';
import { GOAL_ART } from '../../lib/goalArt';
import { LessonScreen } from '../../lesson-kit/screens/LessonScreen';
import { FirstLesson, fetchFirstLesson, savePendingLessonCredit } from '../../lib/onboardingLesson';
import { onboardingBackStep } from '../../lib/onboardingFlow';
import { XP_REWARDS } from '../../hooks/useUserXP';
import type { FamiliarityLevel } from '../../lib/storage';
import { LeoAnimated } from '../../components/mascot/LeoAnimated';
import { LeoClip } from '../../components/mascot/leoClips';
import { LeoAnim } from '../../components/mascot/LeoCharacter';
import { Campfire } from '../../components/onboarding/Campfire';
import { ConfettiBurst } from '../../components/ui/ConfettiBurst';
import { Pop, Twinkle, useReduceMotion } from '../../components/shop/Motion';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';

const { height: SCREEN_H } = Dimensions.get('window');
const LIP = isDark ? '#5B21B6' : '#6D28D9';
// The same bubble colours as the app's SpeechBubble, light and dark.
const BUBBLE = isDark ? '#2A2440' : '#F3EEFE';
const BUBBLE_EDGE = isDark ? '#3B3258' : '#E4DAFD';
const PICKED = isDark ? 'rgba(139, 92, 246, 0.16)' : '#F5F1FF';

const MARKET_ART: Record<string, any> = {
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

const ART = {
  phone: require('../../assets/onboarding/phone-frame.png'),
  widget: require('../../assets/onboarding/widget-leo-tile.png'),
  clouds: require('../../assets/onboarding/transition-cloud-band.png'),
  sparkle: require('../../assets/onboarding/sparkle-gold.png'),
};

// Same copy as onboarding/goal.
type Goal = 'join_industry' | 'invest' | 'build_startup' | 'curiosity';
const GOALS: { id: Goal; title: string; subtitle: string }[] = [
  { id: 'join_industry', title: 'Join the industry', subtitle: 'Career Move' },
  { id: 'invest', title: 'Invest & evaluate', subtitle: 'Investor Lens' },
  { id: 'build_startup', title: 'Build a startup', subtitle: 'Founder Path' },
  { id: 'curiosity', title: 'Pure curiosity', subtitle: 'Explorer Mode' },
];
const REACTIONS: Record<Goal, string> = {
  join_industry: "I'll prep you for the interview.",
  invest: "Let's sharpen your investment thesis.",
  build_startup: "We'll find a gap worth solving.",
  curiosity: "Good choice. Let's explore.",
};
const DESTINATIONS: Record<Goal, string> = {
  join_industry: 'In 30 days you’ll hold your own in an interview with someone who works in this industry.',
  invest: 'In 30 days you’ll read a company in this industry and say what it’s actually worth watching for.',
  build_startup: 'In 30 days you’ll be able to name a real gap in this industry and defend why it’s open.',
  curiosity: 'In 30 days you’ll be the person at the table who explains how this industry really works.',
};
const LESSON_XP = 20; // the demo lesson's starting reward (lib/demoXPBridge)
const STREAK_GOALS = [
  { days: 7, label: 'Good start' },
  { days: 14, label: 'Serious' },
  { days: 30, label: 'Unstoppable' },
];

type Step = 'welcome' | 'industry' | 'goal' | 'level' | 'payoff' | 'widget' | 'ready' | 'lesson' | 'complete' | 'streak' | 'commit' | 'signup';
const ORDER: Step[] = ['welcome', 'industry', 'goal', 'level', 'payoff', 'widget', 'ready', 'lesson', 'complete', 'streak', 'commit', 'signup'];
const QUESTIONS: Step[] = ['industry', 'goal', 'level'];

/* ---------- small pieces ---------- */

/** Types `text` out at about 35 characters a second; `done` turns true at the end. */
function useTyped(text: string) {
  const reduce = useReduceMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(t);
    }, 28);
    return () => clearInterval(t);
  }, [text, reduce]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

function Bubble({ text, tail = 'left', big }: { text: string; tail?: 'left' | 'down'; big?: boolean }) {
  const { shown } = useTyped(text);
  return (
    <Pop style={tail === 'down' ? { alignSelf: 'center' } : { flex: 1 }}>
      <View style={[styles.bubble, tail === 'left' ? styles.bubbleLeft : styles.bubbleDown]}>
        {/* The full line sets the size, so the bubble does not grow while it types. */}
        <Text style={[styles.bubbleText, big && styles.bubbleTextBig, { opacity: 0 }]}>{text}</Text>
        <Text style={[styles.bubbleText, big && styles.bubbleTextBig, StyleSheet.absoluteFillObject, styles.bubbleOverlay]}>{shown}</Text>
      </View>
      {tail === 'down' && <View style={styles.tailDown} />}
    </Pop>
  );
}

/** Chunky button: a face on a darker lip that sinks on press. */
function Chunky({ label, onPress, disabled, tone = 'accent' }: { label: string; onPress: () => void; disabled?: boolean; tone?: 'accent' | 'plain' }) {
  const face = disabled ? (isDark ? '#2A2F37' : '#E5E7EB') : tone === 'accent' ? COLORS.accentFill : COLORS.bg2;
  const lip = disabled ? (isDark ? '#1F2329' : '#D1D5DB') : tone === 'accent' ? LIP : COLORS.border;
  return (
    <Pressable onPress={disabled ? undefined : () => { void triggerHaptic('medium'); onPress(); }} accessibilityRole="button" accessibilityState={{ disabled }}>
      {({ pressed }) => (
        <View style={[styles.chunkyLip, { backgroundColor: lip, paddingBottom: pressed && !disabled ? 0 : 4, marginTop: pressed && !disabled ? 4 : 0 }]}>
          <View style={[styles.chunkyFace, { backgroundColor: face }, tone === 'plain' && { borderWidth: 2, borderColor: COLORS.border }]}>
            <Text style={[styles.chunkyText, { color: disabled ? COLORS.textMuted : tone === 'accent' ? '#FFFFFF' : COLORS.accent }]}>{label}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function OptionRow({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) {
  const s = useRef(new Animated.Value(1)).current;
  const press = () => {
    void triggerHaptic('light');
    Animated.sequence([
      Animated.timing(s, { toValue: 1.04, duration: 110, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
    ]).start();
    onPress();
  };
  return (
    <Pressable onPress={press} accessibilityRole="radio" accessibilityState={{ selected }}>
      <Animated.View style={[styles.option, selected && styles.optionOn, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Rows rise in one after another. */
function RiseIn({ index, children }: { index: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 80 + index * 60, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index, v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>{children}</Animated.View>;
}

/** The app's progress bar (the lesson reward's stage bar): a soft purple track that fills. */
function StepBar({ value }: { value: number }) {
  const [w, setW] = useState(0);
  const v = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [value, v]);
  return (
    <View style={styles.stepTrack} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && <Animated.View style={[styles.stepFill, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w, 0] }) }] }]} />}
    </View>
  );
}

/** One Leo that plays `intro` once, then `loop` (the same one-shot clip in both holds its last frame); a new `react` clip plays once on top and hands back. */
function Leo({ intro, loop, size, fallback, react, onReactEnd }: {
  intro?: LeoClip; loop: LeoClip; size: number; fallback: LeoAnim; react?: LeoClip | null; onReactEnd?: () => void;
}) {
  const [introDone, setIntroDone] = useState(!intro);
  const clip = react ?? (introDone ? loop : intro!);
  return <LeoAnimated clip={clip} size={size} fallback={fallback}
    onEnd={() => { if (react) onReactEnd?.(); else if (!introDone) setIntroDone(true); }} />;
}

function useCountUp(to: number, delay: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = Date.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / 800));
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return n;
}

/* ---------- screens ---------- */

function Welcome() {
  return (
    <View style={styles.center}>
      <Bubble tail="down" big text="Hi! I'm Leo." />
      <View style={{ height: 8 }} />
      <Leo intro="leo-greet" loop="leo-wave-loop" size={210} fallback="waving" />
      <Text style={styles.heroTitle}>Learn how an industry really works</Text>
      <Text style={styles.heroBody}>Three quick questions, then your first lesson.</Text>
    </View>
  );
}

function Industry({ value, onPick }: { value: string | null; onPick: (id: string) => void }) {
  return (
    // Rows of two with flex cells: percentage widths inside a ScrollView made the page wider than
    // the phone on iOS, so it could be dragged sideways.
    <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
      alwaysBounceHorizontal={false} directionalLockEnabled>
      <Text style={styles.gridNote}>Choose one to start. You can switch anytime.</Text>
      {Array.from({ length: Math.ceil(markets.length / 2) }, (_, r) => markets.slice(r * 2, r * 2 + 2)).map((row, r) => (
        <View key={r} style={styles.gridRow}>
          {row.map((m, k) => (
            <View key={m.id} style={styles.gridCell}>
              <RiseIn index={Math.min(r * 2 + k, 8)}>
                <OptionRow selected={value === m.id} onPress={() => onPick(m.id)}>
                  <View style={styles.marketInner}>
                    <Image source={MARKET_ART[m.id]} style={styles.marketArt} resizeMode="contain" />
                    <Text style={[styles.marketName, value === m.id && { color: COLORS.accent }]} numberOfLines={2}>{m.name}</Text>
                  </View>
                </OptionRow>
              </RiseIn>
            </View>
          ))}
          {row.length === 1 && <View style={styles.gridCell} />}
        </View>
      ))}
    </ScrollView>
  );
}

function GoalPick({ value, onPick }: { value: Goal | null; onPick: (g: Goal) => void }) {
  return (
    <View style={styles.list}>
      {GOALS.map((g, i) => (
        <RiseIn key={g.id} index={i}>
          <OptionRow selected={value === g.id} onPress={() => onPick(g.id)}>
            <View style={styles.rowInner}>
              <View style={[styles.goalIcon, { backgroundColor: GOAL_ART[g.id].color + '1F' }]}><Image source={GOAL_ART[g.id].art} style={styles.goalArt} resizeMode="contain" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{g.title}</Text>
                <Text style={styles.rowSub}>{g.subtitle}</Text>
              </View>
            </View>
          </OptionRow>
        </RiseIn>
      ))}
    </View>
  );
}

function LevelPick({ value, onPick }: { value: string | null; onPick: (id: string) => void }) {
  const bars = [1, 2, 3];
  return (
    <View style={styles.list}>
      {FAMILIARITY_LEVELS.map((l: { id: string; name: string; description: string }, i: number) => (
        <RiseIn key={l.id} index={i}>
          <OptionRow selected={value === l.id} onPress={() => onPick(l.id)}>
            <View style={styles.rowInner}>
              <View style={styles.levelBars}>
                {bars.map(b => <View key={b} style={[styles.levelBar, { height: 8 + b * 6, backgroundColor: b <= i + 1 ? COLORS.accentFill : COLORS.border }]} />)}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{l.name}</Text>
                <Text style={styles.rowSub}>{l.description}</Text>
              </View>
            </View>
          </OptionRow>
        </RiseIn>
      ))}
    </View>
  );
}

function Payoff({ goal, market }: { goal: Goal; market: string }) {
  return (
    <View style={styles.center}>
      <View>
        <Leo intro="leo-excited" loop="leo-idle-loop" size={190} fallback="success" />
        <Twinkle style={{ ...styles.spark, top: 6, left: -14 }} phase={0}><Image source={ART.sparkle} style={{ width: 26, height: 26 }} /></Twinkle>
        <Twinkle style={{ ...styles.spark, top: 34, right: -18 }} phase={500}><Image source={ART.sparkle} style={{ width: 18, height: 18 }} /></Twinkle>
      </View>
      <Text style={styles.heroTitle}>Here's your plan</Text>
      <Pop delay={250} style={styles.planCard}>
        <Text style={styles.planEyebrow}>{market}</Text>
        <Text style={styles.planText}>{DESTINATIONS[goal]}</Text>
        <View style={styles.planRow}>
          <View style={styles.planPill}><Feather name="calendar" size={14} color={COLORS.accent} /><Text style={styles.planPillText}>30 days</Text></View>
          <View style={styles.planPill}><Feather name="sun" size={14} color={COLORS.accent} /><Text style={styles.planPillText}>One lesson a day</Text></View>
        </View>
      </Pop>
    </View>
  );
}

function WidgetPitch() {
  const drop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(900),
      Animated.spring(drop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
    ]).start();
  }, [drop]);
  return (
    <View style={styles.center}>
      <View style={styles.widgetStage}>
        <View style={styles.phoneWrap}>
          <Image source={ART.phone} style={styles.phone} resizeMode="contain" />
          <Animated.View style={[styles.widgetTile, {
            opacity: drop,
            transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
          }]}>
            <Image source={ART.widget} style={{ width: '100%', height: '100%' }} />
          </Animated.View>
          <View style={styles.appDots}>{Array.from({ length: 8 }, (_, i) => <View key={i} style={styles.appDot} />)}</View>
        </View>
        <View style={styles.widgetLeo}><Leo intro="leo-phone-peek" loop="leo-phone-peek" size={150} fallback="idle" /></View>
      </View>
      <Text style={styles.heroTitle}>I'll cheer you on from your home screen</Text>
      <Text style={styles.heroBody}>Add the Leo widget to see your streak and today's lesson at a glance.</Text>
    </View>
  );
}

function Ready({ title, xp }: { title: string; xp: number }) {
  return (
    <View style={styles.center}>
      <Bubble tail="down" big text="Your first lesson is ready." />
      <View style={styles.readyRow}>
        <Leo intro="leo-point" loop="leo-point" size={170} fallback="idle" />
      </View>
      <Pop delay={1300} style={styles.lessonCard}>
        <View style={styles.lessonBadge}><Feather name="play" size={20} color="#FFFFFF" /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lessonEyebrow}>DAY 1</Text>
          <Text style={styles.lessonTitle} numberOfLines={2}>{title}</Text>
        </View>
        <View style={styles.xpChip}><Text style={styles.xpChipText}>+{xp} XP</Text></View>
      </Pop>
    </View>
  );
}

/** Same layout as the lesson reward (SessionCompleteCard): eyebrow, headline, badges, startup stage bar. */
function Complete({ earned, eyebrow }: { earned: number; eyebrow: string }) {
  useEffect(() => { void triggerCelebration(); void playSound('celebration'); }, []);
  const xp = useCountUp(earned, 500);
  const cur = STARTUP_STAGES[0], next = STARTUP_STAGES[1];
  const pct = Math.min(1, earned / (next.xpRequired - cur.xpRequired));
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(bar, { toValue: pct, duration: 800, delay: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [bar, pct]);
  return (
    <View style={[styles.center, { alignItems: 'stretch' }]}>
      <ConfettiBurst show count={26} />
      <Text style={[styles.eyebrow, { alignSelf: 'center' }]}>{eyebrow}</Text>
      <Text style={[styles.heroTitle, { alignSelf: 'center', marginTop: 4 }]}>Lesson complete</Text>
      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <Leo intro="leo-cheer" loop="leo-cheer" size={180} fallback="celebrating" />
      </View>
      <View style={styles.badges}>
        <Pop delay={450} style={{ ...styles.badge, backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder }}>
          <MaterialCommunityIcons name="flask" size={18} color={COLORS.xpBadgeIcon} />
          <Text style={[styles.badgeValue, { color: COLORS.xpBadgeText }]}>+{xp}</Text>
          <Text style={styles.badgeLabel}>XP earned</Text>
        </Pop>
        <Pop delay={650} style={{ ...styles.badge, backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder }}>
          <MaterialCommunityIcons name="fire" size={18} color={COLORS.streak} />
          <Text style={[styles.badgeValue, { color: COLORS.streak }]}>1</Text>
          <Text style={styles.badgeLabel}>day streak</Text>
        </Pop>
        <Pop delay={850} style={{ ...styles.badge, backgroundColor: COLORS.bg1, borderColor: COLORS.border }}>
          <MaterialCommunityIcons name="star-four-points-outline" size={18} color={COLORS.accent} />
          <Text style={styles.badgeValue}>{xp}</Text>
          <Text style={styles.badgeLabel}>total XP</Text>
        </Pop>
      </View>
      <Pop delay={1000} style={styles.stage}>
        <View style={styles.stageHead}>
          <Text style={styles.stageName}>{cur.name}</Text>
          <Text style={styles.stageNote}>{`${Math.max(0, next.xpRequired - earned)} XP to ${next.name}`}</Text>
        </View>
        <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}>
          {barW > 0 && <Animated.View style={[styles.fill, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }] }]} />}
        </View>
      </Pop>
    </View>
  );
}

/** Leo's campfire: logs and an ember, the fire catches, Leo sits down to warm his paws. */
function Streak() {
  const [lit, setLit] = useState(false);
  const leoIn = useRef(new Animated.Value(0)).current;
  const num = useRef(new Animated.Value(0)).current;
  const size = 230;
  useEffect(() => {
    const t = setTimeout(() => setLit(true), 900);
    return () => clearTimeout(t);
  }, []);
  const onLit = () => {
    void triggerHaptic('success');
    Animated.spring(num, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  };
  useEffect(() => {
    if (lit) Animated.timing(leoIn, { toValue: 1, duration: 450, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [lit, leoIn]);
  const fireW = size * 0.5;
  return (
    <View style={styles.center}>
      <Animated.View style={{ alignItems: 'center', opacity: num, transform: [{ scale: num.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
        <View style={[styles.badgePill, styles.streakPill]}>
          <MaterialCommunityIcons name="fire" size={22} color={COLORS.streak} />
          <Text style={styles.streakPillText}>1 day streak</Text>
        </View>
      </Animated.View>
      <View style={{ width: size, height: size + 40, marginTop: 6 }}>
        {/* Leo sits behind the fire; his own little flame is hidden by the big one. */}
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, opacity: leoIn, transform: [{ translateY: leoIn.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
          <Leo loop="leo-flame-loop" size={size} fallback="idle" />
        </Animated.View>
        <View style={{ position: 'absolute', left: (size - fireW) / 2, top: size * 0.66 }}>
          <Campfire width={fireW} lit={lit} onLit={onLit} />
        </View>
      </View>
      <Animated.View style={{ alignItems: 'center', opacity: num }}>
        <Text style={styles.heroTitle}>Your fire is lit</Text>
        <Text style={styles.heroBody}>Every lesson adds a log. Miss a day and it goes out, so come back tomorrow.</Text>
      </Animated.View>
    </View>
  );
}

function Commit({ value, onPick }: { value: number | null; onPick: (d: number) => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.heroTitle}>Can you come back tomorrow?</Text>
      <Text style={styles.heroBody}>Pick a streak goal. Learners with a goal are likelier to stick with it.</Text>
      {/* Leo sits behind the card, so the calendar comes up from behind it. */}
      <View style={styles.commitLeo}><Leo intro="leo-calendar" loop="leo-calendar" size={170} fallback="idle" /></View>
      <View style={styles.commitCard}>
        {STREAK_GOALS.map((g, i) => (
          <Pressable key={g.days} onPress={() => { void triggerHaptic('light'); onPick(g.days); }}
            style={[styles.commitRow, i > 0 && styles.commitDivider, value === g.days && styles.commitRowOn]}>
            <Text style={[styles.commitDays, value === g.days && { color: COLORS.accent }]}>{g.days}-day streak</Text>
            <Text style={[styles.commitLabel, value === g.days && { color: COLORS.accent }]}>{g.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Signup({ skipped }: { skipped: boolean }) {
  return (
    <View style={styles.center}>
      <Bubble tail="down" big text={skipped ? "Let's save your plan." : "Don't lose that streak!"} />
      <View style={{ height: 8 }} />
      <Leo loop="leo-wave-loop" size={190} fallback="waving" />
      <Text style={styles.heroTitle}>Save your progress</Text>
      <Text style={styles.heroBody}>Create a profile so your streak, XP and plan follow you to any device.</Text>
    </View>
  );
}

/* ---------- the flow ---------- */

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [earned, setEarned] = useState(LESSON_XP);
  const [skipped, setSkipped] = useState(false);
  // The industry's Day 1 stack, loaded once industry and goal are known. Its id credits the playful
  // lesson; an industry without a playful lesson plays this one in LessonScreen.
  const [first, setFirst] = useState<FirstLesson | null>(null);
  const firstLoad = useRef<Promise<FirstLesson | null> | null>(null);
  const [step, setStep] = useState<Step>('welcome');
  const [industry, setIndustry] = useState<string | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [streakGoal, setStreakGoal] = useState<number | null>(null);
  // Leo reacts only to a tap: he writes your answer down, or nods at your level.
  const [reaction, setReaction] = useState<LeoClip | null>(null);
  const wipe = useRef(new Animated.Value(0)).current;
  const wipeFade = useRef(new Animated.Value(1)).current;
  const [wiping, setWiping] = useState(false);
  const enter = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!industry || !goal) return;
    let alive = true;
    const load = fetchFirstLesson(industry, goal);
    firstLoad.current = load;
    void load.then(found => { if (alive) setFirst(found); });
    return () => { alive = false; };
  }, [industry, goal]);

  const i = ORDER.indexOf(step);
  const q = QUESTIONS.indexOf(step);
  const marketName = useMemo(() => markets.find(m => m.id === industry)?.name ?? 'Your industry', [industry]);
  // The playful Day 1 for this industry, bundled so it starts at once (AI plays the demo lesson).
  const bundled = useMemo(() => firstLessonFor(industry), [industry]);
  const instant = !!bundled || industry === 'ai';
  const lessonTitle = bundled?.title ?? (industry === 'ai' ? AI_FIRST_LESSON_TITLE : first?.title ?? AI_FIRST_LESSON_TITLE);

  // First-open funnel: every screen a newcomer reaches, in order, before an account exists.
  useEffect(() => {
    trackFunnel('onboarding_step', step, { index: ORDER.indexOf(step), signed_in: !!user });
  }, [step]);
  const lessonKind = bundled ? 'playful' : industry === 'ai' ? 'demo' : first ? 'day1' : 'demo';

  const go = (next: Step) => {
    enter.setValue(0);
    setReaction(null);
    setStep(next);
    Animated.timing(enter, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  // Each answer is kept on the device as it is given; after sign-up the familiarity screen
  // (resume=1) attaches industry, goal and level to the account, as before.
  const next = () => {
    if (step === 'industry' && industry) trackFunnel('onboarding_answer', step, { value: industry });
    if (step === 'goal' && goal) trackFunnel('onboarding_answer', step, { value: goal });
    if (step === 'level' && level) trackFunnel('onboarding_answer', step, { value: level });
    if (step === 'commit' && streakGoal) trackFunnel('onboarding_answer', step, { value: streakGoal });
    if (step === 'industry' && industry) void storage.setIndustry(industry).catch(() => {});
    if (step === 'goal' && goal) void storage.setLearningGoal(goal).catch(() => {});
    if (step === 'level' && level) {
      void storage.setFamiliarity(level as FamiliarityLevel).catch(() => {});
      void storage.setOnboardingComplete(true).catch(() => {});
    }
    if (step === 'ready') return startLesson();
    // The streak goal: Home shows it on the streak badge and the evening reminders use it.
    if (step === 'commit' && streakGoal) void saveStreakGoal(streakGoal, user?.id ?? null);
    if (step === 'signup') return finish();
    go(ORDER[i + 1]);
  };
  const finish = () => {
    if (user) router.replace({ pathname: '/onboarding/familiarity', params: { resume: '1' } } as any);
    else router.push({ pathname: '/auth', params: { mode: 'signup' } } as any);
  };
  const lessonDone = async () => {
    trackFunnel('first_lesson_completed', 'lesson', { kind: 'demo', market: industry });
    const { xp } = await getDemoXP().catch(() => ({ xp: LESSON_XP, market: null }));
    setEarned(xp > 0 ? xp : LESSON_XP);
    go('complete');
  };
  const back = () => {
    if (step === 'complete') return;
    const prev = onboardingBackStep(ORDER, step, skipped);
    if (prev) go(prev); else if (router.canGoBack()) router.back();
  };

  // Clouds sweep up over the screen, the lesson runs underneath, then they clear.
  // A purple curtain fades in, the lesson mounts underneath once Day 1 has loaded (or the demo
  // takes over after a few seconds offline), then the curtain fades away.
  const startLesson = () => {
    setSkipped(false);
    trackFunnel('first_lesson_started', 'ready', { kind: lessonKind, market: industry });
    setWiping(true);
    wipeFade.setValue(0);
    Animated.timing(wipeFade, { toValue: 1, duration: 260, useNativeDriver: true }).start(async () => {
      if (!instant) {
        const wait = new Promise<null>(resolve => setTimeout(() => resolve(null), 4000));
        const found = first ?? (firstLoad.current ? await Promise.race([firstLoad.current, wait]) : null);
        if (found && found !== first) setFirst(found);
      }
      go('lesson');
      setTimeout(() => {
        Animated.timing(wipeFade, { toValue: 0, duration: 320, useNativeDriver: true }).start(() => setWiping(false));
      }, 700);
    });
  };
  const realLessonDone = (xp: number) => {
    trackFunnel('first_lesson_completed', 'lesson', { kind: 'day1', market: industry });
    const banked = Math.max(XP_REWARDS.LESSON_COMPLETE, Math.round(xp));
    if (first && industry) void savePendingLessonCredit({ stackId: first.stackId, marketId: industry, xp: banked });
    setEarned(banked);
    go('complete');
  };
  // The playful lesson counts as the industry's Day 1 once Day 1 has loaded (it almost always has
  // by the end of the lesson): Home credits it after sign-up, so the streak it lights is real.
  // Offline, it falls back to the demo reward, which the account claims the same way as before.
  const playfulLessonDone = async () => {
    trackFunnel('first_lesson_completed', 'lesson', { kind: lessonKind, market: industry });
    const wait = new Promise<null>(resolve => setTimeout(() => resolve(null), 2500));
    const found = first ?? (firstLoad.current ? await Promise.race([firstLoad.current, wait]).catch(() => null) : null);
    if (found && industry) {
      await savePendingLessonCredit({ stackId: found.stackId, marketId: industry, xp: XP_REWARDS.LESSON_COMPLETE });
      await clearDemoXP();
      setEarned(XP_REWARDS.LESSON_COMPLETE);
    } else {
      await Promise.all([saveDemoXP(LESSON_XP), storage.setDemoStatus('completed').catch(() => {})]);
      setEarned(LESSON_XP);
    }
    go('complete');
  };
  // Skip (or leaving the Day 1 lesson) goes straight to sign-up.
  const skipLesson = () => {
    trackFunnel('first_lesson_skipped', 'lesson', { kind: lessonKind, market: industry });
    setSkipped(true);
    go('signup');
  };
  const curtain = wiping ? (
    <Animated.View pointerEvents="none" style={[styles.curtain, { opacity: wipeFade }]}>
      <Leo loop="leo-reading-loop" size={150} fallback="reading" />
      <Text style={styles.curtainEyebrow}>DAY 1</Text>
      <Text style={styles.curtainTitle} numberOfLines={2}>{lessonTitle}</Text>
    </Animated.View>
  ) : null;

  const canContinue =
    step === 'industry' ? !!industry :
    step === 'goal' ? !!goal :
    step === 'level' ? !!level :
    step === 'commit' ? !!streakGoal : true;

  const cta: Record<Step, string> = {
    welcome: 'Get started', industry: 'Continue', goal: 'Continue', level: 'Continue', payoff: "Let's do it",
    widget: 'Sounds good', ready: 'Start lesson', lesson: '', complete: 'Continue', streak: 'Continue',
    commit: 'Commit to my goal', signup: user ? "Let's go" : 'Create a profile',
  };

  const leoLine =
    step === 'industry' ? (industry ? `${marketName}. Great pick!` : 'Which industry do you want to learn?') :
    step === 'goal' ? (goal ? REACTIONS[goal] : 'What brings you here?') :
    `How much do you know about ${marketName}?`;

  // The first lesson runs full screen; Skip goes straight to sign-up.
  if (step === 'lesson') {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg0 }}>
        {bundled ? (
          <FirstLessonPlayer lesson={bundled} onComplete={() => void playfulLessonDone()} onSkip={() => { skipLesson(); }} />
        ) : industry === 'ai' ? (
          <DemoLesson handBack onComplete={() => void playfulLessonDone()} onSkip={() => { skipLesson(); }} />
        ) : first ? (
          <LessonScreen
            lesson={first.lesson}
            marketId={industry ?? undefined}
            stackId={first.stackId}
            confirmExit={false}
            skipSummary
            onExit={() => { skipLesson(); }}
            onFinish={({ xp }) => { realLessonDone(xp); }}
          />
        ) : (
          <DemoLesson handBack onComplete={() => void lessonDone()} onSkip={() => { skipLesson(); }} />
        )}
        {curtain}
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.topBar}>
        {i > 0 && step !== 'complete' ? (
          <Pressable onPress={back} hitSlop={12} accessibilityLabel="Back"><Feather name="arrow-left" size={24} color={COLORS.textMuted} /></Pressable>
        ) : <View style={{ width: 24 }} />}
        {q >= 0 ? <StepBar value={(q + 1) / (QUESTIONS.length + 1)} /> : <View style={{ flex: 1 }} />}
      </View>

      {q >= 0 && (
        <View style={styles.leoRow}>
          <Leo
            intro={step === 'level' ? undefined : 'leo-clipboard-in'}
            loop={step === 'level' ? 'leo-idle-loop' : 'leo-clipboard-hold'}
            key={step === 'level' ? 'plain' : 'notes'}
            size={104}
            fallback="thinking"
            react={reaction}
            onReactEnd={() => setReaction(null)}
          />
          <Bubble key={leoLine} text={leoLine} />
        </View>
      )}

      <Animated.View style={[styles.body, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }]}>
        {step === 'welcome' && <Welcome />}
        {step === 'industry' && <Industry value={industry} onPick={id => { setIndustry(id); setReaction('leo-clipboard-write'); }} />}
        {step === 'goal' && <GoalPick value={goal} onPick={g => { setGoal(g); setReaction('leo-clipboard-write'); }} />}
        {step === 'level' && <LevelPick value={level} onPick={id => { setLevel(id); setReaction('leo-nod'); }} />}
        {step === 'payoff' && <Payoff goal={goal ?? 'curiosity'} market={marketName} />}
        {step === 'widget' && <WidgetPitch />}
        {step === 'ready' && <Ready title={lessonTitle} xp={instant || first ? XP_REWARDS.LESSON_COMPLETE : LESSON_XP} />}
        {step === 'complete' && <Complete earned={earned} eyebrow={earned >= XP_REWARDS.LESSON_COMPLETE ? `DAY 1 · ${marketName.toUpperCase()}` : 'FIRST LESSON'} />}
        {step === 'streak' && <Streak />}
        {step === 'commit' && <Commit value={streakGoal} onPick={setStreakGoal} />}
        {step === 'signup' && <Signup skipped={skipped} />}
      </Animated.View>

      <View style={styles.footer}>
        <Chunky label={cta[step]} onPress={next} disabled={!canContinue} />
        {step === 'welcome' && !user && <Chunky label="I already have an account" tone="plain" onPress={() => router.push('/auth' as any)} />}
      </View>

      {curtain}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 36, zIndex: 3 },

  leoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 8, zIndex: 2 },
  bubble: { backgroundColor: BUBBLE, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, borderWidth: 2, borderColor: BUBBLE_EDGE },
  bubbleLeft: { borderTopLeftRadius: 6 },
  bubbleDown: { maxWidth: 300 },
  bubbleOverlay: { paddingHorizontal: 16, paddingVertical: 13 },
  bubbleText: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: COLORS.textPrimary },
  bubbleTextBig: { fontSize: 19, lineHeight: 25, textAlign: 'center' },
  tailDown: { alignSelf: 'center', width: 16, height: 16, marginTop: -9, backgroundColor: BUBBLE, borderRightWidth: 2, borderBottomWidth: 2, borderColor: BUBBLE_EDGE, transform: [{ rotate: '45deg' }] },

  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 26, lineHeight: 32, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center', marginTop: 18, maxWidth: 330 },
  heroBody: { fontSize: 16, lineHeight: 23, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 310, fontWeight: '500' },

  option: { borderWidth: 2, borderBottomWidth: 4, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.bg2 },
  optionOn: { borderColor: COLORS.accentFill, backgroundColor: PICKED },
  grid: { paddingTop: 4, paddingBottom: 12, gap: 10 },
  gridRow: { flexDirection: 'row', gap: 10 },
  gridCell: { flex: 1 },
  gridNote: { marginBottom: -2, fontSize: 13.5, fontWeight: '600', color: COLORS.textSecondary },
  marketInner: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingVertical: 8, paddingHorizontal: 10 },
  marketArt: { width: 36, height: 36 },
  marketName: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: '800', color: COLORS.textPrimary },
  list: { gap: 10, paddingTop: 6 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
  goalIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  goalArt: { width: 40, height: 40 },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  rowSub: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2, fontWeight: '500' },
  levelBars: { width: 44, height: 44, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4, paddingBottom: 10 },
  levelBar: { width: 7, borderRadius: 3 },

  spark: { position: 'absolute' },
  planCard: { marginTop: 16, alignSelf: 'stretch', borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, borderColor: BUBBLE_EDGE, backgroundColor: isDark ? COLORS.bg2 : '#FBF9FF', padding: 18 },
  planEyebrow: { fontSize: 13, fontWeight: '900', color: COLORS.accent },
  planText: { fontSize: 18, lineHeight: 25, fontWeight: '800', color: COLORS.textPrimary, marginTop: 6 },
  planRow: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  planPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.accentSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  planPillText: { fontSize: 13, fontWeight: '800', color: COLORS.accent },

  widgetStage: { width: 300, height: 300, alignItems: 'center', justifyContent: 'flex-end' },
  phoneWrap: { position: 'absolute', top: 0, left: 30, width: 150, height: 300 },
  phone: { width: 150, height: 305 },
  widgetTile: { position: 'absolute', top: 34, left: 14, width: 122, height: 122, borderRadius: 22, overflow: 'hidden' },
  appDots: { position: 'absolute', top: 170, left: 18, right: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  appDot: { width: 22, height: 22, borderRadius: 6, backgroundColor: isDark ? COLORS.bg2 : '#ECEEF3' },
  widgetLeo: { position: 'absolute', right: -6, bottom: -10 },

  readyRow: { marginTop: 4 },
  lessonCard: { marginTop: 14, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2 },
  lessonBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderColor: LIP },
  lessonEyebrow: { fontSize: 12, fontWeight: '900', color: COLORS.accent, letterSpacing: 0.6 },
  lessonTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  xpChip: { backgroundColor: isDark ? 'rgba(251, 191, 36, 0.16)' : '#FEF3C7', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpChipText: { fontSize: 13, fontWeight: '900', color: isDark ? '#FBBF24' : '#B45309' },



  commitLeo: { marginTop: 10, zIndex: 0 },
  commitCard: { alignSelf: 'stretch', marginTop: -4, zIndex: 1, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2, overflow: 'hidden' },
  commitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
  commitDivider: { borderTopWidth: 2, borderColor: COLORS.border },
  commitRowOn: { backgroundColor: PICKED },
  commitDays: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  commitLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textMuted },


  eyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.accent, letterSpacing: 1.2, marginTop: 14 },
  badgePill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  badgePillText: { fontSize: 13, fontWeight: '900' },
  badges: { flexDirection: 'row', gap: 10 },
  badge: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, gap: 2 },
  badgeValue: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary, fontVariant: ['tabular-nums'], marginTop: 2 },
  badgeLabel: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary },
  stage: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  stageName: { fontSize: 15, fontWeight: '900', color: COLORS.textPrimary },
  stageNote: { fontSize: 12.5, fontWeight: '700', color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },
  streakPill: { backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder, paddingHorizontal: 16, paddingVertical: 8, gap: 6 },
  streakPillText: { fontSize: 20, fontWeight: '900', color: COLORS.streak },

  stepTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: 'hidden' },
  stepFill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },

  footer: { gap: 12, paddingTop: 10 },
  chunkyLip: { borderRadius: 16 },
  chunkyFace: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  chunkyText: { fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
  later: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: COLORS.textMuted, paddingVertical: 6 },

  curtain: { ...StyleSheet.absoluteFillObject, zIndex: 50, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  curtainEyebrow: { marginTop: 14, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, color: 'rgba(255,255,255,0.75)' },
  curtainTitle: { marginTop: 6, fontSize: 24, lineHeight: 30, fontWeight: '900', color: '#FFFFFF', textAlign: 'center' },
  wipe: { position: 'absolute', left: 0, right: 0, top: 0, height: SCREEN_H + 200, zIndex: 50 },
  wipeBand: { width: '100%', height: 90 },
  wipeFill: { flex: 1, backgroundColor: isDark ? '#1E1A33' : '#EEEAFE', alignItems: 'center', paddingTop: SCREEN_H * 0.28 },
  wipeText: { marginTop: 12, fontSize: 16, fontWeight: '800', color: COLORS.accent },
});

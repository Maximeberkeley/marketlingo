/**
 * The proposed first-open flow, as a preview: welcome, three questions, the plan, the widget,
 * the first lesson, the reward, the streak campfire, a streak goal and sign-up, with the
 * Runway Leo clips. It is built from MarketLingo's own pieces (the onboarding step header,
 * Leo's speech bubble above him, the purple button, the XP/streak badges and startup stage
 * bar from the lesson reward, and Leo's campfire for the streak). Nothing is saved; the real
 * flow still runs from onboarding/index. Open /onboarding/preview to try it.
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
import { COLORS, FAMILIARITY_LEVELS, SHADOWS } from '../../lib/constants';
import { markets } from '../../lib/markets';
import { STARTUP_STAGES } from '../../hooks/useUserXP';
import { LeoAnimated } from '../../components/mascot/LeoAnimated';
import { LeoClip } from '../../components/mascot/leoClips';
import { LeoAnim } from '../../components/mascot/LeoCharacter';
import { SpeechBubble } from '../../components/ui/SpeechBubble';
import { OnboardingProgress } from '../../components/onboarding/OnboardingProgress';
import { Campfire } from '../../components/onboarding/Campfire';
import { ConfettiBurst } from '../../components/ui/ConfettiBurst';
import { Pop, useReduceMotion } from '../../components/shop/Motion';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';

const { height: SCREEN_H } = Dimensions.get('window');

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
};

// Same copy as onboarding/goal.
type Goal = 'join_industry' | 'invest' | 'build_startup' | 'curiosity';
const GOALS: { id: Goal; icon: keyof typeof Feather.glyphMap; title: string; subtitle: string; color: string }[] = [
  { id: 'join_industry', icon: 'briefcase', title: 'Join the industry', subtitle: 'Career Move', color: '#3B82F6' },
  { id: 'invest', icon: 'trending-up', title: 'Invest & evaluate', subtitle: 'Investor Lens', color: '#8B5CF6' },
  { id: 'build_startup', icon: 'layers', title: 'Build a startup', subtitle: 'Founder Path', color: '#22C55E' },
  { id: 'curiosity', icon: 'compass', title: 'Pure curiosity', subtitle: 'Explorer Mode', color: '#F59E0B' },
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
const STREAK_GOALS = [
  { days: 7, title: 'One week', note: 'Warm-up' },
  { days: 14, title: 'Two weeks', note: 'Committed' },
  { days: 30, title: 'All 30 days', note: 'The full plan' },
];
const PREVIEW_XP = 20; // sample; the real number comes from the lesson

type Step = 'welcome' | 'industry' | 'goal' | 'level' | 'payoff' | 'widget' | 'ready' | 'complete' | 'streak' | 'commit' | 'signup';
const ORDER: Step[] = ['welcome', 'industry', 'goal', 'level', 'payoff', 'widget', 'ready', 'complete', 'streak', 'commit', 'signup'];
const QUESTIONS: Step[] = ['industry', 'goal', 'level'];

/* ---------- small pieces ---------- */

/** Types `text` out at about 35 characters a second. */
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
  return text.slice(0, n);
}

/** Leo's speech bubble (the app's own), above Leo; the whole line reserves its space before it types. */
function LeoSays({ text }: { text: string }) {
  const shown = useTyped(text);
  return (
    <Pop style={{ alignSelf: 'center' }}>
      <SpeechBubble tail="bottom-center" showLabel style={styles.says}>
        <View>
          <Text style={[styles.saysText, { opacity: 0 }]}>{text}</Text>
          <Text style={[styles.saysText, StyleSheet.absoluteFillObject]}>{shown}</Text>
        </View>
      </SpeechBubble>
    </Pop>
  );
}

/** The app's primary button: purple, soft purple shadow, arrow; squishes a little under the finger. */
function PrimaryButton({ label, onPress, disabled, arrow = true }: { label: string; onPress: () => void; disabled?: boolean; arrow?: boolean }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(s, { toValue: v, friction: 6, tension: 260, useNativeDriver: true }).start();
  return (
    <Pressable disabled={disabled} onPressIn={() => to(0.97)} onPressOut={() => to(1)}
      onPress={() => { void triggerHaptic('medium'); onPress(); }} accessibilityRole="button" accessibilityState={{ disabled }}>
      <Animated.View style={[styles.primary, disabled && styles.primaryOff, { transform: [{ scale: s }] }]}>
        <Text style={[styles.primaryText, disabled && { color: COLORS.textMuted }]}>{label}</Text>
        {arrow && <Feather name="arrow-right" size={20} color={disabled ? COLORS.textMuted : '#FFFFFF'} />}
      </Animated.View>
    </Pressable>
  );
}

/** An answer card: selected is a purple border, a soft purple fill and a check. */
function Choice({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) {
  const s = useRef(new Animated.Value(1)).current;
  const press = () => {
    void triggerHaptic('light');
    Animated.sequence([
      Animated.timing(s, { toValue: 0.97, duration: 90, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
    ]).start();
    onPress();
  };
  return (
    <Pressable onPress={press} accessibilityRole="radio" accessibilityState={{ selected }}>
      <Animated.View style={[styles.choice, selected && styles.choiceOn, { transform: [{ scale: s }] }]}>
        {children}
        {selected && <Pop style={styles.check}><Feather name="check" size={13} color="#FFFFFF" /></Pop>}
      </Animated.View>
    </Pressable>
  );
}

/** Rows fade up one after another. */
function RiseIn({ index, children }: { index: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 80 + index * 55, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index, v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}

/** One Leo that plays `intro` once, then `loop` (the same one-shot clip in both holds its last frame);
 * a `react` clip plays once on top and hands back. */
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
      <LeoSays text="Hi! I'm Leo, your industry coach." />
      <Leo intro="leo-greet" loop="leo-wave-loop" size={200} fallback="waving" />
      <Text style={styles.eyebrow}>MARKETLINGO</Text>
      <Text style={styles.heroTitle}>Learn how an industry really works</Text>
      <Text style={styles.heroBody}>Three quick questions, then your first lesson.</Text>
    </View>
  );
}

function Industry({ value, onPick }: { value: string | null; onPick: (id: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
      {markets.map((m, i) => (
        <View key={m.id} style={styles.gridCell}>
          <RiseIn index={Math.min(i, 8)}>
            <Choice selected={value === m.id} onPress={() => onPick(m.id)}>
              <View style={styles.marketInner}>
                <Image source={MARKET_ART[m.id]} style={styles.marketArt} resizeMode="contain" />
                <Text style={[styles.marketName, value === m.id && { color: COLORS.accent }]} numberOfLines={2}>{m.name}</Text>
              </View>
            </Choice>
          </RiseIn>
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
          <Choice selected={value === g.id} onPress={() => onPick(g.id)}>
            <View style={styles.rowInner}>
              <View style={[styles.rowIcon, { backgroundColor: g.color + '1A' }]}><Feather name={g.icon} size={21} color={g.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{g.title}</Text>
                <Text style={styles.rowSub}>{g.subtitle}</Text>
              </View>
            </View>
          </Choice>
        </RiseIn>
      ))}
    </View>
  );
}

function LevelPick({ value, onPick }: { value: string | null; onPick: (id: string) => void }) {
  return (
    <View style={styles.list}>
      {FAMILIARITY_LEVELS.map((l: { id: string; name: string; description: string }, i: number) => (
        <RiseIn key={l.id} index={i}>
          <Choice selected={value === l.id} onPress={() => onPick(l.id)}>
            <View style={styles.rowInner}>
              <View style={styles.levelBars}>
                {[1, 2, 3].map(b => <View key={b} style={[styles.levelBar, { height: 8 + b * 6, backgroundColor: b <= i + 1 ? COLORS.accentFill : COLORS.accentMedium }]} />)}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{l.name}</Text>
                <Text style={styles.rowSub}>{l.description}</Text>
              </View>
            </View>
          </Choice>
        </RiseIn>
      ))}
    </View>
  );
}

function Payoff({ goal, market }: { goal: Goal; market: string }) {
  return (
    <View style={styles.center}>
      <Leo intro="leo-excited" loop="leo-idle-loop" size={180} fallback="success" />
      <Text style={styles.eyebrow}>{`YOUR PLAN · ${market.toUpperCase()}`}</Text>
      <Pop delay={250} style={styles.planCard}>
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
    Animated.sequence([Animated.delay(900), Animated.spring(drop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true })]).start();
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

function Ready({ market }: { market: string }) {
  return (
    <View style={styles.center}>
      <LeoSays text="Your first lesson is ready." />
      <Leo intro="leo-point" loop="leo-point" size={170} fallback="idle" />
      <Pop delay={1300} style={styles.lessonCard}>
        <View style={styles.lessonBadge}><Feather name="play" size={20} color="#FFFFFF" /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lessonEyebrow}>DAY 1</Text>
          <Text style={styles.lessonTitle}>{market}</Text>
        </View>
        <View style={[styles.badgePill, { backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder }]}>
          <MaterialCommunityIcons name="flask" size={14} color={COLORS.xpBadgeIcon} />
          <Text style={[styles.badgePillText, { color: COLORS.xpBadgeText }]}>+{PREVIEW_XP} XP</Text>
        </View>
      </Pop>
    </View>
  );
}

/** Same layout as the lesson reward (SessionCompleteCard): eyebrow, headline, badges, startup stage bar. */
function Complete({ market }: { market: string }) {
  useEffect(() => { void triggerCelebration(); void playSound('celebration'); }, []);
  const xp = useCountUp(PREVIEW_XP, 500);
  const cur = STARTUP_STAGES[0], next = STARTUP_STAGES[1];
  const pct = Math.min(1, PREVIEW_XP / (next.xpRequired - cur.xpRequired));
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(bar, { toValue: pct, duration: 800, delay: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [bar, pct]);
  return (
    <View style={[styles.center, { alignItems: 'stretch' }]}>
      <ConfettiBurst show count={26} />
      <Text style={[styles.eyebrow, { alignSelf: 'center' }]}>{`DAY 1 · ${market.toUpperCase()}`}</Text>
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
          <Text style={styles.stageNote}>{`${next.xpRequired - PREVIEW_XP} XP to ${next.name}`}</Text>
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
      <Text style={styles.heroTitle}>How long will you keep it going?</Text>
      <Text style={styles.heroBody}>Pick your first streak goal. You can change it later.</Text>
      {/* Leo sits behind the card, so the calendar comes up from behind it. */}
      <View style={{ marginTop: 10, zIndex: 0 }}><Leo intro="leo-calendar" loop="leo-calendar" size={170} fallback="idle" /></View>
      <View style={styles.commitCard}>
        {STREAK_GOALS.map((g, i) => (
          <Pressable key={g.days} onPress={() => { void triggerHaptic('light'); onPick(g.days); }}
            style={[styles.commitRow, i > 0 && styles.commitDivider, value === g.days && styles.commitRowOn]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <MaterialCommunityIcons name="fire" size={20} color={value === g.days ? COLORS.streak : COLORS.textMuted} />
              <Text style={[styles.commitDays, value === g.days && { color: COLORS.accent }]}>{g.title}</Text>
            </View>
            <Text style={[styles.commitLabel, value === g.days && { color: COLORS.accent }]}>{g.note}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Signup() {
  return (
    <View style={styles.center}>
      <LeoSays text="Let's keep your fire going." />
      <Leo loop="leo-wave-loop" size={190} fallback="waving" />
      <Text style={styles.heroTitle}>Save your progress</Text>
      <Text style={styles.heroBody}>Create a profile so your streak, XP and plan follow you to any device.</Text>
    </View>
  );
}

/* ---------- the flow ---------- */

export default function OnboardingPreview() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [industry, setIndustry] = useState<string | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [streakGoal, setStreakGoal] = useState<number | null>(null);
  const [nod, setNod] = useState(false);
  const wipe = useRef(new Animated.Value(0)).current;
  const wipeFade = useRef(new Animated.Value(1)).current;
  const [wiping, setWiping] = useState(false);
  const enter = useRef(new Animated.Value(1)).current;

  const i = ORDER.indexOf(step);
  const q = QUESTIONS.indexOf(step);
  const marketName = useMemo(() => markets.find(m => m.id === industry)?.name ?? 'Your industry', [industry]);

  const go = (next: Step) => {
    enter.setValue(0);
    setStep(next);
    Animated.timing(enter, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const next = () => {
    if (step === 'ready') return startLesson();
    if (step === 'signup') { setIndustry(null); setGoal(null); setLevel(null); setStreakGoal(null); return go('welcome'); }
    go(ORDER[i + 1]);
  };
  const back = () => { if (i > 0) go(ORDER[i - 1]); else if (router.canGoBack()) router.back(); };

  // Clouds sweep up over the screen, the lesson runs underneath, then they clear.
  const startLesson = () => {
    setWiping(true);
    wipe.setValue(0);
    wipeFade.setValue(1);
    Animated.timing(wipe, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => {
      go('complete');
      setTimeout(() => {
        Animated.timing(wipeFade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => setWiping(false));
      }, 1100);
    });
  };

  const canContinue =
    step === 'industry' ? !!industry :
    step === 'goal' ? !!goal :
    step === 'level' ? !!level :
    step === 'commit' ? !!streakGoal : true;

  const cta: Record<Step, string> = {
    welcome: 'Get started', industry: 'Continue', goal: 'Continue', level: 'Continue', payoff: 'Show me',
    widget: 'Sounds good', ready: 'Start lesson', complete: 'Continue', streak: 'Continue',
    commit: 'Set my goal', signup: 'Create a profile',
  };

  const leoLine =
    step === 'industry' ? (industry ? `${marketName}. Great pick!` : 'Which industry do you want to learn?') :
    step === 'goal' ? (goal ? REACTIONS[goal] : 'What brings you here?') :
    `How well do you know ${marketName}?`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.topBar}>
        {i > 0 && step !== 'complete' ? (
          <Pressable onPress={back} hitSlop={12} accessibilityLabel="Back"><Feather name="chevron-left" size={26} color={COLORS.textSecondary} /></Pressable>
        ) : <View style={{ width: 26 }} />}
      </View>

      {q >= 0 && (
        <>
          <View style={{ marginHorizontal: -16, marginTop: -30 }}>
            <OnboardingProgress currentStep={q} totalSteps={3} labels={['Industry', 'Goal', 'Level']} />
          </View>
          <View style={styles.leoHead}>
            <LeoSays key={leoLine} text={leoLine} />
            <Leo
              intro={step === 'level' ? undefined : 'leo-clipboard-in'}
              loop={step === 'level' ? 'leo-idle-loop' : 'leo-clipboard-loop'}
              key={step === 'level' ? 'plain' : 'notes'}
              size={88}
              fallback="thinking"
              react={step === 'level' && nod ? 'leo-nod' : null}
              onReactEnd={() => setNod(false)}
            />
          </View>
        </>
      )}

      <Animated.View style={[styles.body, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
        {step === 'welcome' && <Welcome />}
        {step === 'industry' && <Industry value={industry} onPick={setIndustry} />}
        {step === 'goal' && <GoalPick value={goal} onPick={setGoal} />}
        {step === 'level' && <LevelPick value={level} onPick={id => { setLevel(id); setNod(true); }} />}
        {step === 'payoff' && <Payoff goal={goal ?? 'curiosity'} market={marketName} />}
        {step === 'widget' && <WidgetPitch />}
        {step === 'ready' && <Ready market={marketName} />}
        {step === 'complete' && <Complete market={marketName} />}
        {step === 'streak' && <Streak />}
        {step === 'commit' && <Commit value={streakGoal} onPick={setStreakGoal} />}
        {step === 'signup' && <Signup />}
      </Animated.View>

      <View style={styles.footer}>
        <PrimaryButton label={cta[step]} onPress={next} disabled={!canContinue} />
        {step === 'welcome' && (
          <Pressable style={styles.secondary} onPress={() => router.push('/auth' as any)} accessibilityRole="button">
            <Text style={styles.secondaryText}>I already have an account</Text>
          </Pressable>
        )}
        {step === 'signup' && <Pressable onPress={next}><Text style={styles.later}>Maybe later</Text></Pressable>}
      </View>

      {wiping && (
        <Animated.View pointerEvents="none" style={[styles.wipe, {
          opacity: wipeFade,
          transform: [{ translateY: wipe.interpolate({ inputRange: [0, 1], outputRange: [SCREEN_H + 120, -60] }) }],
        }]}>
          <Image source={ART.clouds} style={styles.wipeBand} resizeMode="cover" />
          <View style={styles.wipeFill}>
            <Leo loop="leo-reading-loop" size={150} fallback="reading" />
            <Text style={styles.wipeText}>Your first lesson plays here</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', height: 34, zIndex: 3 },

  leoHead: { alignItems: 'center', marginBottom: 6 },
  says: { maxWidth: 280, marginBottom: 2, alignSelf: 'center' },
  saysText: { color: COLORS.textPrimary, fontSize: 16, lineHeight: 23, fontWeight: '600' },

  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.accent, letterSpacing: 1.2, marginTop: 14 },
  heroTitle: { fontSize: 28, lineHeight: 34, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center', marginTop: 8, maxWidth: 330 },
  heroBody: { fontSize: 16, lineHeight: 23, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 310, fontWeight: '600' },

  choice: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.bg2, ...SHADOWS.sm },
  choiceOn: { borderColor: COLORS.accentFill, backgroundColor: COLORS.accentSoft },
  check: { position: 'absolute', top: -7, right: -7, width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.bg0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, paddingTop: 8, paddingBottom: 12 },
  gridCell: { width: '50%', padding: 5 },
  marketInner: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingVertical: 8, paddingLeft: 10, paddingRight: 8 },
  marketArt: { width: 36, height: 36 },
  marketName: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: '800', color: COLORS.textPrimary },
  list: { gap: 10, paddingTop: 10 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  rowSub: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600' },
  levelBars: { width: 44, height: 44, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4, paddingBottom: 10 },
  levelBar: { width: 7, borderRadius: 3 },

  planCard: { marginTop: 12, width: '100%', borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg1, padding: 18 },
  planText: { fontSize: 19, lineHeight: 26, fontWeight: '800', color: COLORS.textPrimary },
  planRow: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  planPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.accentSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  planPillText: { fontSize: 13, fontWeight: '800', color: COLORS.accent },

  widgetStage: { width: 300, height: 300, alignItems: 'center', justifyContent: 'flex-end' },
  phoneWrap: { position: 'absolute', top: 0, left: 30, width: 150, height: 300 },
  phone: { width: 150, height: 305 },
  widgetTile: { position: 'absolute', top: 34, left: 14, width: 122, height: 122, borderRadius: 22, overflow: 'hidden' },
  appDots: { position: 'absolute', top: 170, left: 18, right: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  appDot: { width: 22, height: 22, borderRadius: 6, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  widgetLeo: { position: 'absolute', right: -6, bottom: -10 },

  lessonCard: { marginTop: 14, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg2, ...SHADOWS.md },
  lessonBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', ...SHADOWS.accent },
  lessonEyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.accent, letterSpacing: 1.2 },
  lessonTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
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

  commitCard: { width: '100%', marginTop: -4, zIndex: 1, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg2, overflow: 'hidden', ...SHADOWS.md },
  commitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
  commitDivider: { borderTopWidth: 1, borderColor: COLORS.border },
  commitRowOn: { backgroundColor: COLORS.accentSoft },
  commitDays: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  commitLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textMuted },

  footer: { gap: 10, paddingTop: 10 },
  primary: { height: 58, borderRadius: 18, backgroundColor: COLORS.accentFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, ...SHADOWS.accent },
  primaryOff: { backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, shadowOpacity: 0, elevation: 0 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  secondary: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.accentSoft },
  secondaryText: { color: COLORS.accent, fontSize: 15, fontWeight: '800' },
  later: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: COLORS.textMuted, paddingVertical: 6 },

  wipe: { position: 'absolute', left: 0, right: 0, top: 0, height: SCREEN_H + 200, zIndex: 50 },
  wipeBand: { width: '100%', height: 90 },
  wipeFill: { flex: 1, backgroundColor: '#EEEAFE', alignItems: 'center', paddingTop: SCREEN_H * 0.28 },
  wipeText: { marginTop: 12, fontSize: 16, fontWeight: '800', color: COLORS.accent },
});

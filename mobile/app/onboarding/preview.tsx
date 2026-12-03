/**
 * Duolingo-style onboarding, as a preview. It walks the whole new flow with the Runway Leo
 * clips: welcome, three questions, the payoff, the widget, the first lesson, the reward,
 * the streak, a streak goal and sign-up. Nothing is saved; the real flow still runs from
 * onboarding/index. Open /onboarding/preview to try it.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FAMILIARITY_LEVELS } from '../../lib/constants';
import { markets } from '../../lib/markets';
import { LeoAnimated } from '../../components/mascot/LeoAnimated';
import { LeoClip } from '../../components/mascot/leoClips';
import { LeoAnim } from '../../components/mascot/LeoCharacter';
import { ConfettiBurst } from '../../components/ui/ConfettiBurst';
import { Pop, Twinkle, useReduceMotion } from '../../components/shop/Motion';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';

const { height: SCREEN_H } = Dimensions.get('window');
const LIP = '#6D28D9';
const BUBBLE = '#F3EEFE';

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
  flames: [
    require('../../assets/onboarding/flame-0-ember.png'),
    require('../../assets/onboarding/flame-1-small.png'),
    require('../../assets/onboarding/flame-2-medium.png'),
    require('../../assets/onboarding/flame-3-big.png'),
  ],
  glow: require('../../assets/onboarding/flame-glow.png'),
  dotDone: require('../../assets/onboarding/week-dot-done.png'),
  dotEmpty: require('../../assets/onboarding/week-dot-empty.png'),
  phone: require('../../assets/onboarding/phone-frame.png'),
  widget: require('../../assets/onboarding/widget-leo-tile.png'),
  clouds: require('../../assets/onboarding/transition-cloud-band.png'),
  xp: require('../../assets/onboarding/badge-xp.png'),
  accuracy: require('../../assets/onboarding/badge-accuracy.png'),
  time: require('../../assets/onboarding/badge-time.png'),
  sparkle: require('../../assets/onboarding/sparkle-gold.png'),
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
  { days: 7, label: 'Good start' },
  { days: 14, label: 'Serious' },
  { days: 30, label: 'Unstoppable' },
];

type Step = 'welcome' | 'industry' | 'goal' | 'level' | 'payoff' | 'widget' | 'ready' | 'complete' | 'streak' | 'commit' | 'signup';
const ORDER: Step[] = ['welcome', 'industry', 'goal', 'level', 'payoff', 'widget', 'ready', 'complete', 'streak', 'commit', 'signup'];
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
  const face = disabled ? '#E5E7EB' : tone === 'accent' ? COLORS.accentFill : COLORS.bg2;
  const lip = disabled ? '#D1D5DB' : tone === 'accent' ? LIP : COLORS.border;
  return (
    <Pressable onPress={disabled ? undefined : () => { void triggerHaptic('medium'); onPress(); }} accessibilityRole="button" accessibilityState={{ disabled }}>
      {({ pressed }) => (
        <View style={[styles.chunkyLip, { backgroundColor: lip, paddingBottom: pressed && !disabled ? 0 : 4, marginTop: pressed && !disabled ? 4 : 0 }]}>
          <View style={[styles.chunkyFace, { backgroundColor: face }, tone === 'plain' && { borderWidth: 2, borderColor: COLORS.border }]}>
            <Text style={[styles.chunkyText, { color: disabled ? '#9CA3AF' : tone === 'accent' ? '#FFFFFF' : COLORS.accent }]}>{label}</Text>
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

function ProgressBar({ value }: { value: number }) {
  const w = useRef(new Animated.Value(value)).current;
  const shine = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    shine.setValue(0);
    Animated.sequence([
      Animated.timing(w, { toValue: value, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(shine, { toValue: 1, duration: 500, useNativeDriver: false }),
    ]).start();
  }, [value, w, shine]);
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}>
        <View style={styles.fillHighlight} />
        <Animated.View style={[styles.shine, { left: shine.interpolate({ inputRange: [0, 1], outputRange: ['-30%', '110%'] }) }]} />
      </Animated.View>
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

function CountUp({ to, prefix = '', suffix = '', delay = 0, style }: { to: number; prefix?: string; suffix?: string; delay?: number; style?: any }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = Date.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / 700));
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return <Text style={style}>{prefix}{n}{suffix}</Text>;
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
    <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
      {markets.map((m, i) => (
        <View key={m.id} style={styles.gridCell}>
          <RiseIn index={Math.min(i, 8)}>
            <OptionRow selected={value === m.id} onPress={() => onPick(m.id)}>
              <View style={styles.marketInner}>
                <Image source={MARKET_ART[m.id]} style={styles.marketArt} resizeMode="contain" />
                <Text style={[styles.marketName, value === m.id && { color: COLORS.accent }]} numberOfLines={2}>{m.name}</Text>
              </View>
            </OptionRow>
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
          <OptionRow selected={value === g.id} onPress={() => onPick(g.id)}>
            <View style={styles.rowInner}>
              <View style={[styles.rowIcon, { backgroundColor: g.color + '1A' }]}><Feather name={g.icon} size={22} color={g.color} /></View>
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

function Ready({ market }: { market: string }) {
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
          <Text style={styles.lessonTitle}>{market}</Text>
        </View>
        <View style={styles.xpChip}><Text style={styles.xpChipText}>+20 XP</Text></View>
      </Pop>
    </View>
  );
}

function Complete() {
  useEffect(() => { void triggerCelebration(); void playSound('celebration'); }, []);
  const tiles = [
    { img: ART.xp, label: 'Total XP', to: 20, prefix: '+', suffix: '', color: '#F59E0B' },
    { img: ART.accuracy, label: 'Accuracy', to: 90, prefix: '', suffix: '%', color: '#22C55E' },
    { img: ART.time, label: 'Minutes', to: 4, prefix: '', suffix: '', color: COLORS.accentFill },
  ];
  return (
    <View style={styles.center}>
      <ConfettiBurst show count={28} />
      <Leo intro="leo-cheer" loop="leo-cheer" size={200} fallback="celebrating" />
      <Text style={[styles.heroTitle, { color: '#F59E0B' }]}>Lesson complete!</Text>
      <View style={styles.tiles}>
        {tiles.map((t, i) => (
          <Pop key={t.label} delay={500 + i * 220} style={{ ...styles.tile, borderColor: t.color }}>
            <View style={[styles.tileHead, { backgroundColor: t.color }]}><Text style={styles.tileHeadText}>{t.label}</Text></View>
            <View style={styles.tileBody}>
              <Image source={t.img} style={styles.tileIcon} />
              <CountUp to={t.to} prefix={t.prefix} suffix={t.suffix} delay={600 + i * 220} style={[styles.tileValue, { color: t.color }]} />
            </View>
          </Pop>
        ))}
      </View>
    </View>
  );
}

function Streak() {
  const [stage, setStage] = useState(0);
  const glow = useRef(new Animated.Value(0.6)).current;
  const num = useRef(new Animated.Value(0)).current;
  const today = new Date().getDay();
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  useEffect(() => {
    const timers = [1, 2, 3].map(s => setTimeout(() => setStage(s), 500 + s * 200));
    Animated.sequence([
      Animated.delay(600),
      Animated.timing(glow, { toValue: 1.15, duration: 400, useNativeDriver: true }),
      Animated.spring(glow, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    Animated.sequence([Animated.delay(1300), Animated.spring(num, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true })]).start(() => {
      void triggerHaptic('success');
    });
    return () => timers.forEach(clearTimeout);
  }, [glow, num]);
  return (
    <View style={styles.center}>
      <View style={styles.flameStage}>
        <Animated.Image source={ART.glow} style={[styles.flameGlow, { transform: [{ scale: glow }] }]} />
        <Image source={ART.flames[stage]} style={styles.flame} resizeMode="contain" />
      </View>
      <Animated.Text style={[styles.streakNum, { opacity: num, transform: [{ scale: num.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>1</Animated.Text>
      <Text style={styles.streakLabel}>day streak</Text>
      <View style={styles.week}>
        {days.map((d, i) => (
          <View key={i} style={styles.weekDay}>
            <Text style={[styles.weekLetter, i === today && { color: COLORS.streak }]}>{d}</Text>
            {i === today
              ? <Pop delay={1600}><Image source={ART.dotDone} style={styles.weekDot} /></Pop>
              : <Image source={ART.dotEmpty} style={styles.weekDot} />}
          </View>
        ))}
      </View>
      <View style={styles.streakLeoRow}>
        <Leo loop="leo-flame-loop" size={120} fallback="idle" />
        <Bubble text="Keep it warm. One lesson a day keeps it lit." />
      </View>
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

function Signup() {
  return (
    <View style={styles.center}>
      <Bubble tail="down" big text="Don't lose that streak!" />
      <View style={{ height: 8 }} />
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
    welcome: 'Get started', industry: 'Continue', goal: 'Continue', level: 'Continue', payoff: "Let's do it",
    widget: 'Sounds good', ready: 'Start lesson', complete: 'Continue', streak: 'Continue',
    commit: 'Commit to my goal', signup: 'Create a profile',
  };

  const leoLine =
    step === 'industry' ? (industry ? `${marketName}. Great pick!` : 'Which industry do you want to learn?') :
    step === 'goal' ? (goal ? REACTIONS[goal] : 'What brings you here?') :
    `How much do you know about ${marketName}?`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.topBar}>
        {i > 0 && step !== 'complete' ? (
          <Pressable onPress={back} hitSlop={12} accessibilityLabel="Back"><Feather name="arrow-left" size={24} color={COLORS.textMuted} /></Pressable>
        ) : <View style={{ width: 24 }} />}
        {q >= 0 ? <ProgressBar value={(q + 1) / (QUESTIONS.length + 1)} /> : <View style={{ flex: 1 }} />}
      </View>

      {q >= 0 && (
        <View style={styles.leoRow}>
          <Leo
            intro={step === 'level' ? undefined : 'leo-clipboard-in'}
            loop={step === 'level' ? 'leo-idle-loop' : 'leo-clipboard-loop'}
            key={step === 'level' ? 'plain' : 'notes'}
            size={104}
            fallback="thinking"
            react={step === 'level' && nod ? 'leo-nod' : null}
            onReactEnd={() => setNod(false)}
          />
          <Bubble key={leoLine} text={leoLine} />
        </View>
      )}

      <Animated.View style={[styles.body, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }]}>
        {step === 'welcome' && <Welcome />}
        {step === 'industry' && <Industry value={industry} onPick={setIndustry} />}
        {step === 'goal' && <GoalPick value={goal} onPick={setGoal} />}
        {step === 'level' && <LevelPick value={level} onPick={id => { setLevel(id); setNod(true); }} />}
        {step === 'payoff' && <Payoff goal={goal ?? 'curiosity'} market={marketName} />}
        {step === 'widget' && <WidgetPitch />}
        {step === 'ready' && <Ready market={marketName} />}
        {step === 'complete' && <Complete />}
        {step === 'streak' && <Streak />}
        {step === 'commit' && <Commit value={streakGoal} onPick={setStreakGoal} />}
        {step === 'signup' && <Signup />}
      </Animated.View>

      <View style={styles.footer}>
        <Chunky label={cta[step]} onPress={next} disabled={!canContinue} />
        {step === 'welcome' && <Chunky label="I already have an account" tone="plain" onPress={() => router.push('/auth' as any)} />}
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
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 36 },
  track: { flex: 1, height: 16, borderRadius: 8, backgroundColor: '#ECEEF3', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8, backgroundColor: COLORS.accentFill, overflow: 'hidden' },
  fillHighlight: { position: 'absolute', top: 3, left: 8, right: 8, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  shine: { position: 'absolute', top: 0, bottom: 0, width: '25%', backgroundColor: 'rgba(255,255,255,0.45)', transform: [{ skewX: '-20deg' }] },

  leoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 8, zIndex: 2 },
  bubble: { backgroundColor: BUBBLE, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, borderWidth: 2, borderColor: '#E4DAFD' },
  bubbleLeft: { borderTopLeftRadius: 6 },
  bubbleDown: { maxWidth: 300 },
  bubbleOverlay: { paddingHorizontal: 16, paddingVertical: 13 },
  bubbleText: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: COLORS.textPrimary },
  bubbleTextBig: { fontSize: 19, lineHeight: 25, textAlign: 'center' },
  tailDown: { alignSelf: 'center', width: 16, height: 16, marginTop: -9, backgroundColor: BUBBLE, borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#E4DAFD', transform: [{ rotate: '45deg' }] },

  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 26, lineHeight: 32, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center', marginTop: 18, maxWidth: 330 },
  heroBody: { fontSize: 16, lineHeight: 23, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 310, fontWeight: '500' },

  option: { borderWidth: 2, borderBottomWidth: 4, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.bg2 },
  optionOn: { borderColor: COLORS.accentFill, backgroundColor: '#F5F1FF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, paddingTop: 4, paddingBottom: 12 },
  gridCell: { width: '50%', padding: 5 },
  marketInner: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingVertical: 8, paddingHorizontal: 10 },
  marketArt: { width: 36, height: 36 },
  marketName: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: '800', color: COLORS.textPrimary },
  list: { gap: 10, paddingTop: 6 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  rowSub: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2, fontWeight: '500' },
  levelBars: { width: 44, height: 44, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4, paddingBottom: 10 },
  levelBar: { width: 7, borderRadius: 3 },

  spark: { position: 'absolute' },
  planCard: { marginTop: 16, width: '100%', borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, borderColor: '#E4DAFD', backgroundColor: '#FBF9FF', padding: 18 },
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
  appDot: { width: 22, height: 22, borderRadius: 6, backgroundColor: '#ECEEF3' },
  widgetLeo: { position: 'absolute', right: -6, bottom: -10 },

  readyRow: { marginTop: 4 },
  lessonCard: { marginTop: 14, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2 },
  lessonBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderColor: LIP },
  lessonEyebrow: { fontSize: 12, fontWeight: '900', color: COLORS.accent, letterSpacing: 0.6 },
  lessonTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  xpChip: { backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpChipText: { fontSize: 13, fontWeight: '900', color: '#B45309' },

  tiles: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  tile: { flex: 1, borderWidth: 2, borderRadius: 16, overflow: 'hidden', backgroundColor: COLORS.bg2 },
  tileHead: { paddingVertical: 5, alignItems: 'center' },
  tileHeadText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },
  tileBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  tileIcon: { width: 24, height: 25 },
  tileValue: { fontSize: 20, fontWeight: '900' },

  flameStage: { width: 160, height: 170, alignItems: 'center', justifyContent: 'center' },
  flameGlow: { position: 'absolute', width: 220, height: 220 },
  flame: { width: 110, height: 143 },
  streakNum: { fontSize: 64, lineHeight: 70, fontWeight: '900', color: COLORS.streak, marginTop: -4 },
  streakLabel: { fontSize: 20, fontWeight: '800', color: COLORS.streak },
  week: { flexDirection: 'row', gap: 8, marginTop: 18, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: COLORS.border },
  weekDay: { alignItems: 'center', gap: 6 },
  weekLetter: { fontSize: 13, fontWeight: '800', color: COLORS.textMuted },
  weekDot: { width: 30, height: 30 },
  streakLeoRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14, width: '100%' },

  commitLeo: { marginTop: 10, zIndex: 0 },
  commitCard: { width: '100%', marginTop: -4, zIndex: 1, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2, overflow: 'hidden' },
  commitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
  commitDivider: { borderTopWidth: 2, borderColor: COLORS.border },
  commitRowOn: { backgroundColor: '#F5F1FF' },
  commitDays: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  commitLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textMuted },

  footer: { gap: 12, paddingTop: 10 },
  chunkyLip: { borderRadius: 16 },
  chunkyFace: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  chunkyText: { fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
  later: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: COLORS.textMuted, paddingVertical: 6 },

  wipe: { position: 'absolute', left: 0, right: 0, top: 0, height: SCREEN_H + 200, zIndex: 50 },
  wipeBand: { width: '100%', height: 90 },
  wipeFill: { flex: 1, backgroundColor: '#EEEAFE', alignItems: 'center', paddingTop: SCREEN_H * 0.28 },
  wipeText: { marginTop: 12, fontSize: 16, fontWeight: '800', color: COLORS.accent },
});

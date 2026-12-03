import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FAMILIARITY_LEVELS, SHADOWS } from "../../lib/constants";
import { markets } from "../../lib/markets";
import { STARTUP_STAGES } from "../../hooks/useUserXP";
import { LeoAnimated } from "../../components/mascot/LeoAnimated";
import { SpeechBubble } from "../../components/ui/SpeechBubble";
import { OnboardingProgress } from "../../components/onboarding/OnboardingProgress";
import { Campfire } from "../../components/onboarding/Campfire";
import { ConfettiBurst } from "../../components/ui/ConfettiBurst";
import { Pop, useReduceMotion } from "../../components/shop/Motion";
import { triggerCelebration, triggerHaptic } from "../../lib/haptics";
import { playSound } from "../../lib/sounds";
const { height: SCREEN_H } = Dimensions.get("window");
const MARKET_ART = {
  aerospace: require("../../assets/illustrations/aerospace.png"),
  ai: require("../../assets/illustrations/ai.png"),
  biotech: require("../../assets/illustrations/biotech.png"),
  cleanenergy: require("../../assets/illustrations/cleanenergy.png"),
  fintech: require("../../assets/illustrations/fintech.png"),
  ev: require("../../assets/illustrations/ev.png"),
  cybersecurity: require("../../assets/illustrations/cybersecurity.png"),
  robotics: require("../../assets/illustrations/robotics.png"),
  spacetech: require("../../assets/illustrations/spacetech.png"),
  healthtech: require("../../assets/illustrations/healthtech.png"),
  web3: require("../../assets/illustrations/web3.png"),
  agtech: require("../../assets/illustrations/agtech.png"),
  logistics: require("../../assets/illustrations/logistics.png"),
  climatetech: require("../../assets/illustrations/climatetech.png"),
  neuroscience: require("../../assets/illustrations/neuroscience.png")
};
const ART = {
  phone: require("../../assets/onboarding/phone-frame.png"),
  widget: require("../../assets/onboarding/widget-leo-tile.png"),
  clouds: require("../../assets/onboarding/transition-cloud-band.png")
};
const GOALS = [
  { id: "join_industry", icon: "briefcase", title: "Join the industry", subtitle: "Career Move", color: "#3B82F6" },
  { id: "invest", icon: "trending-up", title: "Invest & evaluate", subtitle: "Investor Lens", color: "#8B5CF6" },
  { id: "build_startup", icon: "layers", title: "Build a startup", subtitle: "Founder Path", color: "#22C55E" },
  { id: "curiosity", icon: "compass", title: "Pure curiosity", subtitle: "Explorer Mode", color: "#F59E0B" }
];
const REACTIONS = {
  join_industry: "I'll prep you for the interview.",
  invest: "Let's sharpen your investment thesis.",
  build_startup: "We'll find a gap worth solving.",
  curiosity: "Good choice. Let's explore."
};
const DESTINATIONS = {
  join_industry: "In 30 days you\u2019ll hold your own in an interview with someone who works in this industry.",
  invest: "In 30 days you\u2019ll read a company in this industry and say what it\u2019s actually worth watching for.",
  build_startup: "In 30 days you\u2019ll be able to name a real gap in this industry and defend why it\u2019s open.",
  curiosity: "In 30 days you\u2019ll be the person at the table who explains how this industry really works."
};
const STREAK_GOALS = [
  { days: 7, title: "One week", note: "Warm-up" },
  { days: 14, title: "Two weeks", note: "Committed" },
  { days: 30, title: "All 30 days", note: "The full plan" }
];
const PREVIEW_XP = 20;
const ORDER = ["welcome", "industry", "goal", "level", "payoff", "widget", "ready", "complete", "streak", "commit", "signup"];
const QUESTIONS = ["industry", "goal", "level"];
function useTyped(text) {
  const reduce = useReduceMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) {
      setN(text.length);
      return;
    }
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
function LeoSays({ text }) {
  const shown = useTyped(text);
  return /* @__PURE__ */ React.createElement(Pop, { style: { alignSelf: "center" } }, /* @__PURE__ */ React.createElement(SpeechBubble, { tail: "bottom-center", showLabel: true, style: styles.says }, /* @__PURE__ */ React.createElement(View, null, /* @__PURE__ */ React.createElement(Text, { style: [styles.saysText, { opacity: 0 }] }, text), /* @__PURE__ */ React.createElement(Text, { style: [styles.saysText, StyleSheet.absoluteFillObject] }, shown))));
}
function PrimaryButton({ label, onPress, disabled, arrow = true }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(s, { toValue: v, friction: 6, tension: 260, useNativeDriver: true }).start();
  return /* @__PURE__ */ React.createElement(
    Pressable,
    {
      disabled,
      onPressIn: () => to(0.97),
      onPressOut: () => to(1),
      onPress: () => {
        void triggerHaptic("medium");
        onPress();
      },
      accessibilityRole: "button",
      accessibilityState: { disabled }
    },
    /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.primary, disabled && styles.primaryOff, { transform: [{ scale: s }] }] }, /* @__PURE__ */ React.createElement(Text, { style: [styles.primaryText, disabled && { color: COLORS.textMuted }] }, label), arrow && /* @__PURE__ */ React.createElement(Feather, { name: "arrow-right", size: 20, color: disabled ? COLORS.textMuted : "#FFFFFF" }))
  );
}
function Choice({ selected, onPress, children }) {
  const s = useRef(new Animated.Value(1)).current;
  const press = () => {
    void triggerHaptic("light");
    Animated.sequence([
      Animated.timing(s, { toValue: 0.97, duration: 90, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true })
    ]).start();
    onPress();
  };
  return /* @__PURE__ */ React.createElement(Pressable, { onPress: press, accessibilityRole: "radio", accessibilityState: { selected } }, /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.choice, selected && styles.choiceOn, { transform: [{ scale: s }] }] }, children, selected && /* @__PURE__ */ React.createElement(Pop, { style: styles.check }, /* @__PURE__ */ React.createElement(Feather, { name: "check", size: 13, color: "#FFFFFF" }))));
}
function RiseIn({ index, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 80 + index * 55, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index, v]);
  return /* @__PURE__ */ React.createElement(Animated.View, { style: { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] } }, children);
}
function Leo({ intro, loop, size, fallback, react, onReactEnd }) {
  const [introDone, setIntroDone] = useState(!intro);
  const clip = react ?? (introDone ? loop : intro);
  return /* @__PURE__ */ React.createElement(
    LeoAnimated,
    {
      clip,
      size,
      fallback,
      onEnd: () => {
        if (react) onReactEnd?.();
        else if (!introDone) setIntroDone(true);
      }
    }
  );
}
function useCountUp(to, delay) {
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
function Welcome() {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(LeoSays, { text: "Hi! I'm Leo, your industry coach." }), /* @__PURE__ */ React.createElement(Leo, { intro: "leo-greet", loop: "leo-wave-loop", size: 200, fallback: "waving" }), /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, "MARKETLINGO"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Learn how an industry really works"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Three quick questions, then your first lesson."));
}
function Industry({ value, onPick }) {
  return /* @__PURE__ */ React.createElement(ScrollView, { contentContainerStyle: styles.grid, showsVerticalScrollIndicator: false }, markets.map((m, i) => /* @__PURE__ */ React.createElement(View, { key: m.id, style: styles.gridCell }, /* @__PURE__ */ React.createElement(RiseIn, { index: Math.min(i, 8) }, /* @__PURE__ */ React.createElement(Choice, { selected: value === m.id, onPress: () => onPick(m.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.marketInner }, /* @__PURE__ */ React.createElement(Image, { source: MARKET_ART[m.id], style: styles.marketArt, resizeMode: "contain" }), /* @__PURE__ */ React.createElement(Text, { style: [styles.marketName, value === m.id && { color: COLORS.accent }], numberOfLines: 2 }, m.name)))))));
}
function GoalPick({ value, onPick }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.list }, GOALS.map((g, i) => /* @__PURE__ */ React.createElement(RiseIn, { key: g.id, index: i }, /* @__PURE__ */ React.createElement(Choice, { selected: value === g.id, onPress: () => onPick(g.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.rowInner }, /* @__PURE__ */ React.createElement(View, { style: [styles.rowIcon, { backgroundColor: g.color + "1A" }] }, /* @__PURE__ */ React.createElement(Feather, { name: g.icon, size: 21, color: g.color })), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.rowTitle }, g.title), /* @__PURE__ */ React.createElement(Text, { style: styles.rowSub }, g.subtitle)))))));
}
function LevelPick({ value, onPick }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.list }, FAMILIARITY_LEVELS.map((l, i) => /* @__PURE__ */ React.createElement(RiseIn, { key: l.id, index: i }, /* @__PURE__ */ React.createElement(Choice, { selected: value === l.id, onPress: () => onPick(l.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.rowInner }, /* @__PURE__ */ React.createElement(View, { style: styles.levelBars }, [1, 2, 3].map((b) => /* @__PURE__ */ React.createElement(View, { key: b, style: [styles.levelBar, { height: 8 + b * 6, backgroundColor: b <= i + 1 ? COLORS.accentFill : COLORS.accentMedium }] }))), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.rowTitle }, l.name), /* @__PURE__ */ React.createElement(Text, { style: styles.rowSub }, l.description)))))));
}
function Payoff({ goal, market }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-excited", loop: "leo-idle-loop", size: 180, fallback: "success" }), /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, `YOUR PLAN \xB7 ${market.toUpperCase()}`), /* @__PURE__ */ React.createElement(Pop, { delay: 250, style: styles.planCard }, /* @__PURE__ */ React.createElement(Text, { style: styles.planText }, DESTINATIONS[goal]), /* @__PURE__ */ React.createElement(View, { style: styles.planRow }, /* @__PURE__ */ React.createElement(View, { style: styles.planPill }, /* @__PURE__ */ React.createElement(Feather, { name: "calendar", size: 14, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.planPillText }, "30 days")), /* @__PURE__ */ React.createElement(View, { style: styles.planPill }, /* @__PURE__ */ React.createElement(Feather, { name: "sun", size: 14, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.planPillText }, "One lesson a day")))));
}
function WidgetPitch() {
  const drop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([Animated.delay(900), Animated.spring(drop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true })]).start();
  }, [drop]);
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(View, { style: styles.widgetStage }, /* @__PURE__ */ React.createElement(View, { style: styles.phoneWrap }, /* @__PURE__ */ React.createElement(Image, { source: ART.phone, style: styles.phone, resizeMode: "contain" }), /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.widgetTile, {
    opacity: drop,
    transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }]
  }] }, /* @__PURE__ */ React.createElement(Image, { source: ART.widget, style: { width: "100%", height: "100%" } })), /* @__PURE__ */ React.createElement(View, { style: styles.appDots }, Array.from({ length: 8 }, (_, i) => /* @__PURE__ */ React.createElement(View, { key: i, style: styles.appDot })))), /* @__PURE__ */ React.createElement(View, { style: styles.widgetLeo }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-phone-peek", loop: "leo-phone-peek", size: 150, fallback: "idle" }))), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "I'll cheer you on from your home screen"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Add the Leo widget to see your streak and today's lesson at a glance."));
}
function Ready({ market }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(LeoSays, { text: "Your first lesson is ready." }), /* @__PURE__ */ React.createElement(Leo, { intro: "leo-point", loop: "leo-point", size: 170, fallback: "idle" }), /* @__PURE__ */ React.createElement(Pop, { delay: 1300, style: styles.lessonCard }, /* @__PURE__ */ React.createElement(View, { style: styles.lessonBadge }, /* @__PURE__ */ React.createElement(Feather, { name: "play", size: 20, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.lessonEyebrow }, "DAY 1"), /* @__PURE__ */ React.createElement(Text, { style: styles.lessonTitle }, market)), /* @__PURE__ */ React.createElement(View, { style: [styles.badgePill, { backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder }] }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "flask", size: 14, color: COLORS.xpBadgeIcon }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgePillText, { color: COLORS.xpBadgeText }] }, "+", PREVIEW_XP, " XP"))));
}
function Complete({ market }) {
  useEffect(() => {
    void triggerCelebration();
    void playSound("celebration");
  }, []);
  const xp = useCountUp(PREVIEW_XP, 500);
  const cur = STARTUP_STAGES[0], next = STARTUP_STAGES[1];
  const pct = Math.min(1, PREVIEW_XP / (next.xpRequired - cur.xpRequired));
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(bar, { toValue: pct, duration: 800, delay: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [bar, pct]);
  return /* @__PURE__ */ React.createElement(View, { style: [styles.center, { alignItems: "stretch" }] }, /* @__PURE__ */ React.createElement(ConfettiBurst, { show: true, count: 26 }), /* @__PURE__ */ React.createElement(Text, { style: [styles.eyebrow, { alignSelf: "center" }] }, `DAY 1 \xB7 ${market.toUpperCase()}`), /* @__PURE__ */ React.createElement(Text, { style: [styles.heroTitle, { alignSelf: "center", marginTop: 4 }] }, "Lesson complete"), /* @__PURE__ */ React.createElement(View, { style: { alignItems: "center", marginVertical: 6 } }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-cheer", loop: "leo-cheer", size: 180, fallback: "celebrating" })), /* @__PURE__ */ React.createElement(View, { style: styles.badges }, /* @__PURE__ */ React.createElement(Pop, { delay: 450, style: { ...styles.badge, backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "flask", size: 18, color: COLORS.xpBadgeIcon }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.xpBadgeText }] }, "+", xp), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "XP earned")), /* @__PURE__ */ React.createElement(Pop, { delay: 650, style: { ...styles.badge, backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 18, color: COLORS.streak }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.streak }] }, "1"), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "day streak")), /* @__PURE__ */ React.createElement(Pop, { delay: 850, style: { ...styles.badge, backgroundColor: COLORS.bg1, borderColor: COLORS.border } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "star-four-points-outline", size: 18, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeValue }, xp), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "total XP"))), /* @__PURE__ */ React.createElement(Pop, { delay: 1e3, style: styles.stage }, /* @__PURE__ */ React.createElement(View, { style: styles.stageHead }, /* @__PURE__ */ React.createElement(Text, { style: styles.stageName }, cur.name), /* @__PURE__ */ React.createElement(Text, { style: styles.stageNote }, `${next.xpRequired - PREVIEW_XP} XP to ${next.name}`)), /* @__PURE__ */ React.createElement(View, { style: styles.track, onLayout: (e) => setBarW(e.nativeEvent.layout.width) }, barW > 0 && /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.fill, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }] }] }))));
}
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
    void triggerHaptic("success");
    Animated.spring(num, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  };
  useEffect(() => {
    if (lit) Animated.timing(leoIn, { toValue: 1, duration: 450, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [lit, leoIn]);
  const fireW = size * 0.5;
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Animated.View, { style: { alignItems: "center", opacity: num, transform: [{ scale: num.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] } }, /* @__PURE__ */ React.createElement(View, { style: [styles.badgePill, styles.streakPill] }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 22, color: COLORS.streak }), /* @__PURE__ */ React.createElement(Text, { style: styles.streakPillText }, "1 day streak"))), /* @__PURE__ */ React.createElement(View, { style: { width: size, height: size + 40, marginTop: 6 } }, /* @__PURE__ */ React.createElement(Animated.View, { style: { position: "absolute", top: 0, left: 0, opacity: leoIn, transform: [{ translateY: leoIn.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] } }, /* @__PURE__ */ React.createElement(Leo, { loop: "leo-flame-loop", size, fallback: "idle" })), /* @__PURE__ */ React.createElement(View, { style: { position: "absolute", left: (size - fireW) / 2, top: size * 0.66 } }, /* @__PURE__ */ React.createElement(Campfire, { width: fireW, lit, onLit }))), /* @__PURE__ */ React.createElement(Animated.View, { style: { alignItems: "center", opacity: num } }, /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Your fire is lit"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Every lesson adds a log. Miss a day and it goes out, so come back tomorrow.")));
}
function Commit({ value, onPick }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "How long will you keep it going?"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Pick your first streak goal. You can change it later."), /* @__PURE__ */ React.createElement(View, { style: { marginTop: 10, zIndex: 0 } }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-calendar", loop: "leo-calendar", size: 170, fallback: "idle" })), /* @__PURE__ */ React.createElement(View, { style: styles.commitCard }, STREAK_GOALS.map((g, i) => /* @__PURE__ */ React.createElement(
    Pressable,
    {
      key: g.days,
      onPress: () => {
        void triggerHaptic("light");
        onPick(g.days);
      },
      style: [styles.commitRow, i > 0 && styles.commitDivider, value === g.days && styles.commitRowOn]
    },
    /* @__PURE__ */ React.createElement(View, { style: { flexDirection: "row", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 20, color: value === g.days ? COLORS.streak : COLORS.textMuted }), /* @__PURE__ */ React.createElement(Text, { style: [styles.commitDays, value === g.days && { color: COLORS.accent }] }, g.title)),
    /* @__PURE__ */ React.createElement(Text, { style: [styles.commitLabel, value === g.days && { color: COLORS.accent }] }, g.note)
  ))));
}
function Signup() {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(LeoSays, { text: "Let's keep your fire going." }), /* @__PURE__ */ React.createElement(Leo, { loop: "leo-wave-loop", size: 190, fallback: "waving" }), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Save your progress"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Create a profile so your streak, XP and plan follow you to any device."));
}
function OnboardingPreview() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState("welcome");
  const [industry, setIndustry] = useState(null);
  const [goal, setGoal] = useState(null);
  const [level, setLevel] = useState(null);
  const [streakGoal, setStreakGoal] = useState(null);
  const [nod, setNod] = useState(false);
  const wipe = useRef(new Animated.Value(0)).current;
  const wipeFade = useRef(new Animated.Value(1)).current;
  const [wiping, setWiping] = useState(false);
  const enter = useRef(new Animated.Value(1)).current;
  const i = ORDER.indexOf(step);
  const q = QUESTIONS.indexOf(step);
  const marketName = useMemo(() => markets.find((m) => m.id === industry)?.name ?? "Your industry", [industry]);
  const go = (next2) => {
    enter.setValue(0);
    setStep(next2);
    Animated.timing(enter, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const next = () => {
    if (step === "ready") return startLesson();
    if (step === "signup") {
      setIndustry(null);
      setGoal(null);
      setLevel(null);
      setStreakGoal(null);
      return go("welcome");
    }
    go(ORDER[i + 1]);
  };
  const back = () => {
    if (i > 0) go(ORDER[i - 1]);
    else if (router.canGoBack()) router.back();
  };
  const startLesson = () => {
    setWiping(true);
    wipe.setValue(0);
    wipeFade.setValue(1);
    Animated.timing(wipe, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => {
      go("complete");
      setTimeout(() => {
        Animated.timing(wipeFade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => setWiping(false));
      }, 1100);
    });
  };
  const canContinue = step === "industry" ? !!industry : step === "goal" ? !!goal : step === "level" ? !!level : step === "commit" ? !!streakGoal : true;
  const cta = {
    welcome: "Get started",
    industry: "Continue",
    goal: "Continue",
    level: "Continue",
    payoff: "Show me",
    widget: "Sounds good",
    ready: "Start lesson",
    complete: "Continue",
    streak: "Continue",
    commit: "Set my goal",
    signup: "Create a profile"
  };
  const leoLine = step === "industry" ? industry ? `${marketName}. Great pick!` : "Which industry do you want to learn?" : step === "goal" ? goal ? REACTIONS[goal] : "What brings you here?" : `How well do you know ${marketName}?`;
  return /* @__PURE__ */ React.createElement(View, { style: [styles.screen, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 16 }] }, /* @__PURE__ */ React.createElement(View, { style: styles.topBar }, i > 0 && step !== "complete" ? /* @__PURE__ */ React.createElement(Pressable, { onPress: back, hitSlop: 12, accessibilityLabel: "Back" }, /* @__PURE__ */ React.createElement(Feather, { name: "chevron-left", size: 26, color: COLORS.textSecondary })) : /* @__PURE__ */ React.createElement(View, { style: { width: 26 } })), q >= 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(View, { style: { marginHorizontal: -16, marginTop: -30 } }, /* @__PURE__ */ React.createElement(OnboardingProgress, { currentStep: q, totalSteps: 3, labels: ["Industry", "Goal", "Level"] })), /* @__PURE__ */ React.createElement(View, { style: styles.leoHead }, /* @__PURE__ */ React.createElement(LeoSays, { key: leoLine, text: leoLine }), /* @__PURE__ */ React.createElement(
    Leo,
    {
      intro: step === "level" ? void 0 : "leo-clipboard-in",
      loop: step === "level" ? "leo-idle-loop" : "leo-clipboard-loop",
      key: step === "level" ? "plain" : "notes",
      size: 88,
      fallback: "thinking",
      react: step === "level" && nod ? "leo-nod" : null,
      onReactEnd: () => setNod(false)
    }
  ))), /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.body, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }] }, step === "welcome" && /* @__PURE__ */ React.createElement(Welcome, null), step === "industry" && /* @__PURE__ */ React.createElement(Industry, { value: industry, onPick: setIndustry }), step === "goal" && /* @__PURE__ */ React.createElement(GoalPick, { value: goal, onPick: setGoal }), step === "level" && /* @__PURE__ */ React.createElement(LevelPick, { value: level, onPick: (id) => {
    setLevel(id);
    setNod(true);
  } }), step === "payoff" && /* @__PURE__ */ React.createElement(Payoff, { goal: goal ?? "curiosity", market: marketName }), step === "widget" && /* @__PURE__ */ React.createElement(WidgetPitch, null), step === "ready" && /* @__PURE__ */ React.createElement(Ready, { market: marketName }), step === "complete" && /* @__PURE__ */ React.createElement(Complete, { market: marketName }), step === "streak" && /* @__PURE__ */ React.createElement(Streak, null), step === "commit" && /* @__PURE__ */ React.createElement(Commit, { value: streakGoal, onPick: setStreakGoal }), step === "signup" && /* @__PURE__ */ React.createElement(Signup, null)), /* @__PURE__ */ React.createElement(View, { style: styles.footer }, /* @__PURE__ */ React.createElement(PrimaryButton, { label: cta[step], onPress: next, disabled: !canContinue }), step === "welcome" && /* @__PURE__ */ React.createElement(Pressable, { style: styles.secondary, onPress: () => router.push("/auth"), accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.secondaryText }, "I already have an account")), step === "signup" && /* @__PURE__ */ React.createElement(Pressable, { onPress: next }, /* @__PURE__ */ React.createElement(Text, { style: styles.later }, "Maybe later"))), wiping && /* @__PURE__ */ React.createElement(Animated.View, { pointerEvents: "none", style: [styles.wipe, {
    opacity: wipeFade,
    transform: [{ translateY: wipe.interpolate({ inputRange: [0, 1], outputRange: [SCREEN_H + 120, -60] }) }]
  }] }, /* @__PURE__ */ React.createElement(Image, { source: ART.clouds, style: styles.wipeBand, resizeMode: "cover" }), /* @__PURE__ */ React.createElement(View, { style: styles.wipeFill }, /* @__PURE__ */ React.createElement(Leo, { loop: "leo-reading-loop", size: 150, fallback: "reading" }), /* @__PURE__ */ React.createElement(Text, { style: styles.wipeText }, "Your first lesson plays here"))));
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 20 },
  topBar: { flexDirection: "row", alignItems: "center", height: 34, zIndex: 3 },
  leoHead: { alignItems: "center", marginBottom: 6 },
  says: { maxWidth: 280, marginBottom: 2, alignSelf: "center" },
  saysText: { color: COLORS.textPrimary, fontSize: 16, lineHeight: 23, fontWeight: "600" },
  body: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  eyebrow: { fontSize: 11, fontWeight: "900", color: COLORS.accent, letterSpacing: 1.2, marginTop: 14 },
  heroTitle: { fontSize: 28, lineHeight: 34, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center", marginTop: 8, maxWidth: 330 },
  heroBody: { fontSize: 16, lineHeight: 23, color: COLORS.textSecondary, textAlign: "center", marginTop: 8, maxWidth: 310, fontWeight: "600" },
  choice: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.bg2, ...SHADOWS.sm },
  choiceOn: { borderColor: COLORS.accentFill, backgroundColor: COLORS.accentSoft },
  check: { position: "absolute", top: -7, right: -7, width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: COLORS.bg0 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5, paddingTop: 8, paddingBottom: 12 },
  gridCell: { width: "50%", padding: 5 },
  marketInner: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 58, paddingVertical: 8, paddingLeft: 10, paddingRight: 8 },
  marketArt: { width: 36, height: 36 },
  marketName: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: "800", color: COLORS.textPrimary },
  list: { gap: 10, paddingTop: 10 },
  rowInner: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary },
  rowSub: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2, fontWeight: "600" },
  levelBars: { width: 44, height: 44, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 4, paddingBottom: 10 },
  levelBar: { width: 7, borderRadius: 3 },
  planCard: { marginTop: 12, width: "100%", borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg1, padding: 18 },
  planText: { fontSize: 19, lineHeight: 26, fontWeight: "800", color: COLORS.textPrimary },
  planRow: { flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap" },
  planPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: COLORS.accentSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  planPillText: { fontSize: 13, fontWeight: "800", color: COLORS.accent },
  widgetStage: { width: 300, height: 300, alignItems: "center", justifyContent: "flex-end" },
  phoneWrap: { position: "absolute", top: 0, left: 30, width: 150, height: 300 },
  phone: { width: 150, height: 305 },
  widgetTile: { position: "absolute", top: 34, left: 14, width: 122, height: 122, borderRadius: 22, overflow: "hidden" },
  appDots: { position: "absolute", top: 170, left: 18, right: 18, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  appDot: { width: 22, height: 22, borderRadius: 6, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  widgetLeo: { position: "absolute", right: -6, bottom: -10 },
  lessonCard: { marginTop: 14, width: "100%", flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg2, ...SHADOWS.md },
  lessonBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", ...SHADOWS.accent },
  lessonEyebrow: { fontSize: 11, fontWeight: "900", color: COLORS.accent, letterSpacing: 1.2 },
  lessonTitle: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary, marginTop: 2 },
  badgePill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  badgePillText: { fontSize: 13, fontWeight: "900" },
  badges: { flexDirection: "row", gap: 10 },
  badge: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 16, borderWidth: 1, gap: 2 },
  badgeValue: { fontSize: 20, fontWeight: "900", color: COLORS.textPrimary, fontVariant: ["tabular-nums"], marginTop: 2 },
  badgeLabel: { fontSize: 11.5, fontWeight: "700", color: COLORS.textSecondary },
  stage: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  stageHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 },
  stageName: { fontSize: 15, fontWeight: "900", color: COLORS.textPrimary },
  stageNote: { fontSize: 12.5, fontWeight: "700", color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: "hidden" },
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },
  streakPill: { backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder, paddingHorizontal: 16, paddingVertical: 8, gap: 6 },
  streakPillText: { fontSize: 20, fontWeight: "900", color: COLORS.streak },
  commitCard: { width: "100%", marginTop: -4, zIndex: 1, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg2, overflow: "hidden", ...SHADOWS.md },
  commitRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, paddingHorizontal: 16 },
  commitDivider: { borderTopWidth: 1, borderColor: COLORS.border },
  commitRowOn: { backgroundColor: COLORS.accentSoft },
  commitDays: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary },
  commitLabel: { fontSize: 14, fontWeight: "700", color: COLORS.textMuted },
  footer: { gap: 10, paddingTop: 10 },
  primary: { height: 58, borderRadius: 18, backgroundColor: COLORS.accentFill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, ...SHADOWS.accent },
  primaryOff: { backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, shadowOpacity: 0, elevation: 0 },
  primaryText: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  secondary: { height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.accentSoft },
  secondaryText: { color: COLORS.accent, fontSize: 15, fontWeight: "800" },
  later: { textAlign: "center", fontSize: 15, fontWeight: "800", color: COLORS.textMuted, paddingVertical: 6 },
  wipe: { position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_H + 200, zIndex: 50 },
  wipeBand: { width: "100%", height: 90 },
  wipeFill: { flex: 1, backgroundColor: "#EEEAFE", alignItems: "center", paddingTop: SCREEN_H * 0.28 },
  wipeText: { marginTop: 12, fontSize: 16, fontWeight: "800", color: COLORS.accent }
});
export {
  OnboardingPreview as default
};

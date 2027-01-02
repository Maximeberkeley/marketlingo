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
import { COLORS, FAMILIARITY_LEVELS } from "../../lib/constants";
import { isDark } from "../../lib/theme";
import { markets } from "../../lib/markets";
import { STARTUP_STAGES } from "../../hooks/useUserXP";
import { setStreakGoal as saveStreakGoal } from "../../lib/streakGoal";
import { storage } from "../../lib/storage";
import { trackFunnel } from "../../lib/funnel";
import { clearDemoXP, getDemoXP, saveDemoXP } from "../../lib/demoXPBridge";
import { useAuth } from "../../hooks/useAuth";
import { DemoLesson } from "../../components/demo/DemoLesson";
import { FirstLessonPlayer } from "../../components/demo/FirstLessonPlayer";
import { AI_FIRST_LESSON_TITLE, firstLessonFor } from "../../lib/firstLessons";
import { GOAL_ART } from "../../lib/goalArt";
import { LessonScreen } from "../../lesson-kit/screens/LessonScreen";
import { fetchFirstLesson, savePendingLessonCredit } from "../../lib/onboardingLesson";
import { onboardingBackStep } from "../../lib/onboardingFlow";
import { XP_REWARDS } from "../../hooks/useUserXP";
import { LeoAnimated } from "../../components/mascot/LeoAnimated";
import { Campfire } from "../../components/onboarding/Campfire";
import { ConfettiBurst } from "../../components/ui/ConfettiBurst";
import { Pop, Twinkle, useReduceMotion } from "../../components/shop/Motion";
import { triggerCelebration, triggerHaptic } from "../../lib/haptics";
import { playSound } from "../../lib/sounds";
const { height: SCREEN_H } = Dimensions.get("window");
const LIP = isDark ? "#5B21B6" : "#6D28D9";
const BUBBLE = isDark ? "#2A2440" : "#F3EEFE";
const BUBBLE_EDGE = isDark ? "#3B3258" : "#E4DAFD";
const PICKED = isDark ? "rgba(139, 92, 246, 0.16)" : "#F5F1FF";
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
  clouds: require("../../assets/onboarding/transition-cloud-band.png"),
  sparkle: require("../../assets/onboarding/sparkle-gold.png")
};
const GOALS = [
  { id: "join_industry", title: "Join the industry", subtitle: "Career Move" },
  { id: "invest", title: "Invest & evaluate", subtitle: "Investor Lens" },
  { id: "build_startup", title: "Build a startup", subtitle: "Founder Path" },
  { id: "curiosity", title: "Pure curiosity", subtitle: "Explorer Mode" }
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
const LESSON_XP = 20;
const STREAK_GOALS = [
  { days: 7, label: "Good start" },
  { days: 14, label: "Serious" },
  { days: 30, label: "Unstoppable" }
];
const ORDER = ["welcome", "industry", "goal", "level", "payoff", "widget", "ready", "lesson", "complete", "streak", "commit", "signup"];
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
  return { shown: text.slice(0, n), done: n >= text.length };
}
function Bubble({ text, tail = "left", big }) {
  const { shown } = useTyped(text);
  return /* @__PURE__ */ React.createElement(Pop, { style: tail === "down" ? { alignSelf: "center" } : { flex: 1 } }, /* @__PURE__ */ React.createElement(View, { style: [styles.bubble, tail === "left" ? styles.bubbleLeft : styles.bubbleDown] }, /* @__PURE__ */ React.createElement(Text, { style: [styles.bubbleText, big && styles.bubbleTextBig, { opacity: 0 }] }, text), /* @__PURE__ */ React.createElement(Text, { style: [styles.bubbleText, big && styles.bubbleTextBig, StyleSheet.absoluteFillObject, styles.bubbleOverlay] }, shown)), tail === "down" && /* @__PURE__ */ React.createElement(View, { style: styles.tailDown }));
}
function Chunky({ label, onPress, disabled, tone = "accent" }) {
  const face = disabled ? isDark ? "#2A2F37" : "#E5E7EB" : tone === "accent" ? COLORS.accentFill : COLORS.bg2;
  const lip = disabled ? isDark ? "#1F2329" : "#D1D5DB" : tone === "accent" ? LIP : COLORS.border;
  return /* @__PURE__ */ React.createElement(Pressable, { onPress: disabled ? void 0 : () => {
    void triggerHaptic("medium");
    onPress();
  }, accessibilityRole: "button", accessibilityState: { disabled } }, ({ pressed }) => /* @__PURE__ */ React.createElement(View, { style: [styles.chunkyLip, { backgroundColor: lip, paddingBottom: pressed && !disabled ? 0 : 4, marginTop: pressed && !disabled ? 4 : 0 }] }, /* @__PURE__ */ React.createElement(View, { style: [styles.chunkyFace, { backgroundColor: face }, tone === "plain" && { borderWidth: 2, borderColor: COLORS.border }] }, /* @__PURE__ */ React.createElement(Text, { style: [styles.chunkyText, { color: disabled ? COLORS.textMuted : tone === "accent" ? "#FFFFFF" : COLORS.accent }] }, label))));
}
function OptionRow({ selected, onPress, children }) {
  const s = useRef(new Animated.Value(1)).current;
  const press = () => {
    void triggerHaptic("light");
    Animated.sequence([
      Animated.timing(s, { toValue: 1.04, duration: 110, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true })
    ]).start();
    onPress();
  };
  return /* @__PURE__ */ React.createElement(Pressable, { onPress: press, accessibilityRole: "radio", accessibilityState: { selected } }, /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.option, selected && styles.optionOn, { transform: [{ scale: s }] }] }, children));
}
function RiseIn({ index, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 80 + index * 60, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index, v]);
  return /* @__PURE__ */ React.createElement(Animated.View, { style: { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] } }, children);
}
function StepBar({ value }) {
  const [w, setW] = useState(0);
  const v = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [value, v]);
  return /* @__PURE__ */ React.createElement(View, { style: styles.stepTrack, onLayout: (e) => setW(e.nativeEvent.layout.width) }, w > 0 && /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.stepFill, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w, 0] }) }] }] }));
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
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Bubble, { tail: "down", big: true, text: "Hi! I'm Leo." }), /* @__PURE__ */ React.createElement(View, { style: { height: 8 } }), /* @__PURE__ */ React.createElement(Leo, { intro: "leo-greet", loop: "leo-wave-loop", size: 210, fallback: "waving" }), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Learn how an industry really works"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Three quick questions, then your first lesson."));
}
function Industry({ value, onPick }) {
  return (
    // Rows of two with flex cells: percentage widths inside a ScrollView made the page wider than
    // the phone on iOS, so it could be dragged sideways.
    /* @__PURE__ */ React.createElement(
      ScrollView,
      {
        contentContainerStyle: styles.grid,
        showsVerticalScrollIndicator: false,
        showsHorizontalScrollIndicator: false,
        alwaysBounceHorizontal: false,
        directionalLockEnabled: true
      },
      /* @__PURE__ */ React.createElement(Text, { style: styles.gridNote }, "Choose one to start. You can switch anytime."),
      Array.from({ length: Math.ceil(markets.length / 2) }, (_, r) => markets.slice(r * 2, r * 2 + 2)).map((row, r) => /* @__PURE__ */ React.createElement(View, { key: r, style: styles.gridRow }, row.map((m, k) => /* @__PURE__ */ React.createElement(View, { key: m.id, style: styles.gridCell }, /* @__PURE__ */ React.createElement(RiseIn, { index: Math.min(r * 2 + k, 8) }, /* @__PURE__ */ React.createElement(OptionRow, { selected: value === m.id, onPress: () => onPick(m.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.marketInner }, /* @__PURE__ */ React.createElement(Image, { source: MARKET_ART[m.id], style: styles.marketArt, resizeMode: "contain" }), /* @__PURE__ */ React.createElement(Text, { style: [styles.marketName, value === m.id && { color: COLORS.accent }], numberOfLines: 2 }, m.name)))))), row.length === 1 && /* @__PURE__ */ React.createElement(View, { style: styles.gridCell })))
    )
  );
}
function GoalPick({ value, onPick }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.list }, GOALS.map((g, i) => /* @__PURE__ */ React.createElement(RiseIn, { key: g.id, index: i }, /* @__PURE__ */ React.createElement(OptionRow, { selected: value === g.id, onPress: () => onPick(g.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.rowInner }, /* @__PURE__ */ React.createElement(View, { style: [styles.goalIcon, { backgroundColor: GOAL_ART[g.id].color + "1F" }] }, /* @__PURE__ */ React.createElement(Image, { source: GOAL_ART[g.id].art, style: styles.goalArt, resizeMode: "contain" })), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.rowTitle }, g.title), /* @__PURE__ */ React.createElement(Text, { style: styles.rowSub }, g.subtitle)))))));
}
function LevelPick({ value, onPick }) {
  const bars = [1, 2, 3];
  return /* @__PURE__ */ React.createElement(View, { style: styles.list }, FAMILIARITY_LEVELS.map((l, i) => /* @__PURE__ */ React.createElement(RiseIn, { key: l.id, index: i }, /* @__PURE__ */ React.createElement(OptionRow, { selected: value === l.id, onPress: () => onPick(l.id) }, /* @__PURE__ */ React.createElement(View, { style: styles.rowInner }, /* @__PURE__ */ React.createElement(View, { style: styles.levelBars }, bars.map((b) => /* @__PURE__ */ React.createElement(View, { key: b, style: [styles.levelBar, { height: 8 + b * 6, backgroundColor: b <= i + 1 ? COLORS.accentFill : COLORS.border }] }))), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.rowTitle }, l.name), /* @__PURE__ */ React.createElement(Text, { style: styles.rowSub }, l.description)))))));
}
function Payoff({ goal, market }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(View, null, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-excited", loop: "leo-idle-loop", size: 190, fallback: "success" }), /* @__PURE__ */ React.createElement(Twinkle, { style: { ...styles.spark, top: 6, left: -14 }, phase: 0 }, /* @__PURE__ */ React.createElement(Image, { source: ART.sparkle, style: { width: 26, height: 26 } })), /* @__PURE__ */ React.createElement(Twinkle, { style: { ...styles.spark, top: 34, right: -18 }, phase: 500 }, /* @__PURE__ */ React.createElement(Image, { source: ART.sparkle, style: { width: 18, height: 18 } }))), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Here's your plan"), /* @__PURE__ */ React.createElement(Pop, { delay: 250, style: styles.planCard }, /* @__PURE__ */ React.createElement(Text, { style: styles.planEyebrow }, market), /* @__PURE__ */ React.createElement(Text, { style: styles.planText }, DESTINATIONS[goal]), /* @__PURE__ */ React.createElement(View, { style: styles.planRow }, /* @__PURE__ */ React.createElement(View, { style: styles.planPill }, /* @__PURE__ */ React.createElement(Feather, { name: "calendar", size: 14, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.planPillText }, "30 days")), /* @__PURE__ */ React.createElement(View, { style: styles.planPill }, /* @__PURE__ */ React.createElement(Feather, { name: "sun", size: 14, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.planPillText }, "One lesson a day")))));
}
function WidgetPitch() {
  const drop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(900),
      Animated.spring(drop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true })
    ]).start();
  }, [drop]);
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(View, { style: styles.widgetStage }, /* @__PURE__ */ React.createElement(View, { style: styles.phoneWrap }, /* @__PURE__ */ React.createElement(Image, { source: ART.phone, style: styles.phone, resizeMode: "contain" }), /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.widgetTile, {
    opacity: drop,
    transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }]
  }] }, /* @__PURE__ */ React.createElement(Image, { source: ART.widget, style: { width: "100%", height: "100%" } })), /* @__PURE__ */ React.createElement(View, { style: styles.appDots }, Array.from({ length: 8 }, (_, i) => /* @__PURE__ */ React.createElement(View, { key: i, style: styles.appDot })))), /* @__PURE__ */ React.createElement(View, { style: styles.widgetLeo }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-phone-peek", loop: "leo-phone-peek", size: 150, fallback: "idle" }))), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "I'll cheer you on from your home screen"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Add the Leo widget to see your streak and today's lesson at a glance."));
}
function Ready({ title, xp }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Bubble, { tail: "down", big: true, text: "Your first lesson is ready." }), /* @__PURE__ */ React.createElement(View, { style: styles.readyRow }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-point", loop: "leo-point", size: 170, fallback: "idle" })), /* @__PURE__ */ React.createElement(Pop, { delay: 1300, style: styles.lessonCard }, /* @__PURE__ */ React.createElement(View, { style: styles.lessonBadge }, /* @__PURE__ */ React.createElement(Feather, { name: "play", size: 20, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { style: styles.lessonEyebrow }, "DAY 1"), /* @__PURE__ */ React.createElement(Text, { style: styles.lessonTitle, numberOfLines: 2 }, title)), /* @__PURE__ */ React.createElement(View, { style: styles.xpChip }, /* @__PURE__ */ React.createElement(Text, { style: styles.xpChipText }, "+", xp, " XP"))));
}
function Complete({ earned, eyebrow }) {
  useEffect(() => {
    void triggerCelebration();
    void playSound("celebration");
  }, []);
  const xp = useCountUp(earned, 500);
  const cur = STARTUP_STAGES[0], next = STARTUP_STAGES[1];
  const pct = Math.min(1, earned / (next.xpRequired - cur.xpRequired));
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(bar, { toValue: pct, duration: 800, delay: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [bar, pct]);
  return /* @__PURE__ */ React.createElement(View, { style: [styles.center, { alignItems: "stretch" }] }, /* @__PURE__ */ React.createElement(ConfettiBurst, { show: true, count: 26 }), /* @__PURE__ */ React.createElement(Text, { style: [styles.eyebrow, { alignSelf: "center" }] }, eyebrow), /* @__PURE__ */ React.createElement(Text, { style: [styles.heroTitle, { alignSelf: "center", marginTop: 4 }] }, "Lesson complete"), /* @__PURE__ */ React.createElement(View, { style: { alignItems: "center", marginVertical: 6 } }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-cheer", loop: "leo-cheer", size: 180, fallback: "celebrating" })), /* @__PURE__ */ React.createElement(View, { style: styles.badges }, /* @__PURE__ */ React.createElement(Pop, { delay: 450, style: { ...styles.badge, backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "flask", size: 18, color: COLORS.xpBadgeIcon }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.xpBadgeText }] }, "+", xp), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "XP earned")), /* @__PURE__ */ React.createElement(Pop, { delay: 650, style: { ...styles.badge, backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 18, color: COLORS.streak }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.streak }] }, "1"), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "day streak")), /* @__PURE__ */ React.createElement(Pop, { delay: 850, style: { ...styles.badge, backgroundColor: COLORS.bg1, borderColor: COLORS.border } }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "star-four-points-outline", size: 18, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeValue }, xp), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "total XP"))), /* @__PURE__ */ React.createElement(Pop, { delay: 1e3, style: styles.stage }, /* @__PURE__ */ React.createElement(View, { style: styles.stageHead }, /* @__PURE__ */ React.createElement(Text, { style: styles.stageName }, cur.name), /* @__PURE__ */ React.createElement(Text, { style: styles.stageNote }, `${Math.max(0, next.xpRequired - earned)} XP to ${next.name}`)), /* @__PURE__ */ React.createElement(View, { style: styles.track, onLayout: (e) => setBarW(e.nativeEvent.layout.width) }, barW > 0 && /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.fill, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }] }] }))));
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
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Can you come back tomorrow?"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Pick a streak goal. Learners with a goal are likelier to stick with it."), /* @__PURE__ */ React.createElement(View, { style: styles.commitLeo }, /* @__PURE__ */ React.createElement(Leo, { intro: "leo-calendar", loop: "leo-calendar", size: 170, fallback: "idle" })), /* @__PURE__ */ React.createElement(View, { style: styles.commitCard }, STREAK_GOALS.map((g, i) => /* @__PURE__ */ React.createElement(
    Pressable,
    {
      key: g.days,
      onPress: () => {
        void triggerHaptic("light");
        onPick(g.days);
      },
      style: [styles.commitRow, i > 0 && styles.commitDivider, value === g.days && styles.commitRowOn]
    },
    /* @__PURE__ */ React.createElement(Text, { style: [styles.commitDays, value === g.days && { color: COLORS.accent }] }, g.days, "-day streak"),
    /* @__PURE__ */ React.createElement(Text, { style: [styles.commitLabel, value === g.days && { color: COLORS.accent }] }, g.label)
  ))));
}
function Signup({ skipped }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.center }, /* @__PURE__ */ React.createElement(Bubble, { tail: "down", big: true, text: skipped ? "Let's save your plan." : "Don't lose that streak!" }), /* @__PURE__ */ React.createElement(View, { style: { height: 8 } }), /* @__PURE__ */ React.createElement(Leo, { loop: "leo-wave-loop", size: 190, fallback: "waving" }), /* @__PURE__ */ React.createElement(Text, { style: styles.heroTitle }, "Save your progress"), /* @__PURE__ */ React.createElement(Text, { style: styles.heroBody }, "Create a profile so your streak, XP and plan follow you to any device."));
}
function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [earned, setEarned] = useState(LESSON_XP);
  const [skipped, setSkipped] = useState(false);
  const [first, setFirst] = useState(null);
  const firstLoad = useRef(null);
  const [step, setStep] = useState("welcome");
  const [industry, setIndustry] = useState(null);
  const [goal, setGoal] = useState(null);
  const [level, setLevel] = useState(null);
  const [streakGoal, setStreakGoal] = useState(null);
  const [reaction, setReaction] = useState(null);
  const wipe = useRef(new Animated.Value(0)).current;
  const wipeFade = useRef(new Animated.Value(1)).current;
  const [wiping, setWiping] = useState(false);
  const enter = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!industry || !goal) return;
    let alive = true;
    const load = fetchFirstLesson(industry, goal);
    firstLoad.current = load;
    void load.then((found) => {
      if (alive) setFirst(found);
    });
    return () => {
      alive = false;
    };
  }, [industry, goal]);
  const i = ORDER.indexOf(step);
  const q = QUESTIONS.indexOf(step);
  const marketName = useMemo(() => markets.find((m) => m.id === industry)?.name ?? "Your industry", [industry]);
  const bundled = useMemo(() => firstLessonFor(industry), [industry]);
  const instant = !!bundled || industry === "ai";
  const lessonTitle = bundled?.title ?? (industry === "ai" ? AI_FIRST_LESSON_TITLE : first?.title ?? AI_FIRST_LESSON_TITLE);
  useEffect(() => {
    trackFunnel("onboarding_step", step, { index: ORDER.indexOf(step), signed_in: !!user });
  }, [step]);
  const lessonKind = bundled ? "playful" : industry === "ai" ? "demo" : first ? "day1" : "demo";
  const go = (next2) => {
    enter.setValue(0);
    setReaction(null);
    setStep(next2);
    Animated.timing(enter, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const next = () => {
    if (step === "industry" && industry) trackFunnel("onboarding_answer", step, { value: industry });
    if (step === "goal" && goal) trackFunnel("onboarding_answer", step, { value: goal });
    if (step === "level" && level) trackFunnel("onboarding_answer", step, { value: level });
    if (step === "commit" && streakGoal) trackFunnel("onboarding_answer", step, { value: streakGoal });
    if (step === "industry" && industry) void storage.setIndustry(industry).catch(() => {
    });
    if (step === "goal" && goal) void storage.setLearningGoal(goal).catch(() => {
    });
    if (step === "level" && level) {
      void storage.setFamiliarity(level).catch(() => {
      });
      void storage.setOnboardingComplete(true).catch(() => {
      });
    }
    if (step === "ready") return startLesson();
    if (step === "commit" && streakGoal) void saveStreakGoal(streakGoal, user?.id ?? null);
    if (step === "signup") return finish();
    go(ORDER[i + 1]);
  };
  const finish = () => {
    if (user) router.replace({ pathname: "/onboarding/familiarity", params: { resume: "1" } });
    else router.push({ pathname: "/auth", params: { mode: "signup" } });
  };
  const lessonDone = async () => {
    trackFunnel("first_lesson_completed", "lesson", { kind: "demo", market: industry });
    const { xp } = await getDemoXP().catch(() => ({ xp: LESSON_XP, market: null }));
    setEarned(xp > 0 ? xp : LESSON_XP);
    go("complete");
  };
  const back = () => {
    if (step === "complete") return;
    const prev = onboardingBackStep(ORDER, step, skipped);
    if (prev) go(prev);
    else if (router.canGoBack()) router.back();
  };
  const startLesson = () => {
    setSkipped(false);
    trackFunnel("first_lesson_started", "ready", { kind: lessonKind, market: industry });
    setWiping(true);
    wipeFade.setValue(0);
    Animated.timing(wipeFade, { toValue: 1, duration: 260, useNativeDriver: true }).start(async () => {
      if (!instant) {
        const wait = new Promise((resolve) => setTimeout(() => resolve(null), 4e3));
        const found = first ?? (firstLoad.current ? await Promise.race([firstLoad.current, wait]) : null);
        if (found && found !== first) setFirst(found);
      }
      go("lesson");
      setTimeout(() => {
        Animated.timing(wipeFade, { toValue: 0, duration: 320, useNativeDriver: true }).start(() => setWiping(false));
      }, 700);
    });
  };
  const realLessonDone = (xp) => {
    trackFunnel("first_lesson_completed", "lesson", { kind: "day1", market: industry });
    const banked = Math.max(XP_REWARDS.LESSON_COMPLETE, Math.round(xp));
    if (first && industry) void savePendingLessonCredit({ stackId: first.stackId, marketId: industry, xp: banked });
    setEarned(banked);
    go("complete");
  };
  const playfulLessonDone = async () => {
    trackFunnel("first_lesson_completed", "lesson", { kind: lessonKind, market: industry });
    const wait = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
    const found = first ?? (firstLoad.current ? await Promise.race([firstLoad.current, wait]).catch(() => null) : null);
    if (found && industry) {
      await savePendingLessonCredit({ stackId: found.stackId, marketId: industry, xp: XP_REWARDS.LESSON_COMPLETE });
      await clearDemoXP();
      setEarned(XP_REWARDS.LESSON_COMPLETE);
    } else {
      await Promise.all([saveDemoXP(LESSON_XP), storage.setDemoStatus("completed").catch(() => {
      })]);
      setEarned(LESSON_XP);
    }
    go("complete");
  };
  const skipLesson = () => {
    trackFunnel("first_lesson_skipped", "lesson", { kind: lessonKind, market: industry });
    setSkipped(true);
    go("signup");
  };
  const curtain = wiping ? /* @__PURE__ */ React.createElement(Animated.View, { pointerEvents: "none", style: [styles.curtain, { opacity: wipeFade }] }, /* @__PURE__ */ React.createElement(Leo, { loop: "leo-reading-loop", size: 150, fallback: "reading" }), /* @__PURE__ */ React.createElement(Text, { style: styles.curtainEyebrow }, "DAY 1"), /* @__PURE__ */ React.createElement(Text, { style: styles.curtainTitle, numberOfLines: 2 }, lessonTitle)) : null;
  const canContinue = step === "industry" ? !!industry : step === "goal" ? !!goal : step === "level" ? !!level : step === "commit" ? !!streakGoal : true;
  const cta = {
    welcome: "Get started",
    industry: "Continue",
    goal: "Continue",
    level: "Continue",
    payoff: "Let's do it",
    widget: "Sounds good",
    ready: "Start lesson",
    lesson: "",
    complete: "Continue",
    streak: "Continue",
    commit: "Commit to my goal",
    signup: user ? "Let's go" : "Create a profile"
  };
  const leoLine = step === "industry" ? industry ? `${marketName}. Great pick!` : "Which industry do you want to learn?" : step === "goal" ? goal ? REACTIONS[goal] : "What brings you here?" : `How much do you know about ${marketName}?`;
  if (step === "lesson") {
    return /* @__PURE__ */ React.createElement(View, { style: { flex: 1, backgroundColor: COLORS.bg0 } }, bundled ? /* @__PURE__ */ React.createElement(FirstLessonPlayer, { lesson: bundled, onComplete: () => void playfulLessonDone(), onSkip: () => {
      skipLesson();
    } }) : industry === "ai" ? /* @__PURE__ */ React.createElement(DemoLesson, { handBack: true, onComplete: () => void playfulLessonDone(), onSkip: () => {
      skipLesson();
    } }) : first ? /* @__PURE__ */ React.createElement(
      LessonScreen,
      {
        lesson: first.lesson,
        marketId: industry ?? void 0,
        stackId: first.stackId,
        confirmExit: false,
        skipSummary: true,
        onExit: () => {
          skipLesson();
        },
        onFinish: ({ xp }) => {
          realLessonDone(xp);
        }
      }
    ) : /* @__PURE__ */ React.createElement(DemoLesson, { handBack: true, onComplete: () => void lessonDone(), onSkip: () => {
      skipLesson();
    } }), curtain);
  }
  return /* @__PURE__ */ React.createElement(View, { style: [styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }] }, /* @__PURE__ */ React.createElement(View, { style: styles.topBar }, i > 0 && step !== "complete" ? /* @__PURE__ */ React.createElement(Pressable, { onPress: back, hitSlop: 12, accessibilityLabel: "Back" }, /* @__PURE__ */ React.createElement(Feather, { name: "arrow-left", size: 24, color: COLORS.textMuted })) : /* @__PURE__ */ React.createElement(View, { style: { width: 24 } }), q >= 0 ? /* @__PURE__ */ React.createElement(StepBar, { value: (q + 1) / (QUESTIONS.length + 1) }) : /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } })), q >= 0 && /* @__PURE__ */ React.createElement(View, { style: styles.leoRow }, /* @__PURE__ */ React.createElement(
    Leo,
    {
      intro: step === "level" ? void 0 : "leo-clipboard-in",
      loop: step === "level" ? "leo-idle-loop" : "leo-clipboard-hold",
      key: step === "level" ? "plain" : "notes",
      size: 104,
      fallback: "thinking",
      react: reaction,
      onReactEnd: () => setReaction(null)
    }
  ), /* @__PURE__ */ React.createElement(Bubble, { key: leoLine, text: leoLine })), /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.body, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }] }, step === "welcome" && /* @__PURE__ */ React.createElement(Welcome, null), step === "industry" && /* @__PURE__ */ React.createElement(Industry, { value: industry, onPick: (id) => {
    setIndustry(id);
    setReaction("leo-clipboard-write");
  } }), step === "goal" && /* @__PURE__ */ React.createElement(GoalPick, { value: goal, onPick: (g) => {
    setGoal(g);
    setReaction("leo-clipboard-write");
  } }), step === "level" && /* @__PURE__ */ React.createElement(LevelPick, { value: level, onPick: (id) => {
    setLevel(id);
    setReaction("leo-nod");
  } }), step === "payoff" && /* @__PURE__ */ React.createElement(Payoff, { goal: goal ?? "curiosity", market: marketName }), step === "widget" && /* @__PURE__ */ React.createElement(WidgetPitch, null), step === "ready" && /* @__PURE__ */ React.createElement(Ready, { title: lessonTitle, xp: instant || first ? XP_REWARDS.LESSON_COMPLETE : LESSON_XP }), step === "complete" && /* @__PURE__ */ React.createElement(Complete, { earned, eyebrow: earned >= XP_REWARDS.LESSON_COMPLETE ? `DAY 1 \xB7 ${marketName.toUpperCase()}` : "FIRST LESSON" }), step === "streak" && /* @__PURE__ */ React.createElement(Streak, null), step === "commit" && /* @__PURE__ */ React.createElement(Commit, { value: streakGoal, onPick: setStreakGoal }), step === "signup" && /* @__PURE__ */ React.createElement(Signup, { skipped })), /* @__PURE__ */ React.createElement(View, { style: styles.footer }, /* @__PURE__ */ React.createElement(Chunky, { label: cta[step], onPress: next, disabled: !canContinue }), step === "welcome" && !user && /* @__PURE__ */ React.createElement(Chunky, { label: "I already have an account", tone: "plain", onPress: () => router.push("/auth") })), curtain);
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 20 },
  topBar: { flexDirection: "row", alignItems: "center", gap: 14, height: 36, zIndex: 3 },
  leoRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, marginBottom: 8, zIndex: 2 },
  bubble: { backgroundColor: BUBBLE, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, borderWidth: 2, borderColor: BUBBLE_EDGE },
  bubbleLeft: { borderTopLeftRadius: 6 },
  bubbleDown: { maxWidth: 300 },
  bubbleOverlay: { paddingHorizontal: 16, paddingVertical: 13 },
  bubbleText: { fontSize: 16, lineHeight: 22, fontWeight: "700", color: COLORS.textPrimary },
  bubbleTextBig: { fontSize: 19, lineHeight: 25, textAlign: "center" },
  tailDown: { alignSelf: "center", width: 16, height: 16, marginTop: -9, backgroundColor: BUBBLE, borderRightWidth: 2, borderBottomWidth: 2, borderColor: BUBBLE_EDGE, transform: [{ rotate: "45deg" }] },
  body: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 26, lineHeight: 32, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center", marginTop: 18, maxWidth: 330 },
  heroBody: { fontSize: 16, lineHeight: 23, color: COLORS.textSecondary, textAlign: "center", marginTop: 8, maxWidth: 310, fontWeight: "500" },
  option: { borderWidth: 2, borderBottomWidth: 4, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.bg2 },
  optionOn: { borderColor: COLORS.accentFill, backgroundColor: PICKED },
  grid: { paddingTop: 4, paddingBottom: 12, gap: 10 },
  gridRow: { flexDirection: "row", gap: 10 },
  gridCell: { flex: 1 },
  gridNote: { marginBottom: -2, fontSize: 13.5, fontWeight: "600", color: COLORS.textSecondary },
  marketInner: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 58, paddingVertical: 8, paddingHorizontal: 10 },
  marketArt: { width: 36, height: 36 },
  marketName: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: "800", color: COLORS.textPrimary },
  list: { gap: 10, paddingTop: 6 },
  rowInner: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
  goalIcon: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  goalArt: { width: 40, height: 40 },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary },
  rowSub: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2, fontWeight: "500" },
  levelBars: { width: 44, height: 44, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 4, paddingBottom: 10 },
  levelBar: { width: 7, borderRadius: 3 },
  spark: { position: "absolute" },
  planCard: { marginTop: 16, alignSelf: "stretch", borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, borderColor: BUBBLE_EDGE, backgroundColor: isDark ? COLORS.bg2 : "#FBF9FF", padding: 18 },
  planEyebrow: { fontSize: 13, fontWeight: "900", color: COLORS.accent },
  planText: { fontSize: 18, lineHeight: 25, fontWeight: "800", color: COLORS.textPrimary, marginTop: 6 },
  planRow: { flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap" },
  planPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: COLORS.accentSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  planPillText: { fontSize: 13, fontWeight: "800", color: COLORS.accent },
  widgetStage: { width: 300, height: 300, alignItems: "center", justifyContent: "flex-end" },
  phoneWrap: { position: "absolute", top: 0, left: 30, width: 150, height: 300 },
  phone: { width: 150, height: 305 },
  widgetTile: { position: "absolute", top: 34, left: 14, width: 122, height: 122, borderRadius: 22, overflow: "hidden" },
  appDots: { position: "absolute", top: 170, left: 18, right: 18, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  appDot: { width: 22, height: 22, borderRadius: 6, backgroundColor: isDark ? COLORS.bg2 : "#ECEEF3" },
  widgetLeo: { position: "absolute", right: -6, bottom: -10 },
  readyRow: { marginTop: 4 },
  lessonCard: { marginTop: 14, alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2 },
  lessonBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", borderBottomWidth: 4, borderColor: LIP },
  lessonEyebrow: { fontSize: 12, fontWeight: "900", color: COLORS.accent, letterSpacing: 0.6 },
  lessonTitle: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary, marginTop: 2 },
  xpChip: { backgroundColor: isDark ? "rgba(251, 191, 36, 0.16)" : "#FEF3C7", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpChipText: { fontSize: 13, fontWeight: "900", color: isDark ? "#FBBF24" : "#B45309" },
  commitLeo: { marginTop: 10, zIndex: 0 },
  commitCard: { alignSelf: "stretch", marginTop: -4, zIndex: 1, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: COLORS.border, backgroundColor: COLORS.bg2, overflow: "hidden" },
  commitRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, paddingHorizontal: 16 },
  commitDivider: { borderTopWidth: 2, borderColor: COLORS.border },
  commitRowOn: { backgroundColor: PICKED },
  commitDays: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary },
  commitLabel: { fontSize: 14, fontWeight: "700", color: COLORS.textMuted },
  eyebrow: { fontSize: 11, fontWeight: "900", color: COLORS.accent, letterSpacing: 1.2, marginTop: 14 },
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
  stepTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: "hidden" },
  stepFill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },
  footer: { gap: 12, paddingTop: 10 },
  chunkyLip: { borderRadius: 16 },
  chunkyFace: { minHeight: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  chunkyText: { fontSize: 16, fontWeight: "900", letterSpacing: 0.3 },
  later: { textAlign: "center", fontSize: 15, fontWeight: "800", color: COLORS.textMuted, paddingVertical: 6 },
  curtain: { ...StyleSheet.absoluteFillObject, zIndex: 50, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  curtainEyebrow: { marginTop: 14, fontSize: 12, fontWeight: "900", letterSpacing: 1.4, color: "rgba(255,255,255,0.75)" },
  curtainTitle: { marginTop: 6, fontSize: 24, lineHeight: 30, fontWeight: "900", color: "#FFFFFF", textAlign: "center" },
  wipe: { position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_H + 200, zIndex: 50 },
  wipeBand: { width: "100%", height: 90 },
  wipeFill: { flex: 1, backgroundColor: isDark ? "#1E1A33" : "#EEEAFE", alignItems: "center", paddingTop: SCREEN_H * 0.28 },
  wipeText: { marginTop: 12, fontSize: 16, fontWeight: "800", color: COLORS.accent }
});
export {
  OnboardingScreen as default
};

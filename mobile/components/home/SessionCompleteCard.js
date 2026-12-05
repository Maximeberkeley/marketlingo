import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LeoAnimated } from "../mascot/LeoAnimated";
import { useLessonCompleteLeo } from "../mascot/useLeoAnimations";
import { SpeechBubble } from "../ui/SpeechBubble";
import { useAuth } from "../../hooks/useAuth";
import { STARTUP_STAGES } from "../../hooks/useUserXP";
import { COLORS, SHADOWS } from "../../lib/constants";
import { triggerCelebration, triggerHaptic } from "../../lib/haptics";
import { playSound } from "../../lib/sounds";
import { useReduceMotion } from "../shop/Motion";
const fmt = (n) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
function leoLine(streak) {
  if (streak >= 30) return `${streak} days straight. You're unstoppable.`;
  if (streak >= 7) return `${streak} days in a row. Keep going!`;
  if (streak >= 2) return `That's ${streak} days in a row. Nice!`;
  return "Nice work. Same time tomorrow?";
}
function stageProgress(stageName, totalXP, xpEarned) {
  const idx = STARTUP_STAGES.findIndex((s) => s.name === stageName);
  if (idx < 0) return null;
  const cur = STARTUP_STAGES[idx];
  const next = STARTUP_STAGES[idx + 1] || null;
  const pct = (xp) => next ? Math.min(1, Math.max(0, (xp - cur.xpRequired) / (next.xpRequired - cur.xpRequired))) : 1;
  return {
    name: cur.name,
    next: next?.name ?? null,
    toNext: next ? Math.max(0, next.xpRequired - totalXP) : 0,
    from: pct(totalXP - xpEarned),
    to: pct(totalXP)
  };
}
function useCountUp(from, to, delay, reduce) {
  const [shown, setShown] = useState(reduce ? to : from);
  const v = useRef(new Animated.Value(from)).current;
  useEffect(() => {
    if (reduce) {
      setShown(to);
      return;
    }
    const id = v.addListener(({ value }) => setShown(Math.round(value)));
    const a = Animated.timing(v, { toValue: to, duration: 900, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => {
      a.stop();
      v.removeListener(id);
    };
  }, [from, to, reduce]);
  return shown;
}
function useSettle(delay, reduce) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reduce]);
  return { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] };
}
function SessionCompleteCard({
  dayNumber,
  marketName,
  marketEmoji,
  xpEarned,
  streak,
  lessonTitle,
  totalXP,
  stageName,
  onContinue,
  onDismiss,
  onAskMentor,
  mentorName
}) {
  const { user } = useAuth();
  const leo = useLessonCompleteLeo(user?.id, streak);
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 760;
  const leoSize = compact ? 124 : 190;
  const stage = useMemo(() => stageProgress(stageName, totalXP, xpEarned), [stageName, totalXP, xpEarned]);
  const head = useSettle(0, reduce);
  const scene = useSettle(120, reduce);
  const stats = useSettle(260, reduce);
  const foot = useSettle(380, reduce);
  const xpShown = useCountUp(0, xpEarned, 350, reduce);
  const totalShown = useCountUp(Math.max(0, totalXP - xpEarned), totalXP, 350, reduce);
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(stage ? reduce ? stage.to : stage.from : 0)).current;
  useEffect(() => {
    if (!stage) return;
    if (reduce) {
      bar.setValue(stage.to);
      return;
    }
    const a = Animated.timing(bar, { toValue: stage.to, duration: 800, delay: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [stage?.to, reduce]);
  useEffect(() => {
    triggerCelebration();
    playSound("celebration");
  }, []);
  const handleShare = async () => {
    try {
      await Share.share({
        message: `Day ${dayNumber} done in ${marketName} on MarketLingo ${marketEmoji}

"${lessonTitle}"
+${xpEarned} XP \xB7 ${streak}-day streak`.trim(),
        title: `MarketLingo \u2014 Day ${dayNumber} complete`
      });
    } catch (_) {
    }
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.overlay }, /* @__PURE__ */ React.createElement(
    ScrollView,
    {
      contentContainerStyle: [styles.root, { paddingTop: insets.top + (compact ? 16 : 28), paddingBottom: insets.bottom + 22 }],
      showsVerticalScrollIndicator: false,
      bounces: false
    },
    /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.heading, head] }, /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, `DAY ${dayNumber} \xB7 ${marketName.toUpperCase()}`), /* @__PURE__ */ React.createElement(Text, { style: [styles.title, compact && { fontSize: 28, lineHeight: 34 }] }, "Lesson complete"), /* @__PURE__ */ React.createElement(Text, { style: styles.lesson, numberOfLines: 2 }, lessonTitle)),
    /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.scene, scene] }, /* @__PURE__ */ React.createElement(SpeechBubble, { text: leoLine(streak), tail: "bottom-center", showLabel: true, style: styles.bubble }), /* @__PURE__ */ React.createElement(View, { style: { width: leoSize, height: leoSize, alignItems: "center", justifyContent: "center" } }, leo.clip ? /* @__PURE__ */ React.createElement(LeoAnimated, { clip: leo.clip, size: leoSize, fallback: "celebrating", onEnd: leo.onEnd }) : null)),
    /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.stats, stats] }, /* @__PURE__ */ React.createElement(View, { style: styles.badges }, /* @__PURE__ */ React.createElement(View, { style: [styles.badge, { backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder }] }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "flask", size: 18, color: COLORS.xpBadgeIcon }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.xpBadgeText }], accessibilityLabel: `${xpEarned} XP earned` }, "+", fmt(xpShown)), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "XP earned")), /* @__PURE__ */ React.createElement(View, { style: [styles.badge, { backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder }] }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 18, color: COLORS.streak }), /* @__PURE__ */ React.createElement(Text, { style: [styles.badgeValue, { color: COLORS.streak }] }, streak), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "day streak")), /* @__PURE__ */ React.createElement(View, { style: [styles.badge, { backgroundColor: COLORS.bg1, borderColor: COLORS.border }] }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "star-four-points-outline", size: 18, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeValue }, fmt(totalShown)), /* @__PURE__ */ React.createElement(Text, { style: styles.badgeLabel }, "total XP"))), stage && /* @__PURE__ */ React.createElement(View, { style: styles.stage }, /* @__PURE__ */ React.createElement(View, { style: styles.stageHead }, /* @__PURE__ */ React.createElement(Text, { style: styles.stageName }, stage.name), /* @__PURE__ */ React.createElement(Text, { style: styles.stageNote }, stage.next ? `${fmt(stage.toNext)} XP to ${stage.next}` : "Top stage reached")), /* @__PURE__ */ React.createElement(View, { style: styles.track, onLayout: (e) => setBarW(e.nativeEvent.layout.width) }, barW > 0 && /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.fill, {
      transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }]
    }] })))),
    /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.footer, foot] }, /* @__PURE__ */ React.createElement(Text, { style: styles.caption }, "Day ", dayNumber + 1, " unlocks tomorrow."), /* @__PURE__ */ React.createElement(
      TouchableOpacity,
      {
        style: styles.continueButton,
        activeOpacity: 0.88,
        onPress: () => {
          triggerHaptic("medium");
          onContinue();
        },
        accessibilityRole: "button"
      },
      /* @__PURE__ */ React.createElement(Text, { style: styles.continueText }, "Continue"),
      /* @__PURE__ */ React.createElement(Feather, { name: "arrow-right", size: 20, color: "#FFFFFF" })
    ), onAskMentor && /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.secondaryButton, activeOpacity: 0.85, onPress: onAskMentor, accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.secondaryText }, "Discuss with ", mentorName || "Mentor")), /* @__PURE__ */ React.createElement(TouchableOpacity, { onPress: handleShare, style: styles.shareButton, accessibilityRole: "button", hitSlop: 8 }, /* @__PURE__ */ React.createElement(Feather, { name: "share", size: 15, color: COLORS.accent }), /* @__PURE__ */ React.createElement(Text, { style: styles.shareText }, "Share your day")))
  ));
}
const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.bg0, zIndex: 100 },
  root: { flexGrow: 1, paddingHorizontal: 22, justifyContent: "space-between" },
  heading: { paddingTop: 12 },
  eyebrow: { fontSize: 11, fontWeight: "900", color: COLORS.accent, letterSpacing: 1.2, marginBottom: 10 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: "900", color: COLORS.textPrimary },
  lesson: { fontSize: 15, lineHeight: 21, fontWeight: "600", color: COLORS.textSecondary, marginTop: 6 },
  scene: { alignItems: "center", justifyContent: "center", paddingVertical: 12 },
  bubble: { maxWidth: 260, marginBottom: 6, alignSelf: "center" },
  stats: { gap: 12, marginBottom: 18 },
  badges: { flexDirection: "row", gap: 10 },
  badge: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 16, borderWidth: 1, gap: 2 },
  badgeValue: { fontSize: 20, fontWeight: "900", color: COLORS.textPrimary, fontVariant: ["tabular-nums"], marginTop: 2 },
  badgeLabel: { fontSize: 11.5, fontWeight: "700", color: COLORS.textSecondary },
  stage: { padding: 14, borderRadius: 16, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  stageHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 },
  stageName: { fontSize: 15, fontWeight: "900", color: COLORS.textPrimary },
  stageNote: { fontSize: 12.5, fontWeight: "700", color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: "hidden" },
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },
  footer: { gap: 14 },
  caption: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, textAlign: "center", fontWeight: "600" },
  continueButton: { height: 58, borderRadius: 18, backgroundColor: COLORS.accentFill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, ...SHADOWS.accent },
  continueText: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  secondaryButton: { height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.accentSoft },
  secondaryText: { color: COLORS.accent, fontSize: 15, fontWeight: "800" },
  shareButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 2 },
  shareText: { color: COLORS.accent, fontSize: 14, fontWeight: "800" }
});
export {
  SessionCompleteCard
};

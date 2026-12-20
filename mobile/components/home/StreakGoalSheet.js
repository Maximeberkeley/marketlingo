import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, SHADOWS } from "../../lib/constants";
import { nextStreakGoal, streakGoalProgress } from "../../lib/streakGoal";
import { triggerCelebration, triggerHaptic } from "../../lib/haptics";
import { Campfire } from "../onboarding/Campfire";
const CHOICES = [7, 14, 30, 60, 100];
function StreakGoalSheet({ visible, onClose, streak, goal, onSave, reached = false }) {
  const insets = useSafeAreaInsets();
  const progress = streakGoalProgress(streak, goal);
  const next = goal ? nextStreakGoal(goal.days) : 7;
  const [pick, setPick] = useState(goal?.days ?? 7);
  useEffect(() => {
    if (!visible) return;
    setPick(reached ? next : goal?.days ?? 7);
    if (reached) void triggerCelebration();
  }, [visible, reached, goal?.days, next]);
  const save = (days) => {
    void triggerHaptic("medium");
    onSave(days);
  };
  return /* @__PURE__ */ React.createElement(Modal, { visible, transparent: true, animationType: "slide", onRequestClose: onClose }, /* @__PURE__ */ React.createElement(Pressable, { style: styles.scrim, onPress: onClose, accessibilityLabel: "Close" }), /* @__PURE__ */ React.createElement(View, { style: [styles.sheet, { paddingBottom: insets.bottom + 20 }] }, /* @__PURE__ */ React.createElement(View, { style: styles.grabber }), /* @__PURE__ */ React.createElement(View, { style: styles.fire }, /* @__PURE__ */ React.createElement(Campfire, { width: reached ? 120 : 92 })), reached && goal ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { style: styles.title }, `${goal.days}-day goal reached!`), /* @__PURE__ */ React.createElement(Text, { style: styles.body }, `Leo's fire has been burning for ${streak} days straight. Ready for the next one?`), /* @__PURE__ */ React.createElement(Pressable, { style: styles.primary, onPress: () => save(next), accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.primaryText }, `Go for ${next} days`)), /* @__PURE__ */ React.createElement(Pressable, { onPress: onClose, accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.later }, "Not now"))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { style: styles.title }, goal ? "Your streak goal" : "Set a streak goal"), goal && progress ? /* @__PURE__ */ React.createElement(View, { style: styles.progress }, /* @__PURE__ */ React.createElement(View, { style: styles.progressHead }, /* @__PURE__ */ React.createElement(Text, { style: styles.progressDays }, `${progress.done} of ${goal.days} days`), /* @__PURE__ */ React.createElement(Text, { style: styles.progressLeft }, progress.left === 1 ? "1 to go" : `${progress.left} to go`)), /* @__PURE__ */ React.createElement(View, { style: styles.track }, /* @__PURE__ */ React.createElement(View, { style: [styles.fill, { width: `${progress.pct * 100}%` }] }))) : /* @__PURE__ */ React.createElement(Text, { style: styles.body }, "Every lesson adds a log to Leo's fire. How long will you keep it going?"), /* @__PURE__ */ React.createElement(Text, { style: styles.label }, goal ? "Change goal" : "Pick a goal"), /* @__PURE__ */ React.createElement(View, { style: styles.choices }, CHOICES.map((d) => /* @__PURE__ */ React.createElement(
    Pressable,
    {
      key: d,
      onPress: () => {
        void triggerHaptic("light");
        setPick(d);
      },
      style: [styles.choice, pick === d && styles.choiceOn],
      accessibilityRole: "radio",
      accessibilityState: { selected: pick === d }
    },
    /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 16, color: pick === d ? COLORS.streak : COLORS.textMuted }),
    /* @__PURE__ */ React.createElement(Text, { style: [styles.choiceText, pick === d && { color: COLORS.streak }] }, d)
  ))), /* @__PURE__ */ React.createElement(
    Pressable,
    {
      style: [styles.primary, goal?.days === pick && styles.primaryOff],
      disabled: goal?.days === pick,
      onPress: () => save(pick),
      accessibilityRole: "button"
    },
    /* @__PURE__ */ React.createElement(Text, { style: [styles.primaryText, goal?.days === pick && { color: COLORS.textMuted }] }, goal?.days === pick ? "Current goal" : `Set ${pick}-day goal`)
  ))));
}
const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(15, 17, 26, 0.45)" },
  sheet: { backgroundColor: COLORS.bg0, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10, alignItems: "stretch" },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: COLORS.border, marginBottom: 8 },
  fire: { alignItems: "center", marginTop: 18, marginBottom: 4 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center", marginTop: 6 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "600", color: COLORS.textSecondary, textAlign: "center", marginTop: 6, marginBottom: 6 },
  progress: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: COLORS.streakBadgeSurface, borderWidth: 1, borderColor: COLORS.streakBadgeBorder },
  progressHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 },
  progressDays: { fontSize: 16, fontWeight: "900", color: COLORS.streak },
  progressLeft: { fontSize: 13, fontWeight: "700", color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.streakBadgeBorder, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: COLORS.streak },
  label: { fontSize: 13, fontWeight: "800", color: COLORS.textSecondary, marginTop: 18, marginBottom: 8 },
  choices: { flexDirection: "row", gap: 8 },
  choice: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.bg2 },
  choiceOn: { borderColor: COLORS.streak, backgroundColor: COLORS.streakBadgeSurface },
  choiceText: { fontSize: 16, fontWeight: "900", color: COLORS.textPrimary },
  primary: { marginTop: 18, height: 56, borderRadius: 18, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", ...SHADOWS.accent },
  primaryOff: { backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, shadowOpacity: 0, elevation: 0 },
  primaryText: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  later: { textAlign: "center", fontSize: 15, fontWeight: "800", color: COLORS.textMuted, paddingVertical: 12 }
});
export {
  StreakGoalSheet
};

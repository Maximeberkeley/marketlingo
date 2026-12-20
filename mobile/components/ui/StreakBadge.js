import React, { useRef, useEffect } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../lib/constants";
function StreakBadge({ count, goal }) {
  const showGoal = !!goal && goal > 0;
  const pct = showGoal ? Math.min(1, count / goal) : 0;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const flameRotate = useRef(new Animated.Value(0)).current;
  const isOnFire = count >= 7;
  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 300,
      useNativeDriver: true
    }).start();
  }, [count]);
  useEffect(() => {
    if (isOnFire) {
      const flicker = Animated.loop(
        Animated.sequence([
          Animated.timing(flameRotate, { toValue: 1, duration: 400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(flameRotate, { toValue: -1, duration: 400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(flameRotate, { toValue: 0, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
        ])
      );
      flicker.start();
      return () => flicker.stop();
    }
  }, [isOnFire]);
  const rotation = flameRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-5deg", "0deg", "5deg"]
  });
  return /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.container, { transform: [{ scale: scaleAnim }] }] }, /* @__PURE__ */ React.createElement(Animated.View, { style: isOnFire ? { transform: [{ rotate: rotation }] } : void 0 }, /* @__PURE__ */ React.createElement(MaterialCommunityIcons, { name: "fire", size: 22, color: COLORS.streak })), /* @__PURE__ */ React.createElement(Text, { style: styles.count }, count, showGoal ? /* @__PURE__ */ React.createElement(Text, { style: styles.goal }, "/", goal) : null), showGoal && /* @__PURE__ */ React.createElement(View, { style: styles.goalTrack }, /* @__PURE__ */ React.createElement(View, { style: [styles.goalFill, { width: `${pct * 100}%` }] })));
}
const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 76,
    minHeight: 42,
    justifyContent: "center",
    backgroundColor: COLORS.streakBadgeSurface,
    borderWidth: 1,
    borderColor: COLORS.streakBadgeBorder,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 7
  },
  count: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.streak
  },
  goal: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.streak,
    opacity: 0.6
  },
  goalTrack: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 5,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.streakBadgeBorder,
    overflow: "hidden"
  },
  goalFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: COLORS.streak
  }
});
export {
  StreakBadge
};

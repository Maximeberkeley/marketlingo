import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as ExpoNotifications from "expo-notifications";
import { COLORS } from "../../lib/constants";
import { supabase } from "../../lib/supabase";
import { syncPushToken } from "../../lib/pushToken";
import { scheduleDailyFallbackReminders } from "../../lib/leoNudges";
const BELL = require("../../assets/onboarding/bell.png");
const APP_ICON = require("../../assets/icon.png");
function NotificationOnboarding({ visible, onComplete }) {
  const [isEnabling, setIsEnabling] = useState(false);
  const ring = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    let loop = null;
    let cancelled = false;
    rise.setValue(0);
    ring.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        rise.setValue(1);
        return;
      }
      Animated.spring(rise, { toValue: 1, damping: 16, stiffness: 140, delay: 250, useNativeDriver: true }).start();
      const swing = (to) => Animated.timing(ring, { toValue: to, duration: 90, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
      loop = Animated.loop(Animated.sequence([
        Animated.delay(500),
        swing(1),
        swing(-1),
        swing(0.6),
        swing(-0.6),
        swing(0),
        Animated.delay(2200)
      ]));
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [visible, ring, rise]);
  const handleEnable = async () => {
    setIsEnabling(true);
    try {
      const { status } = await ExpoNotifications.requestPermissionsAsync();
      const granted = status === "granted";
      if (granted) {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          await syncPushToken(data.user.id);
          await scheduleDailyFallbackReminders();
        }
      }
      onComplete(granted);
    } catch {
      onComplete(false);
    }
    setIsEnabling(false);
  };
  const rotate = ring.interpolate({ inputRange: [-1, 1], outputRange: ["-14deg", "14deg"] });
  return /* @__PURE__ */ React.createElement(Modal, { visible, transparent: true, animationType: "fade", onRequestClose: () => onComplete(false) }, /* @__PURE__ */ React.createElement(View, { style: styles.overlay }, /* @__PURE__ */ React.createElement(View, { style: styles.card }, /* @__PURE__ */ React.createElement(Animated.View, { style: { transform: [{ rotate }] } }, /* @__PURE__ */ React.createElement(Image, { source: BELL, style: styles.bell, resizeMode: "contain", accessibilityIgnoresInvertColors: true })), /* @__PURE__ */ React.createElement(
    Animated.View,
    {
      style: [styles.preview, { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }],
      accessible: true,
      accessibilityLabel: "Example reminder: Today's lesson is ready. Five minutes keeps your streak alive."
    },
    /* @__PURE__ */ React.createElement(Image, { source: APP_ICON, style: styles.previewIcon }),
    /* @__PURE__ */ React.createElement(View, { style: styles.previewText }, /* @__PURE__ */ React.createElement(View, { style: styles.previewTop }, /* @__PURE__ */ React.createElement(Text, { style: styles.previewApp }, "MarketLingo"), /* @__PURE__ */ React.createElement(Text, { style: styles.previewTime }, "now")), /* @__PURE__ */ React.createElement(Text, { style: styles.previewTitle }, "Today\u2019s lesson is ready"), /* @__PURE__ */ React.createElement(Text, { style: styles.previewBody, numberOfLines: 2 }, "Five minutes keeps your streak alive."))
  ), /* @__PURE__ */ React.createElement(Text, { style: styles.title }, "Let Leo remind you"), /* @__PURE__ */ React.createElement(Text, { style: styles.body }, "A nudge at your lesson time, and a heads-up before your streak runs out."), /* @__PURE__ */ React.createElement(TouchableOpacity, { style: [styles.primary, isEnabling && styles.primaryBusy], onPress: handleEnable, disabled: isEnabling, accessibilityRole: "button" }, isEnabling ? /* @__PURE__ */ React.createElement(ActivityIndicator, { color: COLORS.textOnAccent }) : /* @__PURE__ */ React.createElement(Text, { style: styles.primaryText }, "Turn on reminders")), /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.secondary, onPress: () => onComplete(false), disabled: isEnabling, accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.secondaryText }, "Not now")))));
}
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(5, 6, 10, 0.72)", justifyContent: "center", padding: 24 },
  card: { backgroundColor: COLORS.bg2, borderRadius: 28, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 16, alignItems: "center", borderWidth: 1, borderColor: COLORS.border },
  bell: { width: 112, height: 112 },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
    marginTop: 18,
    backgroundColor: COLORS.bg1,
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  previewIcon: { width: 38, height: 38, borderRadius: 9 },
  previewText: { flex: 1, minWidth: 0 },
  previewTop: { flexDirection: "row", justifyContent: "space-between" },
  previewApp: { fontSize: 12, fontWeight: "600", color: COLORS.textMuted },
  previewTime: { fontSize: 12, color: COLORS.textMuted },
  previewTitle: { fontSize: 15, fontWeight: "700", color: COLORS.textPrimary, marginTop: 1 },
  previewBody: { fontSize: 14, color: COLORS.textSecondary },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.textPrimary, textAlign: "center", marginTop: 22 },
  body: { fontSize: 16, lineHeight: 22, color: COLORS.textSecondary, textAlign: "center", marginTop: 8, maxWidth: 300 },
  primary: { alignSelf: "stretch", backgroundColor: COLORS.accent, borderRadius: 16, paddingVertical: 16, alignItems: "center", marginTop: 24 },
  primaryBusy: { opacity: 0.7 },
  primaryText: { color: COLORS.textOnAccent, fontSize: 17, fontWeight: "800" },
  secondary: { paddingVertical: 14, paddingHorizontal: 24 },
  secondaryText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: "600" }
});
export {
  NotificationOnboarding
};

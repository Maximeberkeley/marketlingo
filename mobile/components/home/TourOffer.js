import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, SHADOWS } from "../../lib/constants";
import { storage } from "../../lib/storage";
import { clearTourOffer, isTourOfferPending } from "../../lib/tourOffer";
import { triggerHaptic } from "../../lib/haptics";
import { LeoAnimated } from "../mascot/LeoAnimated";
import { FeatureTour } from "../onboarding/FeatureTour";
const DELAY_MS = 2500;
function TourOffer({ blocked, marketId, goal, onActiveChange }) {
  const [eligible, setEligible] = useState(false);
  const [offer, setOffer] = useState(false);
  const [touring, setTouring] = useState(false);
  useEffect(() => {
    let alive = true;
    void Promise.all([isTourOfferPending(), storage.hasSeenFeatureTour().catch(() => false)]).then(([pending, seen]) => {
      if (!alive) return;
      if (pending && !seen) setEligible(true);
      else if (pending) void clearTourOffer();
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    onActiveChange?.(eligible);
  }, [eligible]);
  useEffect(() => {
    if (!eligible || blocked || offer || touring) return;
    const t = setTimeout(() => setOffer(true), DELAY_MS);
    return () => clearTimeout(t);
  }, [eligible, blocked, offer, touring]);
  const finish = async () => {
    setOffer(false);
    setTouring(false);
    setEligible(false);
    await Promise.all([storage.setFeatureTourSeen().catch(() => {
    }), clearTourOffer()]);
  };
  if (!eligible) return null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Modal, { visible: offer && !blocked, transparent: true, animationType: "fade", onRequestClose: () => void finish() }, /* @__PURE__ */ React.createElement(View, { style: styles.scrim }, /* @__PURE__ */ React.createElement(View, { style: styles.card }, /* @__PURE__ */ React.createElement(LeoAnimated, { clip: "leo-wave-loop", size: 130, fallback: "waving" }), /* @__PURE__ */ React.createElement(Text, { style: styles.title }, "Want me to show you around?"), /* @__PURE__ */ React.createElement(Text, { style: styles.body }, "A quick tour of your course, practice and Leo. About 30 seconds."), /* @__PURE__ */ React.createElement(
    Pressable,
    {
      style: styles.primary,
      accessibilityRole: "button",
      onPress: () => {
        void triggerHaptic("medium");
        setOffer(false);
        setTouring(true);
      }
    },
    /* @__PURE__ */ React.createElement(Text, { style: styles.primaryText }, "Show me")
  ), /* @__PURE__ */ React.createElement(Pressable, { accessibilityRole: "button", hitSlop: 8, onPress: () => void finish() }, /* @__PURE__ */ React.createElement(Text, { style: styles.skip }, "Skip for now"))))), /* @__PURE__ */ React.createElement(FeatureTour, { visible: touring, marketId: marketId ?? null, goal: goal ?? "curiosity", onComplete: () => void finish() }));
}
const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(15, 17, 26, 0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 360, borderRadius: 26, backgroundColor: COLORS.bg2, padding: 22, alignItems: "center", ...SHADOWS.md },
  title: { marginTop: 10, fontSize: 22, lineHeight: 28, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center" },
  body: { marginTop: 6, fontSize: 15, lineHeight: 21, fontWeight: "600", color: COLORS.textSecondary, textAlign: "center" },
  primary: { marginTop: 18, alignSelf: "stretch", height: 54, borderRadius: 18, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", ...SHADOWS.accent },
  primaryText: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  skip: { marginTop: 14, fontSize: 15, fontWeight: "800", color: COLORS.textMuted }
});
export {
  TourOffer
};

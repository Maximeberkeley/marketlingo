import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Modal, StyleSheet, TouchableOpacity, useWindowDimensions, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "../../lib/constants";
import { getMarketName } from "../../lib/markets";
import { LeoAnimated } from "../mascot/LeoAnimated";
import { goalArt } from "../../lib/goalArt";
import { PROFILE_ART } from "../../lib/profileArt";
const PROMISES = {
  join_industry: { title: "Become interview-ready", body: "You\u2019ll learn the players, language, economics, and decisions insiders expect you to know." },
  invest: { title: "Build an investor\u2019s lens", body: "You\u2019ll learn valuation, market signals, risk, and how to defend an industry thesis." },
  build_startup: { title: "Find the opening", body: "You\u2019ll learn customer pain, business models, moats, regulation, and where new companies can win." },
  curiosity: { title: "See the whole industry", body: "You\u2019ll learn the breakthroughs, people, numbers, and forces shaping what happens next." }
};
const TAB_ART = 34;
const BIG_ART = 50;
const TOUR = [
  { art: require("../../assets/tabs/course-active.png"), size: TAB_ART, title: "Course is today\u2019s mission", body: "One focused lesson keeps your streak alive and moves your course forward." },
  { art: require("../../assets/onboarding/map.png"), size: BIG_ART, title: "Courses build the map", body: "Follow 180 days in order, or revisit any unlocked topic when you need it." },
  { art: require("../../assets/tabs/practice-active.png"), size: TAB_ART, title: "Practice builds instinct", practice: true, body: "Arena tests speed. Deep cases, Interview Lab, and Investment Lab test judgment." },
  { art: PROFILE_ART.interviewBrief, size: BIG_ART, title: "Notes keep your edge", body: "Save any insight mid-lesson and turn scattered facts into your own playbook." },
  { art: require("../../assets/tabs/you-active.png"), size: TAB_ART, title: "Your profile shows your progress", body: "Track XP, streaks, achievements, and every industry card you collect." }
];
function FeatureTour({ visible, marketId, goal = "curiosity", onComplete }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 740;
  const [index, setIndex] = useState(0);
  const [clip, setClip] = useState("leo-greet");
  const playTreatShown = useRef(false);
  const promise = PROMISES[goal || "curiosity"];
  const pages = useMemo(() => [
    { art: goalArt(goal)?.art ?? require("../../assets/onboarding/goal-curiosity.png"), size: 42, title: promise.title, body: `${promise.body} Your track is built around ${getMarketName(marketId || "aerospace")}.` },
    ...TOUR
  ], [marketId, promise, goal]);
  const page = pages[index];
  const last = index === pages.length - 1;
  useEffect(() => {
    if (visible) {
      playTreatShown.current = false;
      setClip("leo-greet");
    }
  }, [visible]);
  useEffect(() => {
    if (visible && last) setClip("leo-ready");
  }, [visible, last]);
  useEffect(() => {
    if (visible && "practice" in page && page.practice && !playTreatShown.current) {
      playTreatShown.current = true;
      setClip("leo-play");
    }
  }, [visible, page]);
  const settleLeo = useCallback(() => {
    if (visible) setClip("leo-idle-loop");
  }, [visible]);
  const finish = () => {
    setIndex(0);
    onComplete();
  };
  return /* @__PURE__ */ React.createElement(Modal, { visible, animationType: "fade", onRequestClose: finish }, /* @__PURE__ */ React.createElement(View, { style: [styles.root, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }] }, /* @__PURE__ */ React.createElement(View, { style: styles.topRow }, /* @__PURE__ */ React.createElement(Text, { style: styles.counter }, index + 1, " / ", pages.length), /* @__PURE__ */ React.createElement(TouchableOpacity, { onPress: finish, style: styles.skip }, /* @__PURE__ */ React.createElement(Text, { style: styles.skipText }, "Skip"))), /* @__PURE__ */ React.createElement(View, { style: styles.middleContent }, /* @__PURE__ */ React.createElement(View, { style: [styles.visual, compact && styles.visualCompact] }, /* @__PURE__ */ React.createElement(View, { style: styles.leoStage }, /* @__PURE__ */ React.createElement(LeoAnimated, { clip, size: 200, fallback: "idle", paused: !visible, onEnd: settleLeo }), /* @__PURE__ */ React.createElement(View, { style: styles.iconBadge }, /* @__PURE__ */ React.createElement(Image, { source: page.art, style: { width: page.size, height: page.size }, resizeMode: "contain" })))), /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, index === 0 ? "YOUR LEARNING PROMISE" : "MARKETLINGO IN 30 SECONDS"), /* @__PURE__ */ React.createElement(Text, { style: [styles.title, compact && styles.titleCompact] }, page.title), /* @__PURE__ */ React.createElement(Text, { style: [styles.body, compact && styles.bodyCompact] }, page.body)), /* @__PURE__ */ React.createElement(View, { style: styles.dots }, pages.map((_, dot) => /* @__PURE__ */ React.createElement(View, { key: dot, style: [styles.dot, dot === index && styles.dotActive] }))), /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.button, onPress: () => last ? finish() : setIndex((value) => value + 1) }, /* @__PURE__ */ React.createElement(Text, { style: styles.buttonText }, last ? "Start learning" : "Next"), /* @__PURE__ */ React.createElement(Feather, { name: last ? "check" : "arrow-right", size: 18, color: COLORS.bg0 }))));
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg0, paddingHorizontal: 24 },
  middleContent: { flex: 1, alignItems: "center", justifyContent: "center" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  counter: { color: COLORS.textMuted, fontWeight: "800", fontSize: 12 },
  skip: { paddingHorizontal: 8, paddingVertical: 8 },
  skipText: { color: COLORS.textSecondary, fontSize: 14, fontWeight: "700" },
  visual: { height: 300, flexShrink: 0, alignItems: "center", justifyContent: "center" },
  visualCompact: { height: 268 },
  leoStage: { width: 200, height: 200 },
  iconBadge: { position: "absolute", width: 62, height: 62, borderRadius: 31, right: -14, top: -4, backgroundColor: COLORS.accentSoft, alignItems: "center", justifyContent: "center" },
  eyebrow: { color: COLORS.accent, fontSize: 11, letterSpacing: 1.1, fontWeight: "900", textAlign: "center" },
  title: { width: "100%", maxWidth: 400, color: COLORS.textPrimary, fontSize: 29, lineHeight: 34, fontWeight: "900", textAlign: "center", marginTop: 10 },
  titleCompact: { fontSize: 26, lineHeight: 31, marginTop: 8 },
  body: { width: "100%", maxWidth: 400, color: COLORS.textSecondary, fontSize: 16, lineHeight: 23, textAlign: "center", marginTop: 12 },
  bodyCompact: { lineHeight: 22, marginTop: 10 },
  dots: { flexDirection: "row", justifyContent: "center", alignItems: "flex-end", gap: 6, paddingBottom: 22 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { width: 22, backgroundColor: COLORS.accentFill },
  button: { height: 56, borderRadius: 16, backgroundColor: COLORS.accentFill, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 9 },
  buttonText: { color: COLORS.bg0, fontSize: 17, fontWeight: "900" }
});
export {
  FeatureTour
};

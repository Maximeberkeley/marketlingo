import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, SHADOWS } from "../../lib/constants";
import { triggerCelebration, triggerHaptic } from "../../lib/haptics";
import { playSound } from "../../lib/sounds";
import { ConfettiBurst } from "../ui/ConfettiBurst";
const HERO = {
  aerospace: require("../../assets/mascot/leo_aerospace.png"),
  agtech: require("../../assets/mascot/leo_AgTech.png"),
  biotech: require("../../assets/mascot/leo_biotech.png"),
  cybersecurity: require("../../assets/mascot/leo_cybersecurity.png"),
  ev: require("../../assets/mascot/leo_ev.png"),
  fintech: require("../../assets/mascot/leo_fintech.png"),
  neuroscience: require("../../assets/mascot/leo_neuroscience.png"),
  robotics: require("../../assets/mascot/leo_robotics.png")
};
const DEFAULT_HERO = require("../../assets/mascot/leo-study.png");
const SHORT_SCREEN = 740;
function FirstLessonPlayer({ lesson, onComplete, onSkip }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [stage, setStage] = useState(0);
  const [stepDone, setStepDone] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const content = useRef(new Animated.Value(1)).current;
  const scroll = useRef(null);
  const moveTo = (next) => {
    content.setValue(0);
    setStepDone(false);
    setStage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(content, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const done = () => {
    setStepDone(true);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
  };
  const handsOnLabel = lesson.handsOn.kind === "reveal" ? "Explore" : lesson.handsOn.kind === "sort" ? "Sort" : "Order";
  return /* @__PURE__ */ React.createElement(View, { style: [styles.screen, { paddingTop: insets.top + 6 }] }, /* @__PURE__ */ React.createElement(ConfettiBurst, { show: celebrate, count: 30 }), /* @__PURE__ */ React.createElement(View, { style: styles.topBar }, /* @__PURE__ */ React.createElement(View, { style: styles.progressWrap, accessibilityLabel: `Step ${stage + 1} of 3` }, ["Guess", handsOnLabel, "Quiz"].map((label, index) => /* @__PURE__ */ React.createElement(View, { key: label, style: styles.progressItem }, /* @__PURE__ */ React.createElement(View, { style: [styles.progressTrack, index <= stage && styles.progressTrackActive] }), /* @__PURE__ */ React.createElement(Text, { style: [styles.progressLabel, index === stage && styles.progressLabelActive] }, label)))), /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.skipButton, onPress: onSkip, accessibilityRole: "button", accessibilityLabel: "Skip lesson" }, /* @__PURE__ */ React.createElement(Text, { style: styles.skipText }, "Skip"), /* @__PURE__ */ React.createElement(Feather, { name: "x", size: 16, color: COLORS.textSecondary }))), /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.flex, {
    opacity: content,
    transform: [{ translateY: content.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }]
  }] }, /* @__PURE__ */ React.createElement(ScrollView, { ref: scroll, contentContainerStyle: [styles.content, { paddingBottom: insets.bottom + 28 }], showsVerticalScrollIndicator: false }, /* @__PURE__ */ React.createElement(Tag, null, lesson.topic), stage === 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, lesson.guess.tag, " \xB7 CONCEPT 1/3"), /* @__PURE__ */ React.createElement(Text, { style: styles.title }, lesson.guess.title), /* @__PURE__ */ React.createElement(Image, { source: HERO[lesson.marketId] ?? DEFAULT_HERO, style: [styles.heroLeo, height < SHORT_SCREEN && styles.heroLeoShort], resizeMode: "contain" }), /* @__PURE__ */ React.createElement(Pick, { stage: lesson.guess, onDone: done }), stepDone && /* @__PURE__ */ React.createElement(Takeaway, { icon: "zap", text: lesson.guess.takeaway, source: lesson.guess.source }), /* @__PURE__ */ React.createElement(Primary, { label: "Continue", disabled: !stepDone, onPress: () => moveTo(1) })), stage === 1 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, lesson.handsOn.tag, " \xB7 CONCEPT 2/3"), /* @__PURE__ */ React.createElement(Text, { style: styles.title }, lesson.handsOn.title), lesson.handsOn.kind === "reveal" && /* @__PURE__ */ React.createElement(Reveal, { stage: lesson.handsOn, onDone: done }), lesson.handsOn.kind === "sort" && /* @__PURE__ */ React.createElement(Sort, { stage: lesson.handsOn, onDone: done }), lesson.handsOn.kind === "order" && /* @__PURE__ */ React.createElement(Order, { stage: lesson.handsOn, onDone: done }), stepDone && /* @__PURE__ */ React.createElement(Takeaway, { icon: "git-merge", text: lesson.handsOn.takeaway, source: lesson.handsOn.source }), /* @__PURE__ */ React.createElement(Primary, { label: "Ready for the quiz", disabled: !stepDone, onPress: () => moveTo(2) })), stage === 2 && /* @__PURE__ */ React.createElement(
    Quiz,
    {
      lesson,
      onCorrect: () => {
        setCelebrate(true);
        done();
      },
      solved: stepDone,
      onFinish: () => {
        void triggerHaptic("medium");
        onComplete();
      }
    }
  ))));
}
function Pick({ stage, onDone }) {
  const [picked, setPicked] = useState(null);
  const correctIndex = stage.options.findIndex((o) => o.correct);
  const stacked = stage.options.some((o) => o.label.length > 12);
  const choose = (index) => {
    if (picked !== null) return;
    setPicked(index);
    const right = index === correctIndex;
    void triggerHaptic(right ? "success" : "selection");
    void playSound(right ? "correct" : "tap");
    onDone();
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.promptCard }, /* @__PURE__ */ React.createElement(Text, { style: styles.promptLead }, "Make your guess"), /* @__PURE__ */ React.createElement(View, { style: [styles.chips, stacked && styles.chipsStacked] }, stage.options.map((option, index) => {
    const revealed = picked !== null;
    const isPicked = picked === index;
    const isRight = revealed && index === correctIndex;
    return /* @__PURE__ */ React.createElement(
      TouchableOpacity,
      {
        key: option.label,
        style: [styles.chip, stacked && styles.chipStacked, isPicked && styles.chipPicked, isRight && styles.chipRight],
        onPress: () => choose(index),
        disabled: revealed,
        accessibilityRole: "button",
        accessibilityState: { selected: isPicked }
      },
      /* @__PURE__ */ React.createElement(Text, { style: [styles.chipText, (isPicked || isRight) && styles.chipTextStrong] }, option.label),
      revealed && option.note ? /* @__PURE__ */ React.createElement(Text, { style: [styles.chipNote, isRight && styles.chipNoteRight] }, option.note) : null,
      isRight && /* @__PURE__ */ React.createElement(Feather, { name: "check-circle", size: 16, color: COLORS.success, style: stacked ? styles.chipIconStacked : styles.chipIcon })
    );
  })), picked !== null && /* @__PURE__ */ React.createElement(Text, { style: styles.verdict }, picked === correctIndex ? "Spot on!" : `Good guess. It\u2019s ${stage.options[correctIndex]?.label}.`));
}
function Reveal({ stage, onDone }) {
  const [open, setOpen] = useState(/* @__PURE__ */ new Set());
  const tap = (index) => {
    if (open.has(index)) return;
    const next = new Set(open).add(index);
    setOpen(next);
    void triggerHaptic("selection");
    void playSound("tap");
    if (next.size === stage.items.length) onDone();
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.handsOn }, /* @__PURE__ */ React.createElement(Text, { style: styles.instruction }, "Tap each one to see its job \xB7 ", open.size, "/", stage.items.length), stage.items.map((item, index) => {
    const shown = open.has(index);
    return /* @__PURE__ */ React.createElement(
      Pressable,
      {
        key: item.label,
        onPress: () => tap(index),
        accessibilityRole: "button",
        style: ({ pressed }) => [styles.revealCard, shown && styles.revealCardOpen, pressed && !shown && styles.pressed]
      },
      /* @__PURE__ */ React.createElement(View, { style: styles.revealHead }, /* @__PURE__ */ React.createElement(View, { style: [styles.revealDot, shown && styles.revealDotOpen] }, /* @__PURE__ */ React.createElement(Text, { style: [styles.revealDotText, shown && styles.revealDotTextOpen] }, index + 1)), /* @__PURE__ */ React.createElement(Text, { style: styles.revealLabel }, item.label), /* @__PURE__ */ React.createElement(Feather, { name: shown ? "check" : "plus", size: 18, color: shown ? COLORS.accent : COLORS.textMuted })),
      shown && /* @__PURE__ */ React.createElement(Text, { style: styles.revealDetail }, item.detail)
    );
  }));
}
function Sort({ stage, onDone }) {
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState(null);
  const shake = useRef(new Animated.Value(0)).current;
  const finished = at >= stage.items.length;
  const item = stage.items[Math.min(at, stage.items.length - 1)];
  const placed = stage.items.slice(0, at);
  const choose = (bucket) => {
    if (finished) return;
    if (bucket !== item.bucket) {
      setWrong(bucket);
      void triggerHaptic("warning");
      void playSound("wrong");
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerHaptic("success");
    void playSound("correct");
    const next = at + 1;
    setAt(next);
    if (next >= stage.items.length) onDone();
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.handsOn }, /* @__PURE__ */ React.createElement(Text, { style: styles.instruction }, finished ? "All sorted!" : `Tap where it belongs \xB7 ${at + 1}/${stage.items.length}`), !finished && /* @__PURE__ */ React.createElement(Animated.View, { style: [styles.sortCard, { transform: [{ translateX: shake }] }] }, /* @__PURE__ */ React.createElement(Text, { style: styles.sortItem }, item.label)), /* @__PURE__ */ React.createElement(View, { style: styles.buckets }, stage.buckets.map((bucket) => /* @__PURE__ */ React.createElement(View, { key: bucket, style: styles.bucketCol }, /* @__PURE__ */ React.createElement(
    TouchableOpacity,
    {
      style: [styles.bucket, wrong === bucket && styles.bucketWrong, finished && styles.bucketDone],
      onPress: () => choose(bucket),
      disabled: finished,
      accessibilityRole: "button"
    },
    /* @__PURE__ */ React.createElement(Text, { style: styles.bucketText, numberOfLines: 2 }, bucket)
  ), placed.filter((p) => p.bucket === bucket).map((p) => /* @__PURE__ */ React.createElement(View, { key: p.label, style: styles.placed }, /* @__PURE__ */ React.createElement(Text, { style: styles.placedText, numberOfLines: 2 }, p.label)))))), wrong && !finished && /* @__PURE__ */ React.createElement(Text, { style: styles.hint }, "Not ", wrong, ". Try another one."));
}
function Order({ stage, onDone }) {
  const shuffled = useMemo(() => {
    const order = [2, 0, 3, 1, 4, 5].filter((i) => i < stage.steps.length);
    return order.map((i) => stage.steps[i]);
  }, [stage.steps]);
  const [count, setCount] = useState(0);
  const [wrong, setWrong] = useState(null);
  const shake = useRef(new Animated.Value(0)).current;
  const finished = count >= stage.steps.length;
  const choose = (step) => {
    if (finished || stage.steps.indexOf(step) < count) return;
    if (step !== stage.steps[count]) {
      setWrong(step);
      void triggerHaptic("warning");
      void playSound("wrong");
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerHaptic("success");
    void playSound("correct");
    setCount(count + 1);
    if (count + 1 >= stage.steps.length) onDone();
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.handsOn }, /* @__PURE__ */ React.createElement(Text, { style: styles.instruction }, finished ? "In order!" : count === 0 ? "Tap what happens first" : "What comes next?"), /* @__PURE__ */ React.createElement(View, { style: styles.chain }, stage.steps.map((step, index) => /* @__PURE__ */ React.createElement(View, { key: step, style: [styles.slot, index < count && styles.slotFilled] }, /* @__PURE__ */ React.createElement(View, { style: [styles.slotNum, index < count && styles.slotNumFilled] }, /* @__PURE__ */ React.createElement(Text, { style: [styles.slotNumText, index < count && styles.slotNumTextFilled] }, index + 1)), /* @__PURE__ */ React.createElement(Text, { style: [styles.slotText, index >= count && styles.slotTextEmpty] }, index < count ? step : " ")))), !finished && /* @__PURE__ */ React.createElement(View, { style: styles.pool }, shuffled.filter((step) => stage.steps.indexOf(step) >= count).map((step) => /* @__PURE__ */ React.createElement(Animated.View, { key: step, style: wrong === step ? { transform: [{ translateX: shake }] } : void 0 }, /* @__PURE__ */ React.createElement(TouchableOpacity, { style: [styles.poolItem, wrong === step && styles.poolItemWrong], onPress: () => choose(step), accessibilityRole: "button" }, /* @__PURE__ */ React.createElement(Text, { style: styles.poolText }, step))))));
}
function Quiz({ lesson, onCorrect, solved, onFinish }) {
  const { quiz } = lesson;
  const [wrong, setWrong] = useState(null);
  const shake = useRef(new Animated.Value(0)).current;
  const answer = (index) => {
    if (solved) return;
    if (index !== quiz.answer) {
      setWrong(index);
      void triggerHaptic("warning");
      void playSound("wrong");
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerCelebration();
    void playSound("celebration");
    onCorrect();
  };
  return /* @__PURE__ */ React.createElement(Animated.View, { style: { transform: [{ translateX: shake }] } }, /* @__PURE__ */ React.createElement(Text, { style: styles.eyebrow }, "ONE LAST QUESTION \xB7 CONCEPT 3/3"), /* @__PURE__ */ React.createElement(Text, { style: styles.quizTitle }, quiz.question), /* @__PURE__ */ React.createElement(View, { style: styles.options }, quiz.options.map((option, index) => {
    const isWrong = wrong === index && !solved;
    const isCorrect = solved && index === quiz.answer;
    return /* @__PURE__ */ React.createElement(
      TouchableOpacity,
      {
        key: option,
        style: [styles.option, isWrong && styles.optionWrong, isCorrect && styles.optionCorrect],
        onPress: () => answer(index),
        disabled: solved,
        accessibilityRole: "button"
      },
      /* @__PURE__ */ React.createElement(View, { style: [styles.optionLetter, isWrong && styles.optionLetterWrong, isCorrect && styles.optionLetterCorrect] }, /* @__PURE__ */ React.createElement(Text, { style: styles.optionLetterText }, String.fromCharCode(65 + index))),
      /* @__PURE__ */ React.createElement(Text, { style: styles.optionText }, option),
      isCorrect && /* @__PURE__ */ React.createElement(Feather, { name: "check-circle", size: 20, color: COLORS.success })
    );
  })), wrong !== null && !solved && /* @__PURE__ */ React.createElement(Text, { style: styles.hint }, "Not quite. ", quiz.hint), solved && /* @__PURE__ */ React.createElement(View, { style: styles.explanation }, /* @__PURE__ */ React.createElement(Text, { style: styles.explanationTitle }, "Aha!"), /* @__PURE__ */ React.createElement(Text, { style: styles.explanationText }, quiz.aha), /* @__PURE__ */ React.createElement(SourceLink, { source: quiz.source })), /* @__PURE__ */ React.createElement(Primary, { label: "Claim my reward", disabled: !solved, onPress: onFinish }));
}
function runShake(value) {
  value.setValue(0);
  Animated.sequence([
    Animated.timing(value, { toValue: 8, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: -8, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: 5, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: 0, duration: 55, useNativeDriver: true })
  ]).start();
}
function Tag({ children }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.tag }, /* @__PURE__ */ React.createElement(Text, { style: styles.tagText }, children));
}
function SourceLink({ source }) {
  return /* @__PURE__ */ React.createElement(Pressable, { onPress: () => void Linking.openURL(source.url).catch(() => {
  }), accessibilityRole: "link", hitSlop: 6, style: styles.source }, /* @__PURE__ */ React.createElement(Feather, { name: "external-link", size: 12, color: COLORS.textMuted }), /* @__PURE__ */ React.createElement(Text, { style: styles.sourceText, numberOfLines: 1 }, "Source: ", source.label));
}
function Takeaway({ text, icon, source }) {
  return /* @__PURE__ */ React.createElement(View, { style: styles.takeaway }, /* @__PURE__ */ React.createElement(Feather, { name: icon, size: 20, color: COLORS.accent }), /* @__PURE__ */ React.createElement(View, { style: styles.flex }, /* @__PURE__ */ React.createElement(Text, { style: styles.takeawayText }, text), /* @__PURE__ */ React.createElement(SourceLink, { source })));
}
function Primary({ label, disabled, onPress }) {
  return /* @__PURE__ */ React.createElement(TouchableOpacity, { style: [styles.primary, disabled && styles.primaryDisabled], disabled, onPress, activeOpacity: 0.86 }, /* @__PURE__ */ React.createElement(Text, { style: styles.primaryText }, label), /* @__PURE__ */ React.createElement(Feather, { name: "arrow-right", size: 18, color: COLORS.textOnAccent }));
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.bg0 },
  pressed: { opacity: 0.8 },
  topBar: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 18, paddingVertical: 10 },
  progressWrap: { flex: 1, flexDirection: "row", gap: 6 },
  progressItem: { flex: 1, gap: 5 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: COLORS.bg2 },
  progressTrackActive: { backgroundColor: COLORS.accentFill },
  progressLabel: { fontSize: 10, color: COLORS.textMuted, textAlign: "center", fontWeight: "600" },
  progressLabelActive: { color: COLORS.accent, fontWeight: "800" },
  skipButton: { flexDirection: "row", alignItems: "center", gap: 3, paddingVertical: 2 },
  skipText: { fontSize: 13, fontWeight: "700", color: COLORS.textSecondary },
  content: { paddingHorizontal: 20, paddingTop: 18 },
  tag: { alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: COLORS.accentSoft, marginBottom: 10 },
  tagText: { fontSize: 10, fontWeight: "900", color: COLORS.accent, letterSpacing: 1 },
  eyebrow: { fontSize: 11, fontWeight: "800", color: COLORS.textMuted, marginBottom: 6 },
  title: { fontSize: 27, lineHeight: 33, fontWeight: "900", color: COLORS.textPrimary },
  heroLeo: { width: 170, height: 170, alignSelf: "center", marginVertical: 8 },
  heroLeoShort: { width: 110, height: 110, marginVertical: 4 },
  promptCard: { backgroundColor: COLORS.bg2, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, padding: 16, ...SHADOWS.sm },
  promptLead: { fontSize: 11, fontWeight: "800", color: COLORS.accent, marginBottom: 12, textTransform: "uppercase" },
  chips: { flexDirection: "row", gap: 8 },
  chipsStacked: { flexDirection: "column" },
  chip: { flex: 1, minHeight: 68, borderRadius: 14, backgroundColor: COLORS.bg1, borderWidth: 2, borderColor: COLORS.border, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, paddingVertical: 8 },
  chipStacked: { flex: 0, minHeight: 54, alignItems: "flex-start", paddingHorizontal: 14, paddingRight: 36 },
  chipPicked: { backgroundColor: COLORS.accentSoft, borderColor: COLORS.accent },
  chipRight: { backgroundColor: COLORS.successSoft, borderColor: COLORS.success },
  chipText: { fontSize: 15, fontWeight: "800", color: COLORS.textPrimary, textAlign: "center" },
  chipTextStrong: { color: COLORS.textPrimary },
  chipNote: { fontSize: 11, color: COLORS.textMuted, marginTop: 3, fontWeight: "700" },
  chipNoteRight: { color: COLORS.success, fontWeight: "900" },
  chipIcon: { position: "absolute", top: 6, right: 6 },
  chipIconStacked: { position: "absolute", right: 12, top: "50%", marginTop: -8 },
  verdict: { marginTop: 12, fontSize: 14, fontWeight: "800", color: COLORS.textSecondary, textAlign: "center" },
  handsOn: { marginTop: 18, gap: 10 },
  instruction: { fontSize: 12, fontWeight: "800", color: COLORS.accent, textTransform: "uppercase", letterSpacing: 0.4 },
  revealCard: { borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, backgroundColor: COLORS.bg2, padding: 14 },
  revealCardOpen: { borderColor: COLORS.accent, backgroundColor: COLORS.accentSoft },
  revealHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  revealDot: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg1 },
  revealDotOpen: { backgroundColor: COLORS.accentFill },
  revealDotText: { fontSize: 13, fontWeight: "900", color: COLORS.textSecondary },
  revealDotTextOpen: { color: COLORS.textOnAccent },
  revealLabel: { flex: 1, fontSize: 17, fontWeight: "900", color: COLORS.textPrimary },
  revealDetail: { marginTop: 8, marginLeft: 42, fontSize: 14, lineHeight: 20, fontWeight: "600", color: COLORS.textSecondary },
  sortCard: { minHeight: 92, borderRadius: 20, backgroundColor: COLORS.bg2, borderWidth: 2, borderColor: COLORS.accent, alignItems: "center", justifyContent: "center", padding: 16, ...SHADOWS.sm },
  sortItem: { fontSize: 21, lineHeight: 27, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center" },
  buckets: { flexDirection: "row", gap: 8, marginTop: 4 },
  bucketCol: { flex: 1, gap: 6 },
  bucket: { minHeight: 58, borderRadius: 14, backgroundColor: COLORS.accentFill, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, ...SHADOWS.accent },
  bucketWrong: { backgroundColor: COLORS.error },
  bucketDone: { opacity: 0.55 },
  bucketText: { fontSize: 14, fontWeight: "900", color: COLORS.textOnAccent, textAlign: "center" },
  placed: { borderRadius: 10, backgroundColor: COLORS.successSoft, borderWidth: 1, borderColor: COLORS.success, paddingHorizontal: 8, paddingVertical: 6 },
  placedText: { fontSize: 12, lineHeight: 16, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center" },
  chain: { gap: 6 },
  slot: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46, borderRadius: 14, borderWidth: 2, borderStyle: "dashed", borderColor: COLORS.border, paddingHorizontal: 10, paddingVertical: 8 },
  slotFilled: { borderStyle: "solid", borderColor: COLORS.success, backgroundColor: COLORS.successSoft },
  slotNum: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg2 },
  slotNumFilled: { backgroundColor: COLORS.success },
  slotNumText: { fontSize: 12, fontWeight: "900", color: COLORS.textMuted },
  slotNumTextFilled: { color: "#FFFFFF" },
  slotText: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: "700", color: COLORS.textPrimary },
  slotTextEmpty: { color: COLORS.textMuted },
  pool: { gap: 8, marginTop: 8 },
  poolItem: { minHeight: 52, borderRadius: 14, backgroundColor: COLORS.bg2, borderWidth: 2, borderColor: COLORS.border, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 10, ...SHADOWS.sm },
  poolItemWrong: { borderColor: COLORS.error, backgroundColor: COLORS.errorSoft },
  poolText: { fontSize: 15, lineHeight: 20, fontWeight: "800", color: COLORS.textPrimary },
  takeaway: { flexDirection: "row", gap: 12, backgroundColor: COLORS.accentSoft, borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1, borderColor: COLORS.border },
  takeawayText: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary, fontWeight: "600" },
  source: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
  sourceText: { flex: 1, fontSize: 11, fontWeight: "700", color: COLORS.textMuted },
  primary: { minHeight: 56, borderRadius: 16, marginTop: 22, paddingHorizontal: 18, backgroundColor: COLORS.accentFill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, ...SHADOWS.accent },
  primaryDisabled: { opacity: 0.35 },
  primaryText: { fontSize: 16, fontWeight: "800", color: COLORS.textOnAccent, textAlign: "center" },
  quizTitle: { fontSize: 24, lineHeight: 31, fontWeight: "900", color: COLORS.textPrimary, marginBottom: 18 },
  options: { gap: 10 },
  option: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, backgroundColor: COLORS.bg2, padding: 13 },
  optionWrong: { borderColor: COLORS.error, backgroundColor: COLORS.errorSoft },
  optionCorrect: { borderColor: COLORS.success, backgroundColor: COLORS.successSoft },
  optionLetter: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg1 },
  optionLetterWrong: { backgroundColor: COLORS.errorSoft },
  optionLetterCorrect: { backgroundColor: COLORS.successSoft },
  optionLetterText: { fontSize: 13, fontWeight: "900", color: COLORS.textSecondary },
  optionText: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: "600", color: COLORS.textPrimary },
  hint: { marginTop: 12, color: COLORS.error, fontSize: 13, lineHeight: 19, fontWeight: "700" },
  explanation: { marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: COLORS.successSoft, borderWidth: 1, borderColor: COLORS.success },
  explanationTitle: { fontSize: 18, fontWeight: "900", color: COLORS.success, marginBottom: 4 },
  explanationText: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary }
});
export {
  FirstLessonPlayer,
  SHORT_SCREEN
};

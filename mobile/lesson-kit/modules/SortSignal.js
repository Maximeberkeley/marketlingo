import { stepScore } from "../screens/lessonCredit";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated, PanResponder } from "react-native";
import { tokens } from "../theme/tokens";
import { Prompt, shuffle, tick, useShake } from "./shared";
import { ColorText } from "../components/ColorText";
import { shortLabel } from "../text";
function SortSignal({ exercise, phase, onChange }) {
  const order = useMemo(() => shuffle(exercise.items.map((_, i) => i)), [exercise.id]);
  const [cursor, setCursor] = useState(0);
  const [placed, setPlaced] = useState([]);
  const [wrongs, setWrongs] = useState(0);
  const [why, setWhy] = useState(null);
  const bucketRects = useRef([]);
  const bucketRefs = useRef([]);
  const cardRect = useRef(null);
  const cardRef = useRef(null);
  const measure = (node, store) => {
    node?.measureInWindow?.((x, y, width, height) => {
      if (width && height) store({ x, y, width, height });
    });
  };
  const [hover, setHover] = useState(null);
  const pan = useRef(new Animated.ValueXY()).current;
  const { shake, translateX } = useShake();
  const itemIndex = order[cursor];
  const item = exercise.items[itemIndex];
  const done = cursor >= order.length;
  const reviewing = phase === "feedback" && placed.length === 0;
  const phaseRef = useRef(phase);
  const doneRef = useRef(false);
  const itemRef = useRef(item);
  const bucketsRef = useRef(exercise.buckets);
  const shakeRef = useRef(shake);
  phaseRef.current = phase;
  doneRef.current = done;
  itemRef.current = item;
  bucketsRef.current = exercise.buckets;
  shakeRef.current = shake;
  useEffect(() => {
    setCursor(0);
    setPlaced([]);
    setWrongs(0);
    setWhy(null);
    pan.setValue({ x: 0, y: 0 });
    onChange({ canCheck: false, isCorrect: false });
  }, [exercise.id]);
  useEffect(() => {
    if (done) onChange({ canCheck: true, isCorrect: wrongs === 0, score: stepScore(exercise.items.length, wrongs), slips: wrongs });
  }, [done, wrongs]);
  const SLOP = 16;
  const bucketAt = (pageX, pageY) => {
    for (let i = 0; i < bucketsRef.current.length; i++) {
      const r = bucketRects.current[i];
      if (!r) continue;
      if (pageX >= r.x - SLOP && pageX <= r.x + r.width + SLOP && pageY >= r.y - SLOP && pageY <= r.y + r.height + SLOP) return i;
    }
    return null;
  };
  const dropPoint = (g) => {
    if (g.moveX || g.moveY) return { x: g.moveX, y: g.moveY };
    const base = cardRect.current;
    return base ? { x: base.x + base.width / 2 + g.dx, y: base.y + base.height / 2 + g.dy } : null;
  };
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => phaseRef.current === "answering" && !doneRef.current,
      onMoveShouldSetPanResponder: (_event, gesture) => phaseRef.current === "answering" && !doneRef.current && (Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3),
      onPanResponderGrant: () => {
        pan.stopAnimation();
        measure(cardRef.current, (r) => cardRect.current = r);
        bucketRefs.current.forEach((node, i) => measure(node, (r) => bucketRects.current[i] = r));
      },
      onPanResponderTerminate: () => {
        setHover(null);
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      },
      onPanResponderMove: (e, g) => {
        pan.setValue({ x: g.dx, y: g.dy });
        const p = dropPoint(g);
        if (p) setHover(bucketAt(p.x, p.y));
      },
      onPanResponderRelease: (e, g) => {
        const p = dropPoint(g);
        const target = p ? bucketAt(p.x, p.y) : null;
        setHover(null);
        if (target === null) {
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
          return;
        }
        const currentItem = itemRef.current;
        if (!currentItem) return;
        const right = target === currentItem.bucket;
        tick(right);
        if (right) {
          setPlaced((p2) => [...p2, target]);
          setWhy(null);
          pan.setValue({ x: 0, y: 0 });
          setCursor((c) => c + 1);
        } else {
          setWrongs((w) => w + 1);
          setWhy(currentItem.why || `That one belongs in "${bucketsRef.current[currentItem.bucket]}".`);
          shakeRef.current();
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        }
      },
      onPanResponderTerminationRequest: () => false
    })
  ).current;
  return /* @__PURE__ */ React.createElement(View, { style: styles.wrap }, /* @__PURE__ */ React.createElement(Prompt, { eyebrow: "Sort the signal", text: exercise.prompt }), /* @__PURE__ */ React.createElement(View, { style: styles.stage }, !done && !reviewing && item ? (
    // Shake runs on the native driver and drag on JS: keep them on separate views,
    // because mixing both drivers in one transform crashes release builds.
    /* @__PURE__ */ React.createElement(Animated.View, { style: { transform: [{ translateX }] } }, /* @__PURE__ */ React.createElement(
      Animated.View,
      {
        ...responder.panHandlers,
        ref: (node) => {
          cardRef.current = node;
        },
        onLayout: () => measure(cardRef.current, (r) => cardRect.current = r),
        style: [
          styles.card,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }] }
        ]
      },
      /* @__PURE__ */ React.createElement(ColorText, { text: item.text, style: styles.cardText, maxSentences: 1, maxLength: 90 }),
      /* @__PURE__ */ React.createElement(Text, { style: styles.hint }, "Drag me")
    ))
  ) : /* @__PURE__ */ React.createElement(View, { style: styles.cardDone }, /* @__PURE__ */ React.createElement(Text, { style: styles.cardDoneText }, wrongs === 0 && !reviewing ? "Clean sweep \u2014 every call was right." : "All sorted."))), !!why && /* @__PURE__ */ React.createElement(Text, { style: styles.why }, why), /* @__PURE__ */ React.createElement(View, { style: styles.buckets }, exercise.buckets.map((b, i) => {
    const count = reviewing ? exercise.items.filter((it) => it.bucket === i).length : placed.filter((p) => p === i).length;
    const active = hover === i;
    return /* @__PURE__ */ React.createElement(
      View,
      {
        key: b,
        ref: (node) => {
          bucketRefs.current[i] = node;
        },
        onLayout: () => measure(bucketRefs.current[i], (r) => bucketRects.current[i] = r),
        style: [styles.bucket, active && styles.bucketActive]
      },
      /* @__PURE__ */ React.createElement(Text, { style: [styles.bucketLabel, active && styles.bucketLabelActive] }, shortLabel(b)),
      /* @__PURE__ */ React.createElement(Text, { style: styles.bucketCount }, count > 0 ? `${count}` : "")
    );
  })), /* @__PURE__ */ React.createElement(Text, { style: styles.progress }, reviewing ? order.length : Math.min(cursor, order.length), " / ", order.length, " sorted"));
}
const styles = StyleSheet.create({
  wrap: { flex: 1 },
  stage: { minHeight: 150, justifyContent: "center" },
  card: {
    backgroundColor: tokens.color.card,
    borderRadius: tokens.radius.lg,
    borderWidth: 2,
    borderColor: tokens.color.borderStrong,
    padding: tokens.space.lg,
    gap: tokens.space.sm,
    shadowColor: "#1A1F36",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4
  },
  cardText: { fontSize: tokens.font.body + 1, fontWeight: "700", color: tokens.color.text, lineHeight: 23 },
  hint: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: tokens.color.textMuted },
  cardDone: {
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.correctSoft,
    padding: tokens.space.lg
  },
  cardDoneText: { fontSize: tokens.font.body, fontWeight: "800", color: tokens.color.correctDark },
  why: {
    fontSize: tokens.font.caption + 1,
    color: tokens.color.incorrectDark,
    fontWeight: "600",
    marginBottom: tokens.space.sm
  },
  buckets: { flexDirection: "row", gap: tokens.space.sm, marginTop: tokens.space.lg },
  bucket: {
    flex: 1,
    minHeight: 92,
    borderRadius: tokens.radius.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: tokens.color.borderStrong,
    backgroundColor: tokens.color.surface,
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.space.sm,
    gap: 4
  },
  bucketActive: {
    borderColor: tokens.color.accent,
    backgroundColor: tokens.color.accentSoft,
    borderStyle: "solid"
  },
  bucketLabel: {
    fontSize: tokens.font.caption,
    fontWeight: "800",
    color: tokens.color.textSecondary,
    textAlign: "center"
  },
  bucketLabelActive: { color: tokens.color.accentDark },
  bucketCount: { fontSize: tokens.font.body, fontWeight: "900", color: tokens.color.accent },
  progress: {
    fontSize: tokens.font.caption,
    color: tokens.color.textMuted,
    fontWeight: "700",
    textAlign: "center",
    marginTop: tokens.space.md
  }
});
export {
  SortSignal
};

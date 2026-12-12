import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { triggerCelebration, triggerHaptic } from "../lib/haptics";
import { localDateString } from "../lib/dayMath";
import { trackEvent } from "../lib/analytics";
import { ADVENT, adventLine, adventRunning, doorNumber, doorState, doorsReady, isLastDoor } from "../lib/advent";
import { STREAK_FREEZE_ID, cosmetic } from "../lib/shopCatalog";
import { useAdvent } from "../hooks/useAdvent";
import { useShop } from "../hooks/useShop";
import { ItemArt, ShopIcon } from "../components/shop/ItemArt";
import { LeoAvatar } from "../components/shop/LeoAvatar";
import { Flask } from "../components/shop/ShopKit";
import { Float, Pop, PressScale, Rise, useReduceMotion } from "../components/shop/Motion";
import { ConfettiBurst, GiftFace, LightString, Moon, OrnamentRow, ReadyGlow, SnowDrift, Snowfall, Sparkles, Wiggle, XMAS, doorColors } from "../components/shop/Festive";
import { Sunburst, Twinkles } from "../components/shop/Scene";
import { ChunkyButton } from "../components/social/ChunkyButton";
const fmt = (n) => n.toLocaleString("en-US");
const ERRORS = {
  not_yet: "That door opens on its day.",
  lesson_first: "Finish today's lesson first, then come back for your door.",
  ended: "The calendar has closed for this year.",
  unavailable: "The calendar is not open yet. Try again soon."
};
function Prize({ door, size }) {
  if (!door.items.length) {
    return /* @__PURE__ */ React.createElement(View, { style: { alignItems: "center" } }, /* @__PURE__ */ React.createElement(Flask, { size: size * 0.42, color: XMAS.gold }), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: { fontSize: size * 0.24, fontWeight: "900", color: "#FFFFFF" } }, `+${door.xp}`));
  }
  if (door.items[0] === STREAK_FREEZE_ID) return /* @__PURE__ */ React.createElement(ShopIcon, { id: "streak-freeze", size: size * 0.74 });
  if (door.items.length > 1) {
    const look = Object.fromEntries(door.items.map((id) => [cosmetic(id)?.slot ?? "hat", id]));
    return /* @__PURE__ */ React.createElement(LeoAvatar, { look, size: size * 0.86, bg: "transparent" });
  }
  const item = cosmetic(door.items[0]);
  return item ? /* @__PURE__ */ React.createElement(ItemArt, { item, size: size * 0.86, showTag: false }) : null;
}
function Door({ door, state, width, height, onPress, canOpen = true }) {
  const last = isLastDoor(door.day);
  const n = doorNumber(door.day);
  const label = state === "opened" ? `Door ${n}, opened` : state === "ready" ? `Door ${n}, ready to open` : `Door ${n}, opens December ${n}`;
  if (state === "opened") {
    const c = doorColors(n, last);
    return /* @__PURE__ */ React.createElement(PressScale, { onPress, accessibilityLabel: label }, /* @__PURE__ */ React.createElement(View, { style: [styles.opened, { width, height }] }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: ["rgba(255,243,196,0.16)", "rgba(255,243,196,0.03)"], style: StyleSheet.absoluteFill }), /* @__PURE__ */ React.createElement(View, { style: [styles.scrap, { backgroundColor: c.face, left: -10, top: -10, transform: [{ rotate: "40deg" }] }] }), /* @__PURE__ */ React.createElement(View, { style: [styles.scrap, { backgroundColor: c.face, right: -12, bottom: -12, transform: [{ rotate: "25deg" }] }] }), /* @__PURE__ */ React.createElement(Prize, { door, size: Math.min(width, height) }), /* @__PURE__ */ React.createElement(View, { style: styles.dayChip }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: styles.dayChipText }, n))));
  }
  const gift = /* @__PURE__ */ React.createElement(GiftFace, { w: width, h: height, n, last, dim: state === "locked", open: state === "ready" && canOpen, note: last ? state === "ready" && canOpen ? "OPEN THE BIG ONE" : "THE BIG ONE" : void 0 });
  return /* @__PURE__ */ React.createElement(PressScale, { onPress, accessibilityLabel: label }, state === "ready" ? /* @__PURE__ */ React.createElement(View, null, /* @__PURE__ */ React.createElement(ReadyGlow, { w: width, h: height }), /* @__PURE__ */ React.createElement(Wiggle, { phase: n % 4 * 260 }, gift), /* @__PURE__ */ React.createElement(Sparkles, { w: width, h: height })) : last ? /* @__PURE__ */ React.createElement(View, null, gift, /* @__PURE__ */ React.createElement(Sparkles, { w: width, h: height, spots: [[0.08, 0.25, 12], [0.93, 0.35, 14], [0.8, 0.85, 10]] })) : gift);
}
function Opening({ door, got, busy, error, onDone, onWear }) {
  const reduce = useReduceMotion();
  const swing = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 96, 260);
  const revealed = !!got;
  const [burst, setBurst] = useState(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setSettled(true), reduce ? 0 : 1e3);
    return () => clearTimeout(t);
  }, [revealed, reduce]);
  useEffect(() => {
    if (reduce || revealed || error) return;
    const step = (to) => Animated.timing(shake, { toValue: to, duration: 70, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(-1), step(1), step(-1), step(0), Animated.delay(260)]));
    loop.start();
    return () => loop.stop();
  }, [reduce, revealed, error, shake]);
  useEffect(() => {
    if (!revealed) return;
    if (reduce) {
      swing.setValue(1);
      setBurst(true);
      return;
    }
    const step = (to) => Animated.timing(shake, { toValue: to, duration: 60, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    Animated.sequence([
      step(1),
      step(-1),
      step(1),
      step(0),
      Animated.timing(swing, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    ]).start();
    const t = setTimeout(() => setBurst(true), 420);
    return () => clearTimeout(t);
  }, [revealed, reduce, swing, shake]);
  const n = doorNumber(door.day);
  const names = (got?.items ?? []).map((id) => id === STREAK_FREEZE_ID ? "Streak Freeze" : cosmetic(id)?.name ?? "A gift");
  const title = !got ? `Door ${n}` : names.length ? names.join(" and ") : `+${fmt(got.xp)} XP`;
  const sub = !got ? busy ? "Unwrapping..." : "" : got.swapped.length ? `You already own ${got.swapped.length > 1 ? "these" : "this"}, so here is ${fmt(got.xp)} XP instead.` : names.length ? got.xp > 0 ? `Plus ${fmt(got.xp)} XP to spend.` : "Yours to keep." : "XP to spend in the Shop.";
  return /* @__PURE__ */ React.createElement(View, { style: styles.overlay }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: XMAS.night, style: StyleSheet.absoluteFill }), /* @__PURE__ */ React.createElement(Snowfall, { w: width, h: height, count: 18 }), /* @__PURE__ */ React.createElement(View, { style: { width: size, height: size, alignItems: "center", justifyContent: "center" } }, revealed && /* @__PURE__ */ React.createElement(Sunburst, { size: size * 2.3, cx: size / 2, cy: size / 2, color: "#FDE68A", opacity: 0.6, period: 16e3 }), /* @__PURE__ */ React.createElement(View, { style: [styles.frame, { width: size, height: size }] }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: ["#2B4BA8", "#122A6E"], style: StyleSheet.absoluteFill }), /* @__PURE__ */ React.createElement(View, { style: [styles.frameGlow, { width: size * 0.8, height: size * 0.8, borderRadius: size * 0.4 }] }), revealed && /* @__PURE__ */ React.createElement(Pop, { delay: reduce ? 0 : 520 }, /* @__PURE__ */ React.createElement(Prize, { door: { ...door, xp: got.xp, items: got.items }, size }))), revealed && /* @__PURE__ */ React.createElement(Sparkles, { w: size, h: size, spots: [[-0.08, 0.1, 22], [1.08, 0.2, 18], [1.02, 0.95, 24], [-0.04, 0.85, 16], [0.5, -0.1, 14]] }), /* @__PURE__ */ React.createElement(ConfettiBurst, { fire: burst, size }), /* @__PURE__ */ React.createElement(
    Animated.View,
    {
      pointerEvents: "none",
      style: { position: "absolute", width: size, height: size, opacity: swing.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }), transform: [
        { perspective: 900 },
        { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ["-4deg", "4deg"] }) },
        { translateX: -size / 2 },
        { rotateY: swing.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-105deg"] }) },
        { translateX: size / 2 }
      ] }
    },
    /* @__PURE__ */ React.createElement(GiftFace, { w: size, h: size, n, last: isLastDoor(door.day), radius: 28 })
  )), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.gotKicker }, isLastDoor(door.day) ? "DOOR 24 \xB7 MERRY CHRISTMAS" : `DOOR ${n} \xB7 DECEMBER ${n}`), revealed ? /* @__PURE__ */ React.createElement(Pop, { delay: reduce ? 0 : 800 }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: [styles.gotTitle, isLastDoor(door.day) && { color: XMAS.gold }] }, title)) : /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: [styles.gotTitle, { marginTop: 4 }] }, title), error ? /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.gotSub }, ERRORS[error] ?? "That did not go through. Try again.") : sub && (!revealed || settled) ? revealed ? /* @__PURE__ */ React.createElement(Pop, null, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.gotSub }, sub)) : /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.gotSub }, sub) : /* @__PURE__ */ React.createElement(Text, { style: styles.gotSub }, " "), (revealed && settled || error) && /* @__PURE__ */ React.createElement(View, { style: styles.gotButtons }, onWear && revealed && /* @__PURE__ */ React.createElement(ChunkyButton, { label: "Wear it now", tone: "gold", onPress: onWear, height: 52, haptic: true }), /* @__PURE__ */ React.createElement(ChunkyButton, { label: error ? "Close" : onWear ? "Later" : "Merry!", onPress: onDone, height: 52 })));
}
function AdventScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const advent = useAdvent();
  const shop = useShop();
  const [today, setToday] = useState(() => localDateString());
  const [active, setActive] = useState(null);
  const [got, setGot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  useFocusEffect(useCallback(() => {
    void advent.refresh();
  }, [advent.refresh]));
  useEffect(() => {
    const t = setInterval(() => setToday(localDateString()), 3e4);
    return () => clearInterval(t);
  }, []);
  const gap = 10;
  const cell = Math.floor((width - 40 - gap * 2) / 3);
  const small = useMemo(() => ADVENT.doors.filter((d) => !isLastDoor(d.day)), []);
  const last = ADVENT.doors[ADVENT.doors.length - 1];
  const ready = doorsReady(today, advent.isOpened);
  const openedCount = ADVENT.doors.filter((d) => advent.isOpened(d.day)).length;
  const press = async (door) => {
    const s = doorState(door.day, today, advent.isOpened);
    if (s === "locked") {
      triggerHaptic("warning");
      setNote(adventRunning(today) ? `Door ${doorNumber(door.day)} opens on December ${doorNumber(door.day)}.` : "The first door opens on December 12.");
      return;
    }
    if (s === "ready" && !advent.lessonToday) {
      triggerHaptic("warning");
      setNote("Finish today's lesson first, then your door opens.");
      return;
    }
    setNote(null);
    setError(null);
    setActive(door);
    if (s === "opened") {
      setGot(advent.opened[door.day]);
      return;
    }
    setGot(null);
    setBusy(true);
    const r = await advent.open(door.day);
    setBusy(false);
    if (r.ok) {
      setGot(r.got);
      void (isLastDoor(door.day) ? triggerCelebration() : triggerHaptic("success"));
    } else setError(r.error);
  };
  const wearable = (got?.items ?? []).map((id) => cosmetic(id)).filter((c) => !!c);
  const wear = async () => {
    for (const c of wearable) await shop.equip(c.slot, c.id);
    setActive(null);
    setNote("Looking good. Leo is wearing it.");
  };
  return /* @__PURE__ */ React.createElement(View, { style: styles.root }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: XMAS.night, style: StyleSheet.absoluteFill }), /* @__PURE__ */ React.createElement(Twinkles, { w: width, h: 420, color: "#FDE68A", points: STARS }), /* @__PURE__ */ React.createElement(View, { style: [styles.header, { paddingTop: insets.top + 8 }] }, /* @__PURE__ */ React.createElement(TouchableOpacity, { onPress: () => router.back(), hitSlop: 12, style: styles.close, accessibilityRole: "button", accessibilityLabel: "Close" }, /* @__PURE__ */ React.createElement(Feather, { name: "x", size: 22, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: styles.count, accessibilityLabel: `${openedCount} of ${ADVENT.doors.length} doors opened` }, /* @__PURE__ */ React.createElement(ShopIcon, { id: "gift-box", size: 18 }), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.countText }, `${openedCount} / ${ADVENT.doors.length}`))), /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: [styles.moon, { top: insets.top + 62 }] }, /* @__PURE__ */ React.createElement(Moon, { size: 38 })), /* @__PURE__ */ React.createElement(LightString, { w: width }), /* @__PURE__ */ React.createElement(ScrollView, { contentContainerStyle: { paddingHorizontal: 20 }, showsVerticalScrollIndicator: false }, /* @__PURE__ */ React.createElement(Rise, { index: 0, style: styles.hero }, /* @__PURE__ */ React.createElement(Float, { distance: 5 }, /* @__PURE__ */ React.createElement(LeoAvatar, { look: REINDEER, size: 104, bg: "transparent" })), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.kicker }, "DEC 12 TO 24"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.title }, "Advent calendar"), /* @__PURE__ */ React.createElement(View, { style: styles.ornaments }, /* @__PURE__ */ React.createElement(OrnamentRow, { states: ADVENT.doors.map((d) => doorState(d.day, today, advent.isOpened)), colors: ADVENT.doors.map((d) => doorColors(doorNumber(d.day), isLastDoor(d.day)).face) })), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.sub }, note ?? adventLine(today, openedCount, ready.length, advent.lessonToday)), ready.length > 0 && !advent.lessonToday && /* @__PURE__ */ React.createElement(View, { style: styles.lessonCard }, /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.lessonTitle }, "Today's lesson opens your door"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.lessonBody }, "About five minutes. Come back and unwrap it.")), /* @__PURE__ */ React.createElement(ChunkyButton, { label: "Start", tone: "gold", height: 46, onPress: () => {
    trackEvent("advent_lesson_cta");
    router.navigate("/(tabs)/home");
  }, haptic: true }))), /* @__PURE__ */ React.createElement(View, { style: [styles.grid, { gap, rowGap: gap + 10 }] }, small.map((d, i) => /* @__PURE__ */ React.createElement(Rise, { key: d.day, index: 1 + Math.floor(i / 3) }, /* @__PURE__ */ React.createElement(Door, { door: d, state: doorState(d.day, today, advent.isOpened), width: cell, height: cell, canOpen: advent.lessonToday, onPress: () => {
    void press(d);
  } })))), /* @__PURE__ */ React.createElement(Rise, { index: 5, style: { marginTop: gap + 14 } }, /* @__PURE__ */ React.createElement(Door, { door: last, state: doorState(last.day, today, advent.isOpened), width: width - 40, height: Math.round(cell * 1.35), canOpen: advent.lessonToday, onPress: () => {
    void press(last);
  } })), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.rule }, "One door for each day you do a lesson. Missed one? Open it any day you do a lesson until December 24. Door 24 holds the Angel wings and the Sun diamond necklace."), /* @__PURE__ */ React.createElement(View, { style: { marginHorizontal: -20, marginTop: 6 } }, /* @__PURE__ */ React.createElement(SnowDrift, { w: width }), /* @__PURE__ */ React.createElement(View, { style: { height: insets.bottom + 10, backgroundColor: XMAS.snow } }))), /* @__PURE__ */ React.createElement(Snowfall, { w: width, h: height, count: 24 }), /* @__PURE__ */ React.createElement(Modal, { visible: !!active, transparent: true, animationType: "fade", onRequestClose: () => setActive(null) }, active && /* @__PURE__ */ React.createElement(
    Opening,
    {
      key: active.day,
      door: active,
      got,
      busy,
      error,
      onDone: () => setActive(null),
      onWear: wearable.length ? () => {
        void wear();
      } : null
    }
  )));
}
const REINDEER = { hat: "holiday-antlers", glasses: "reindeer-nose", outfit: "holiday-collar" };
const STARS = [[0.08, 0.3, 12], [0.92, 0.22, 16], [0.2, 0.62, 9], [0.86, 0.6, 11], [0.5, 0.12, 8], [0.7, 0.9, 10]];
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: XMAS.night[2] },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 6 },
  close: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
  count: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.14)" },
  countText: { fontSize: 14, fontWeight: "900", color: "#FFFFFF", fontVariant: ["tabular-nums"] },
  hero: { alignItems: "center", marginTop: -6 },
  kicker: { fontSize: 12, fontWeight: "900", letterSpacing: 1.4, color: XMAS.gold, textAlign: "center", marginTop: 2 },
  title: { fontSize: 30, fontWeight: "900", color: "#FFFFFF", textAlign: "center", marginTop: 2 },
  sub: { fontSize: 15, fontWeight: "700", color: "rgba(255,255,255,0.9)", textAlign: "center", marginTop: 8, marginBottom: 26, minHeight: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  opened: { borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#13286A", borderWidth: 2, borderBottomWidth: 4, borderColor: "rgba(251,191,36,0.7)", overflow: "hidden" },
  scrap: { position: "absolute", width: 34, height: 34, borderRadius: 4, opacity: 0.85 },
  dayChip: { position: "absolute", top: 6, left: 6, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: XMAS.gold, alignItems: "center", justifyContent: "center" },
  dayChipText: { fontSize: 12, fontWeight: "900", color: XMAS.ink },
  moon: { position: "absolute", right: 2 },
  ornaments: { marginTop: 10 },
  gotKicker: { fontSize: 12, fontWeight: "900", letterSpacing: 1.4, color: XMAS.gold, textAlign: "center", marginTop: 30 },
  frameGlow: { position: "absolute", backgroundColor: "#FFF3C4", opacity: 0.12 },
  rule: { fontSize: 14, lineHeight: 20, color: "rgba(255,255,255,0.8)", textAlign: "center", marginTop: 22 },
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  frame: { position: "absolute", borderRadius: 28, backgroundColor: "#12296B", borderWidth: 3, borderColor: XMAS.gold, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  gotTitle: { fontSize: 26, fontWeight: "900", color: "#FFFFFF", textAlign: "center", marginTop: 4 },
  gotSub: { fontSize: 15, fontWeight: "700", color: "rgba(255,255,255,0.88)", textAlign: "center", marginTop: 6 },
  gotButtons: { alignSelf: "stretch", gap: 10, marginTop: 26 },
  lessonCard: { flexDirection: "row", alignItems: "center", gap: 12, alignSelf: "stretch", marginTop: -10, marginBottom: 24, padding: 14, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1.5, borderColor: "rgba(251,191,36,0.6)" },
  lessonTitle: { fontSize: 15, fontWeight: "900", color: "#FFFFFF" },
  lessonBody: { fontSize: 13, fontWeight: "600", color: "rgba(255,255,255,0.8)", marginTop: 2 }
});
export {
  AdventScreen as default
};

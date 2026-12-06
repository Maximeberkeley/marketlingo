import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { triggerCelebration, triggerHaptic } from "../lib/haptics";
import { localDateString } from "../lib/dayMath";
import { ADVENT, adventLine, adventRunning, doorNumber, doorState, doorsReady, isLastDoor } from "../lib/advent";
import { STREAK_FREEZE_ID, cosmetic } from "../lib/shopCatalog";
import { useAdvent } from "../hooks/useAdvent";
import { useShop } from "../hooks/useShop";
import { ADVENT_GOLD, ADVENT_NIGHT } from "../components/shop/AdventCard";
import { ItemArt, ShopIcon } from "../components/shop/ItemArt";
import { LeoAvatar } from "../components/shop/LeoAvatar";
import { Flask } from "../components/shop/ShopKit";
import { Float, Pop, PressScale, useReduceMotion } from "../components/shop/Motion";
import { Sunburst, Twinkles } from "../components/shop/Scene";
import { ChunkyButton } from "../components/social/ChunkyButton";
const fmt = (n) => n.toLocaleString("en-US");
const ERRORS = {
  not_yet: "That door opens on its day.",
  ended: "The calendar has closed for this year.",
  unavailable: "The calendar is not open yet. Try again soon."
};
function Prize({ door, size }) {
  if (!door.items.length) {
    return /* @__PURE__ */ React.createElement(View, { style: { alignItems: "center" } }, /* @__PURE__ */ React.createElement(Flask, { size: size * 0.42, color: ADVENT_GOLD }), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: { fontSize: size * 0.24, fontWeight: "900", color: "#FFFFFF" } }, `+${door.xp}`));
  }
  if (door.items[0] === STREAK_FREEZE_ID) return /* @__PURE__ */ React.createElement(ShopIcon, { id: "streak-freeze", size: size * 0.74 });
  if (door.items.length > 1) {
    const look = Object.fromEntries(door.items.map((id) => [cosmetic(id)?.slot ?? "hat", id]));
    return /* @__PURE__ */ React.createElement(LeoAvatar, { look, size: size * 0.86, bg: "transparent" });
  }
  const item = cosmetic(door.items[0]);
  return item ? /* @__PURE__ */ React.createElement(ItemArt, { item, size: size * 0.86, showTag: false }) : null;
}
function Door({ door, state, width, height, onPress }) {
  const last = isLastDoor(door.day);
  const n = doorNumber(door.day);
  const label = state === "opened" ? `Door ${n}, opened` : state === "ready" ? `Door ${n}, ready to open` : `Door ${n}, opens December ${n}`;
  const body = /* @__PURE__ */ React.createElement(View, { style: [styles.door, { width, height }, state === "ready" && styles.doorReady, state === "opened" && styles.doorOpened, last && state !== "opened" && styles.doorLast] }, state === "opened" ? /* @__PURE__ */ React.createElement(Prize, { door, size: Math.min(width, height) }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: [styles.doorNum, last && { fontSize: 44 }, state === "ready" && { color: "#0B1E4B" }] }, n), state === "locked" ? /* @__PURE__ */ React.createElement(Feather, { name: "lock", size: 14, color: "rgba(255,255,255,0.55)", style: { marginTop: 2 } }) : /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: styles.doorOpen }, "OPEN"), last && /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: [styles.lastHint, state === "ready" && { color: "#0B1E4B" }] }, "The big one")));
  return /* @__PURE__ */ React.createElement(PressScale, { onPress, accessibilityLabel: label }, state === "ready" ? /* @__PURE__ */ React.createElement(Float, { distance: 3, phase: n % 5 * 0.2 }, body) : body);
}
function Opening({ door, got, busy, error, onDone, onWear }) {
  const reduce = useReduceMotion();
  const swing = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const size = Math.min(width - 96, 260);
  const revealed = !!got;
  useEffect(() => {
    if (!revealed) return;
    if (reduce) {
      swing.setValue(1);
      return;
    }
    Animated.timing(swing, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [revealed, reduce, swing]);
  const n = doorNumber(door.day);
  const names = (got?.items ?? []).map((id) => id === STREAK_FREEZE_ID ? "Streak Freeze" : cosmetic(id)?.name ?? "A gift");
  const title = !got ? `Door ${n}` : names.length ? names.join(" and ") : `+${fmt(got.xp)} XP`;
  const sub = !got ? busy ? "Opening..." : "" : got.swapped.length ? `You already own ${got.swapped.length > 1 ? "these" : "this"}, so here is ${fmt(got.xp)} XP instead.` : names.length ? got.xp > 0 ? `Plus ${fmt(got.xp)} XP to spend.` : "Yours to keep." : "XP to spend in the Shop.";
  return /* @__PURE__ */ React.createElement(View, { style: styles.overlay }, /* @__PURE__ */ React.createElement(View, { style: { width: size, height: size, alignItems: "center", justifyContent: "center" } }, revealed && /* @__PURE__ */ React.createElement(Sunburst, { size: size * 2.1, cx: size / 2, cy: size / 2, color: "#FDE68A", opacity: 0.55, period: 18e3 }), /* @__PURE__ */ React.createElement(View, { style: [styles.frame, { width: size, height: size }] }, revealed && /* @__PURE__ */ React.createElement(Pop, { delay: reduce ? 0 : 260 }, /* @__PURE__ */ React.createElement(Prize, { door: { ...door, xp: got.xp, items: got.items }, size }))), /* @__PURE__ */ React.createElement(
    Animated.View,
    {
      pointerEvents: "none",
      style: [styles.leaf, { width: size, height: size, opacity: swing.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }), transform: [
        { perspective: 900 },
        { translateX: -size / 2 },
        { rotateY: swing.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-105deg"] }) },
        { translateX: size / 2 }
      ] }]
    },
    /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: styles.leafNum }, n),
    /* @__PURE__ */ React.createElement(View, { style: styles.knob })
  )), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.gotTitle }, title), error ? /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.gotSub }, ERRORS[error] ?? "That did not go through. Try again.") : sub ? /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.gotSub }, sub) : null, (revealed || error) && /* @__PURE__ */ React.createElement(View, { style: styles.gotButtons }, onWear && revealed && /* @__PURE__ */ React.createElement(ChunkyButton, { label: "Wear it now", tone: "gold", onPress: onWear, height: 52, haptic: true }), /* @__PURE__ */ React.createElement(ChunkyButton, { label: error ? "Close" : onWear ? "Later" : "Nice", onPress: onDone, height: 52 })));
}
function AdventScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const advent = useAdvent();
  const shop = useShop();
  const [today, setToday] = useState(() => localDateString());
  const [active, setActive] = useState(null);
  const [got, setGot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  useEffect(() => {
    void advent.refresh();
  }, []);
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
  return /* @__PURE__ */ React.createElement(View, { style: styles.root }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: ADVENT_NIGHT, style: StyleSheet.absoluteFill }), /* @__PURE__ */ React.createElement(Twinkles, { w: width, h: 520, color: "#FDE68A" }), /* @__PURE__ */ React.createElement(View, { style: [styles.header, { paddingTop: insets.top + 8 }] }, /* @__PURE__ */ React.createElement(TouchableOpacity, { onPress: () => router.back(), hitSlop: 12, style: styles.close, accessibilityRole: "button", accessibilityLabel: "Close" }, /* @__PURE__ */ React.createElement(Feather, { name: "x", size: 22, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: styles.count }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.countText }, `${openedCount} / ${ADVENT.doors.length}`))), /* @__PURE__ */ React.createElement(ScrollView, { contentContainerStyle: { paddingHorizontal: 20, paddingBottom: insets.bottom + 28 }, showsVerticalScrollIndicator: false }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.kicker }, "DEC 12 TO 24"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.title }, "Advent calendar"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.sub }, note ?? adventLine(today, openedCount, ready.length)), /* @__PURE__ */ React.createElement(View, { style: [styles.grid, { gap }] }, small.map((d) => /* @__PURE__ */ React.createElement(Door, { key: d.day, door: d, state: doorState(d.day, today, advent.isOpened), width: cell, height: cell, onPress: () => {
    void press(d);
  } }))), /* @__PURE__ */ React.createElement(View, { style: { marginTop: gap } }, /* @__PURE__ */ React.createElement(Door, { door: last, state: doorState(last.day, today, advent.isOpened), width: width - 40, height: Math.round(cell * 1.35), onPress: () => {
    void press(last);
  } })), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.rule }, "One door a day. Missed one? Open it any day until December 24. Door 24 holds the Angel wings and the Sun diamond necklace.")), /* @__PURE__ */ React.createElement(Modal, { visible: !!active, transparent: true, animationType: "fade", onRequestClose: () => setActive(null) }, active && /* @__PURE__ */ React.createElement(
    Opening,
    {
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
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ADVENT_NIGHT[1] },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 6 },
  close: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
  count: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.14)" },
  countText: { fontSize: 14, fontWeight: "900", color: "#FFFFFF", fontVariant: ["tabular-nums"] },
  kicker: { fontSize: 12, fontWeight: "900", letterSpacing: 1.4, color: ADVENT_GOLD, textAlign: "center", marginTop: 4 },
  title: { fontSize: 30, fontWeight: "900", color: "#FFFFFF", textAlign: "center", marginTop: 2 },
  sub: { fontSize: 15, fontWeight: "700", color: "rgba(255,255,255,0.9)", textAlign: "center", marginTop: 4, marginBottom: 18, minHeight: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  door: { borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 2, borderBottomWidth: 5, borderColor: "rgba(255,255,255,0.2)" },
  doorReady: { backgroundColor: ADVENT_GOLD, borderColor: "#B45309" },
  doorOpened: { backgroundColor: "rgba(134,239,172,0.16)", borderColor: "rgba(134,239,172,0.6)", borderBottomWidth: 2 },
  doorLast: { borderColor: ADVENT_GOLD },
  doorNum: { fontSize: 30, fontWeight: "900", color: "rgba(255,255,255,0.8)" },
  doorOpen: { fontSize: 11, fontWeight: "900", letterSpacing: 1, color: "#0B1E4B", marginTop: 1 },
  lastHint: { fontSize: 13, fontWeight: "800", color: ADVENT_GOLD, marginTop: 4 },
  rule: { fontSize: 14, lineHeight: 20, color: "rgba(255,255,255,0.8)", textAlign: "center", marginTop: 20 },
  overlay: { flex: 1, backgroundColor: "rgba(6,14,40,0.94)", alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  frame: { position: "absolute", borderRadius: 28, backgroundColor: "#12296B", borderWidth: 3, borderColor: ADVENT_GOLD, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  leaf: { position: "absolute", borderRadius: 28, backgroundColor: ADVENT_GOLD, borderWidth: 3, borderColor: "#B45309", alignItems: "center", justifyContent: "center" },
  leafNum: { fontSize: 96, fontWeight: "900", color: "#0B1E4B" },
  knob: { position: "absolute", right: 18, top: "50%", width: 16, height: 16, borderRadius: 8, backgroundColor: "#B45309" },
  gotTitle: { fontSize: 26, fontWeight: "900", color: "#FFFFFF", textAlign: "center", marginTop: 28 },
  gotSub: { fontSize: 15, fontWeight: "700", color: "rgba(255,255,255,0.88)", textAlign: "center", marginTop: 6 },
  gotButtons: { alignSelf: "stretch", gap: 10, marginTop: 26 }
});
export {
  AdventScreen as default
};

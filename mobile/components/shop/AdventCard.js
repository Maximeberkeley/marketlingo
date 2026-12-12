import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ADVENT, adventLine, doorNumber, doorState, doorsReady } from "../../lib/advent";
import { ShopIcon } from "./ItemArt";
import { PressScale, Sheen, Float } from "./Motion";
import { Twinkles } from "./Scene";
import { LightString, Snowfall, Wiggle, XMAS, doorColors } from "./Festive";
import { LeoAvatar } from "./LeoAvatar";
const ADVENT_GOLD = XMAS.gold;
const REINDEER = { hat: "holiday-antlers", glasses: "reindeer-nose", outfit: "holiday-collar" };
function AdventCard({ today, isOpened, onPress, lessonToday = true }) {
  const ready = doorsReady(today, isOpened);
  const openedCount = ADVENT.doors.filter((d) => isOpened(d.day)).length;
  const firstShut = Math.max(0, ADVENT.doors.findIndex((d) => !isOpened(d.day)));
  const from = Math.min(Math.max(0, firstShut - 1), ADVENT.doors.length - 5);
  const strip = ADVENT.doors.slice(from, from + 5);
  const line = adventLine(today, openedCount, ready.length, lessonToday);
  return /* @__PURE__ */ React.createElement(PressScale, { onPress, accessibilityLabel: `Advent calendar. ${line}. ${openedCount} of ${ADVENT.doors.length} doors opened.` }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: XMAS.night, start: { x: 0, y: 0 }, end: { x: 1, y: 1 }, style: styles.card }, /* @__PURE__ */ React.createElement(Twinkles, { w: 340, h: 150, color: "#FDE68A" }), /* @__PURE__ */ React.createElement(Snowfall, { w: 360, h: 190, count: 9 }), /* @__PURE__ */ React.createElement(Sheen, { width: 380, every: 5200 }), /* @__PURE__ */ React.createElement(View, { style: styles.lights }, /* @__PURE__ */ React.createElement(LightString, { w: 360, sag: 9, every: 30 })), /* @__PURE__ */ React.createElement(View, { style: styles.top }, /* @__PURE__ */ React.createElement(Float, { distance: 4 }, /* @__PURE__ */ React.createElement(LeoAvatar, { look: REINDEER, size: 64, bg: "transparent" }), /* @__PURE__ */ React.createElement(View, { style: styles.gift }, /* @__PURE__ */ React.createElement(ShopIcon, { id: "gift-box", size: 26 }))), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.kicker }, "DEC 12 TO 24"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.title }, "Advent calendar"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.line, numberOfLines: 1 }, line)), /* @__PURE__ */ React.createElement(Feather, { name: "chevron-right", size: 22, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: styles.strip }, strip.map((d, i) => {
    const s = doorState(d.day, today, isOpened);
    const c = doorColors(doorNumber(d.day), d.day === ADVENT.ends);
    const door = /* @__PURE__ */ React.createElement(View, { style: [styles.door, { backgroundColor: c.face, borderColor: c.deep }, s === "ready" && styles.doorReady, s === "opened" && styles.doorOpened, s === "locked" && { opacity: 0.6 }] }, s === "opened" ? /* @__PURE__ */ React.createElement(Feather, { name: "check", size: 18, color: "#FFFFFF" }) : /* @__PURE__ */ React.createElement(View, { style: styles.tag }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: styles.doorNum }, doorNumber(d.day))));
    return s === "ready" ? /* @__PURE__ */ React.createElement(Wiggle, { key: d.day, phase: i * 200 }, door) : /* @__PURE__ */ React.createElement(View, { key: d.day }, door);
  }))));
}
const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 16, paddingTop: 24, overflow: "hidden", borderWidth: 2, borderBottomWidth: 5, borderColor: "#050D26" },
  lights: { position: "absolute", top: 0, left: 0 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  gift: { position: "absolute", right: -8, bottom: -4 },
  kicker: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2, color: ADVENT_GOLD },
  title: { fontSize: 21, fontWeight: "900", color: "#FFFFFF", marginTop: 1 },
  line: { fontSize: 14, fontWeight: "700", color: "rgba(255,255,255,0.88)", marginTop: 2 },
  strip: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  door: { width: 50, height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 2, borderBottomWidth: 4 },
  doorReady: { borderColor: ADVENT_GOLD },
  doorOpened: { backgroundColor: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.3)", borderBottomWidth: 2 },
  tag: { width: 30, height: 30, borderRadius: 15, backgroundColor: XMAS.cream, alignItems: "center", justifyContent: "center" },
  doorNum: { fontSize: 15, fontWeight: "900", color: XMAS.ink }
});
export {
  AdventCard
};

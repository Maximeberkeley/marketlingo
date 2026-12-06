import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ADVENT, adventLine, doorNumber, doorState, doorsReady } from "../../lib/advent";
import { ShopIcon } from "./ItemArt";
import { Float, PressScale, Sheen } from "./Motion";
import { Twinkles } from "./Scene";
const ADVENT_NIGHT = ["#1E3A8A", "#0B1E4B"];
const ADVENT_GOLD = "#FBBF24";
function AdventCard({ today, isOpened, onPress }) {
  const ready = doorsReady(today, isOpened);
  const openedCount = ADVENT.doors.filter((d) => isOpened(d.day)).length;
  const firstShut = Math.max(0, ADVENT.doors.findIndex((d) => !isOpened(d.day)));
  const from = Math.min(Math.max(0, firstShut - 1), ADVENT.doors.length - 5);
  const strip = ADVENT.doors.slice(from, from + 5);
  const line = adventLine(today, openedCount, ready.length);
  return /* @__PURE__ */ React.createElement(PressScale, { onPress, accessibilityLabel: `Advent calendar. ${line}. ${openedCount} of ${ADVENT.doors.length} doors opened.` }, /* @__PURE__ */ React.createElement(LinearGradient, { colors: ADVENT_NIGHT, start: { x: 0, y: 0 }, end: { x: 1, y: 1 }, style: styles.card }, /* @__PURE__ */ React.createElement(Twinkles, { w: 340, h: 150, color: "#FDE68A" }), /* @__PURE__ */ React.createElement(Sheen, { width: 380, every: 5200 }), /* @__PURE__ */ React.createElement(View, { style: styles.top }, /* @__PURE__ */ React.createElement(Float, { distance: 4 }, /* @__PURE__ */ React.createElement(ShopIcon, { id: "gift-box", size: 58 })), /* @__PURE__ */ React.createElement(View, { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.kicker }, "DEC 12 TO 24"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: styles.title }, "Advent calendar"), /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.3, style: styles.line, numberOfLines: 1 }, line)), /* @__PURE__ */ React.createElement(Feather, { name: "chevron-right", size: 22, color: "#FFFFFF" })), /* @__PURE__ */ React.createElement(View, { style: styles.strip }, strip.map((d, i) => {
    const s = doorState(d.day, today, isOpened);
    const door = /* @__PURE__ */ React.createElement(View, { style: [styles.door, s === "ready" && styles.doorReady, s === "opened" && styles.doorOpened] }, s === "opened" ? /* @__PURE__ */ React.createElement(Feather, { name: "check", size: 16, color: "#0B1E4B" }) : /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: [styles.doorNum, s === "ready" && styles.doorNumReady] }, doorNumber(d.day)));
    return s === "ready" ? /* @__PURE__ */ React.createElement(Float, { key: d.day, distance: 3, phase: i * 0.3 }, door) : /* @__PURE__ */ React.createElement(View, { key: d.day }, door);
  }))));
}
const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 16, overflow: "hidden", borderWidth: 2, borderBottomWidth: 5, borderColor: "#0A1A40" },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  kicker: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2, color: ADVENT_GOLD },
  title: { fontSize: 21, fontWeight: "900", color: "#FFFFFF", marginTop: 1 },
  line: { fontSize: 14, fontWeight: "700", color: "rgba(255,255,255,0.88)", marginTop: 2 },
  strip: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  door: { width: 50, height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 2, borderColor: "rgba(255,255,255,0.22)" },
  doorReady: { backgroundColor: ADVENT_GOLD, borderColor: "#FDE68A" },
  doorOpened: { backgroundColor: "#86EFAC", borderColor: "#BBF7D0" },
  doorNum: { fontSize: 18, fontWeight: "900", color: "rgba(255,255,255,0.75)" },
  doorNumReady: { color: "#0B1E4B" }
});
export {
  ADVENT_GOLD,
  ADVENT_NIGHT,
  AdventCard
};

import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Feather } from "@expo/vector-icons";
import { useMotionOff, useReduceMotion } from "./Motion";
const XMAS = {
  night: ["#16306F", "#0A1A45", "#071233"],
  red: "#D12B3F",
  redDeep: "#8E1626",
  green: "#178A4C",
  greenDeep: "#0E5C32",
  gold: "#FBBF24",
  goldDeep: "#D99A00",
  cream: "#FFF7E6",
  ink: "#0B1E4B",
  snow: "#FFFFFF"
};
const doorColors = (n, last = false) => last || n % 2 === 0 ? { face: XMAS.red, deep: XMAS.redDeep } : { face: XMAS.green, deep: XMAS.greenDeep };
const rnd = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function Snowfall({ w, h, count = 22 }) {
  const off = useMotionOff();
  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: rnd(i, 1) * w,
    size: 3 + rnd(i, 2) * 5,
    dur: 7e3 + rnd(i, 3) * 7e3,
    delay: rnd(i, 4) * 7e3,
    sway: 10 + rnd(i, 5) * 22,
    alpha: 0.45 + rnd(i, 6) * 0.5
  })), [w, count]);
  return /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { overflow: "hidden" }] }, flakes.map((f, i) => /* @__PURE__ */ React.createElement(Flake, { key: i, ...f, h, off, still: rnd(i, 7) * h })));
}
function Flake({ x, size, dur, delay, sway, alpha, h, off, still }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (off) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [off, delay, dur, v]);
  const dot = { position: "absolute", left: x, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: XMAS.snow };
  if (off) return /* @__PURE__ */ React.createElement(View, { style: [dot, { top: still, opacity: alpha * 0.7 }] });
  return /* @__PURE__ */ React.createElement(Animated.View, { style: [dot, { opacity: v.interpolate({ inputRange: [0, 0.05, 0.9, 1], outputRange: [0, alpha, alpha, 0] }), transform: [
    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-12, h + 12] }) },
    { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] }) }
  ] }] });
}
const BULBS = ["#F43F5E", "#FBBF24", "#34D399", "#60A5FA"];
function LightString({ w, sag = 16, every = 34 }) {
  const spans = Math.max(2, Math.round(w / 120));
  const span = w / spans;
  const wire = Array.from({ length: spans }, (_, i) => `M${i * span} 2 Q${i * span + span / 2} ${2 + sag * 2} ${(i + 1) * span} 2`).join(" ");
  const count = Math.floor(w / every);
  const bulbs = Array.from({ length: count }, (_, i) => {
    const x = (i + 0.5) * (w / count);
    const t = x % span / span;
    return { x, y: 2 + 2 * (1 - t) * t * sag * 2, color: BULBS[i % BULBS.length] };
  });
  return /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: { width: w, height: sag + 24 } }, /* @__PURE__ */ React.createElement(Svg, { width: w, height: sag + 8, style: { position: "absolute", top: 0 } }, /* @__PURE__ */ React.createElement(Path, { d: wire, stroke: "rgba(255,255,255,0.35)", strokeWidth: 1.5, fill: "none" })), bulbs.map((b, i) => /* @__PURE__ */ React.createElement(Bulb, { key: i, x: b.x, y: b.y, color: b.color, phase: i % 4 * 450 })));
}
function Bulb({ x, y, color, phase }) {
  const off = useMotionOff();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (off) {
      v.setValue(1);
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(phase),
      Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(1800 - phase)
    ]));
    loop.start();
    return () => loop.stop();
  }, [off, phase, v]);
  return /* @__PURE__ */ React.createElement(View, { style: { position: "absolute", left: x - 9, top: y - 2, width: 18, height: 22, alignItems: "center" } }, /* @__PURE__ */ React.createElement(View, { style: { width: 4, height: 4, backgroundColor: "#94A3B8", borderRadius: 1 } }), /* @__PURE__ */ React.createElement(Animated.View, { style: { position: "absolute", top: 1, width: 18, height: 18, borderRadius: 9, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }) } }), /* @__PURE__ */ React.createElement(Animated.View, { style: { width: 9, height: 12, borderRadius: 5, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) } }));
}
function SnowDrift({ w, h = 110 }) {
  const tree = (x, s) => `M${x} ${h - 58 * s - 22} l${15 * s} ${24 * s} h${-8 * s} l${12 * s} ${20 * s} h${-9 * s} l${12 * s} ${20 * s} h${-44 * s} l${12 * s} ${-20 * s} h${-9 * s} l${12 * s} ${-20 * s} h${-8 * s} Z`;
  return /* @__PURE__ */ React.createElement(Svg, { pointerEvents: "none", width: w, height: h }, /* @__PURE__ */ React.createElement(Path, { d: `${tree(w * 0.13, 1)} ${tree(w * 0.83, 1.15)} ${tree(w * 0.66, 0.7)}`, fill: "#0F3D3A" }), /* @__PURE__ */ React.createElement(Path, { d: `M0 ${h * 0.62} Q${w * 0.22} ${h * 0.3} ${w * 0.5} ${h * 0.6} T${w} ${h * 0.5} V${h} H0 Z`, fill: "#C7D8F5", opacity: 0.55 }), /* @__PURE__ */ React.createElement(Path, { d: `M0 ${h * 0.8} Q${w * 0.3} ${h * 0.5} ${w * 0.62} ${h * 0.78} T${w} ${h * 0.7} V${h} H0 Z`, fill: XMAS.snow }));
}
function SnowCap({ w }) {
  const n = Math.max(3, Math.round(w / 26));
  const seg = w / n;
  let d = `M0 9 V5 Q0 0 6 0 H${w - 6} Q${w} 0 ${w} 5 V9`;
  for (let i = n; i > 0; i--) d += ` Q${(i - 0.5) * seg} ${9 + (i % 2 ? 9 : 4)} ${(i - 1) * seg} 9`;
  return /* @__PURE__ */ React.createElement(Svg, { pointerEvents: "none", width: w, height: 20, style: { position: "absolute", top: -3, left: 0 } }, /* @__PURE__ */ React.createElement(Path, { d: `${d} Z`, fill: XMAS.snow }));
}
function Bow({ size }) {
  return /* @__PURE__ */ React.createElement(Svg, { width: size, height: size * 0.6, viewBox: "0 0 40 24" }, /* @__PURE__ */ React.createElement(Path, { d: "M20 12 C12 -2 -2 2 2 12 C-2 22 12 26 20 12 Z", fill: XMAS.gold, stroke: XMAS.goldDeep, strokeWidth: 1.5 }), /* @__PURE__ */ React.createElement(Path, { d: "M20 12 C28 -2 42 2 38 12 C42 22 28 26 20 12 Z", fill: XMAS.gold, stroke: XMAS.goldDeep, strokeWidth: 1.5 }), /* @__PURE__ */ React.createElement(Circle, { cx: 20, cy: 12, r: 4.5, fill: XMAS.goldDeep }));
}
function GiftFace({ w, h, n, last = false, dim = false, open = false, radius = 18, note }) {
  const c = doorColors(n, last);
  const tag = Math.round(Math.min(w, h) * (last ? 0.5 : 0.48));
  const band = Math.max(10, Math.round(Math.min(w, h) * 0.13));
  return /* @__PURE__ */ React.createElement(View, { style: { width: w, height: h } }, /* @__PURE__ */ React.createElement(View, { style: { width: w, height: h, borderRadius: radius, backgroundColor: c.face, borderWidth: 2, borderBottomWidth: 5, borderColor: open ? XMAS.gold : c.deep, overflow: "hidden", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement(View, { style: { position: "absolute", left: (w - band) / 2 - 2, top: 0, bottom: 0, width: band, backgroundColor: XMAS.gold, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: XMAS.goldDeep } }), last && /* @__PURE__ */ React.createElement(View, { style: { position: "absolute", top: (h - band) / 2 - 3, left: 0, right: 0, height: band, backgroundColor: XMAS.gold, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: XMAS.goldDeep } }), /* @__PURE__ */ React.createElement(View, { style: { width: tag, height: tag, borderRadius: tag / 2, backgroundColor: XMAS.cream, borderWidth: 2, borderColor: XMAS.goldDeep, alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: { fontSize: tag * 0.46, fontWeight: "900", color: XMAS.ink, lineHeight: tag * 0.52 } }, n), open ? /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.1, style: { fontSize: Math.max(8, tag * 0.15), fontWeight: "900", letterSpacing: 0.8, color: c.face } }, "OPEN") : dim ? /* @__PURE__ */ React.createElement(Feather, { name: "lock", size: Math.max(9, tag * 0.17), color: "#94A3B8" }) : null), note ? /* @__PURE__ */ React.createElement(Text, { maxFontSizeMultiplier: 1.2, style: { position: "absolute", bottom: 8, fontSize: 12, fontWeight: "900", color: XMAS.cream, backgroundColor: c.deep, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: "hidden" } }, note) : null, dim && /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: last ? "rgba(7,18,51,0.16)" : "rgba(7,18,51,0.42)" }] })), /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: { position: "absolute", top: -Math.round(tag * 0.2), left: 0, right: 0, alignItems: "center" } }, /* @__PURE__ */ React.createElement(Bow, { size: Math.round(tag * 0.78) })), /* @__PURE__ */ React.createElement(SnowCap, { w }));
}
function Wiggle({ children, phase = 0, style }) {
  const off = useMotionOff();
  const r = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (off) {
      r.setValue(0);
      return;
    }
    const step = (to) => Animated.timing(r, { toValue: to, duration: 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([Animated.delay(phase), step(1), step(-1), step(1), step(-1), step(0), Animated.delay(1700)]));
    loop.start();
    return () => loop.stop();
  }, [off, phase, r]);
  return /* @__PURE__ */ React.createElement(Animated.View, { style: [style, { transform: [{ rotate: r.interpolate({ inputRange: [-1, 1], outputRange: ["-3.5deg", "3.5deg"] }) }] }] }, children);
}
const CONFETTI = [XMAS.red, XMAS.green, XMAS.gold, XMAS.snow, "#60A5FA"];
function ConfettiBurst({ fire, size, count = 34 }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!fire || reduce) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [fire, reduce, v]);
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2 + rnd(i, 8);
    const far = size * (0.55 + rnd(i, 9) * 0.75);
    return { dx: Math.cos(a) * far, dy: Math.sin(a) * far * 0.8 - size * 0.25, w: 6 + rnd(i, 10) * 6, color: CONFETTI[i % CONFETTI.length], turn: `${Math.round(240 + rnd(i, 11) * 480)}deg`, round: i % 3 === 0 };
  }), [count, size]);
  if (!fire || reduce) return null;
  return /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: { position: "absolute", left: "50%", top: "50%" } }, bits.map((b, i) => /* @__PURE__ */ React.createElement(Animated.View, { key: i, style: {
    position: "absolute",
    width: b.w,
    height: b.round ? b.w : b.w * 1.7,
    borderRadius: b.round ? b.w / 2 : 2,
    backgroundColor: b.color,
    opacity: v.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) },
      { translateY: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, b.dy, b.dy + size * 0.55] }) },
      { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", b.turn] }) }
    ]
  } })));
}
export {
  ConfettiBurst,
  GiftFace,
  LightString,
  SnowDrift,
  Snowfall,
  Wiggle,
  XMAS,
  doorColors
};

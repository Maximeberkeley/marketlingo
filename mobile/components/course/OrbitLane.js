import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from "react-native-svg";
import { COLORS } from "../../lib/constants";
const ORBIT = { radius: 132.5, canvas: 300, centre: 150, band: 18, arc: 8 };
const LANE_TURN_MS = 9e4;
const STARS = [
  { left: "7%", top: 28, size: 3, delay: 0, duration: 2600 },
  { left: "29%", top: 16, size: 5, diamond: true, delay: 900, duration: 3200 },
  { left: "71%", top: 20, size: 3, delay: 400, duration: 2200 },
  { left: "90%", top: 34, size: 5, diamond: true, delay: 1500, duration: 3e3 },
  { left: "4%", top: 232, size: 4, diamond: true, delay: 700, duration: 2800 },
  { left: "95%", top: 226, size: 3, delay: 1200, duration: 2400 },
  { left: "50%", top: 360, size: 4, diamond: true, delay: 300, duration: 3400 }
];
function Star({ star, moving }) {
  const twinkle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    twinkle.setValue(0);
    if (!moving) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(star.delay),
      Animated.timing(twinkle, { toValue: 1, duration: star.duration / 2, easing: ease, useNativeDriver: true }),
      Animated.timing(twinkle, { toValue: 0, duration: star.duration / 2, easing: ease, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [moving, star.delay, star.duration, twinkle]);
  return /* @__PURE__ */ React.createElement(
    Animated.View,
    {
      pointerEvents: "none",
      style: [
        styles.star,
        {
          left: star.left,
          top: star.top,
          width: star.size,
          height: star.size,
          borderRadius: star.diamond ? 1 : star.size / 2,
          opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.95] }),
          transform: [
            { rotate: star.diamond ? "45deg" : "0deg" },
            { scale: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] }) }
          ]
        }
      ]
    }
  );
}
function OrbitLane({ fraction, moving }) {
  const progress = Math.max(0, Math.min(1, fraction));
  const { radius, canvas, centre } = ORBIT;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  const angle = -Math.PI / 2 + progress * 2 * Math.PI;
  const headX = centre + radius * Math.cos(angle);
  const headY = centre + radius * Math.sin(angle);
  const showHead = progress > 0 && progress < 1;
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving) return;
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: LANE_TURN_MS, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [moving, turn]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, STARS.map((star, index) => /* @__PURE__ */ React.createElement(Star, { key: index, star, moving })), /* @__PURE__ */ React.createElement(View, { pointerEvents: "none", style: styles.canvas }, /* @__PURE__ */ React.createElement(Svg, { width: canvas, height: canvas, style: StyleSheet.absoluteFill }, /* @__PURE__ */ React.createElement(Defs, null, /* @__PURE__ */ React.createElement(RadialGradient, { id: "leoHalo", cx: "50%", cy: "50%", r: "50%" }, /* @__PURE__ */ React.createElement(Stop, { offset: "0", stopColor: COLORS.accent, stopOpacity: 0.24 }), /* @__PURE__ */ React.createElement(Stop, { offset: "0.6", stopColor: COLORS.accent, stopOpacity: 0.08 }), /* @__PURE__ */ React.createElement(Stop, { offset: "1", stopColor: COLORS.accent, stopOpacity: 0 }))), /* @__PURE__ */ React.createElement(Circle, { cx: centre, cy: centre + 10, r: 92, fill: "url(#leoHalo)" }), /* @__PURE__ */ React.createElement(Circle, { cx: centre, cy: centre, r: radius, fill: "none", stroke: COLORS.accent, strokeOpacity: 0.1, strokeWidth: ORBIT.band })), /* @__PURE__ */ React.createElement(Animated.View, { style: [StyleSheet.absoluteFill, { transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }] }, /* @__PURE__ */ React.createElement(Svg, { width: canvas, height: canvas }, /* @__PURE__ */ React.createElement(Circle, { cx: centre, cy: centre, r: radius, fill: "none", stroke: COLORS.accent, strokeOpacity: 0.42, strokeWidth: 2.5, strokeLinecap: "round", strokeDasharray: "1 11" }))), /* @__PURE__ */ React.createElement(Svg, { width: canvas, height: canvas, style: StyleSheet.absoluteFill }, /* @__PURE__ */ React.createElement(Defs, null, /* @__PURE__ */ React.createElement(LinearGradient, { id: "orbitArc", x1: "0", y1: "0", x2: "1", y2: "1" }, /* @__PURE__ */ React.createElement(Stop, { offset: "0", stopColor: COLORS.courseHeader }), /* @__PURE__ */ React.createElement(Stop, { offset: "1", stopColor: COLORS.accent }))), progress > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    Circle,
    {
      cx: centre,
      cy: centre,
      r: radius,
      fill: "none",
      stroke: COLORS.accent,
      strokeOpacity: 0.22,
      strokeWidth: ORBIT.band,
      strokeLinecap: "round",
      strokeDasharray: `${circumference} ${circumference}`,
      strokeDashoffset: offset,
      rotation: -90,
      origin: `${centre}, ${centre}`
    }
  ), /* @__PURE__ */ React.createElement(
    Circle,
    {
      cx: centre,
      cy: centre,
      r: radius,
      fill: "none",
      stroke: "url(#orbitArc)",
      strokeWidth: ORBIT.arc,
      strokeLinecap: "round",
      strokeDasharray: `${circumference} ${circumference}`,
      strokeDashoffset: offset,
      rotation: -90,
      origin: `${centre}, ${centre}`
    }
  )), showHead && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Circle, { cx: headX, cy: headY, r: 12, fill: COLORS.accent, fillOpacity: 0.25 }), /* @__PURE__ */ React.createElement(Circle, { cx: headX, cy: headY, r: 6.5, fill: COLORS.textOnAccent, stroke: COLORS.accent, strokeWidth: 3 })))));
}
const styles = StyleSheet.create({
  // Same centre as the old 268 pt ring (left 50%, top 42 + 134), on a wider canvas.
  canvas: { position: "absolute", width: ORBIT.canvas, height: ORBIT.canvas, left: "50%", marginLeft: -ORBIT.centre, top: 42 + 134 - ORBIT.centre, zIndex: 0 },
  star: { position: "absolute", backgroundColor: COLORS.accent, zIndex: 0 }
});
export {
  LANE_TURN_MS,
  ORBIT,
  OrbitLane
};

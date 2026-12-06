/**
 * The Advent calendar's Christmas dressing: falling snow, a string of lights, snow on the ground, doors wrapped
 * like gifts, and a burst of confetti when one opens. Drawn in code (no new art files). Only transforms and
 * opacity animate, and every loop rests when the phone asks for reduced motion.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useMotionOff, useReduceMotion } from './Motion';

export const XMAS = {
  night: ['#16306F', '#0A1A45', '#071233'] as [string, string, string],
  red: '#D12B3F', redDeep: '#8E1626',
  green: '#178A4C', greenDeep: '#0E5C32',
  gold: '#FBBF24', goldDeep: '#D99A00',
  cream: '#FFF7E6', ink: '#0B1E4B', snow: '#FFFFFF',
};
/** Doors alternate red and green down the calendar; the last one is always red. */
export const doorColors = (n: number, last = false): { face: string; deep: string } =>
  last || n % 2 === 0 ? { face: XMAS.red, deep: XMAS.redDeep } : { face: XMAS.green, deep: XMAS.greenDeep };

// A small repeatable scatter, so the snow and confetti look the same on every render.
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Snow drifting down the whole area, each flake at its own speed and sway. */
export function Snowfall({ w, h, count = 22 }: { w: number; h: number; count?: number }) {
  const off = useMotionOff();
  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: rnd(i, 1) * w, size: 3 + rnd(i, 2) * 5, dur: 7000 + rnd(i, 3) * 7000, delay: rnd(i, 4) * 7000, sway: 10 + rnd(i, 5) * 22, alpha: 0.45 + rnd(i, 6) * 0.5,
  })), [w, count]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {flakes.map((f, i) => <Flake key={i} {...f} h={h} off={off} still={rnd(i, 7) * h} />)}
    </View>
  );
}
function Flake({ x, size, dur, delay, sway, alpha, h, off, still }: { x: number; size: number; dur: number; delay: number; sway: number; alpha: number; h: number; off: boolean; still: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (off) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [off, delay, dur, v]);
  const dot = { position: 'absolute' as const, left: x, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: XMAS.snow };
  // Reduced motion: the snow hangs still in the sky.
  if (off) return <View style={[dot, { top: still, opacity: alpha * 0.7 }]} />;
  return (
    <Animated.View style={[dot, { opacity: v.interpolate({ inputRange: [0, 0.05, 0.9, 1], outputRange: [0, alpha, alpha, 0] }), transform: [
      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-12, h + 12] }) },
      { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] }) },
    ] }]} />
  );
}

const BULBS = ['#F43F5E', '#FBBF24', '#34D399', '#60A5FA'];
/** A string of Christmas lights hanging in scallops across the top, the bulbs glowing in turn. */
export function LightString({ w, sag = 16, every = 34 }: { w: number; sag?: number; every?: number }) {
  const spans = Math.max(2, Math.round(w / 120));
  const span = w / spans;
  const wire = Array.from({ length: spans }, (_, i) => `M${i * span} 2 Q${i * span + span / 2} ${2 + sag * 2} ${(i + 1) * span} 2`).join(' ');
  const count = Math.floor(w / every);
  const bulbs = Array.from({ length: count }, (_, i) => {
    const x = (i + 0.5) * (w / count);
    const t = (x % span) / span;
    // Height of the hanging wire at x (the same quadratic curve as the path).
    return { x, y: 2 + 2 * (1 - t) * t * sag * 2, color: BULBS[i % BULBS.length] };
  });
  return (
    <View pointerEvents="none" style={{ width: w, height: sag + 24 }}>
      <Svg width={w} height={sag + 8} style={{ position: 'absolute', top: 0 }}>
        <Path d={wire} stroke="rgba(255,255,255,0.35)" strokeWidth={1.5} fill="none" />
      </Svg>
      {bulbs.map((b, i) => <Bulb key={i} x={b.x} y={b.y} color={b.color} phase={(i % 4) * 450} />)}
    </View>
  );
}
function Bulb({ x, y, color, phase }: { x: number; y: number; color: string; phase: number }) {
  const off = useMotionOff();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (off) { v.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(phase),
      Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(1800 - phase),
    ]));
    loop.start();
    return () => loop.stop();
  }, [off, phase, v]);
  return (
    <View style={{ position: 'absolute', left: x - 9, top: y - 2, width: 18, height: 22, alignItems: 'center' }}>
      <View style={{ width: 4, height: 4, backgroundColor: '#94A3B8', borderRadius: 1 }} />
      <Animated.View style={{ position: 'absolute', top: 1, width: 18, height: 18, borderRadius: 9, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }) }} />
      <Animated.View style={{ width: 9, height: 12, borderRadius: 5, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }} />
    </View>
  );
}

/** Snowy hills with a few pines, for the foot of the calendar. */
export function SnowDrift({ w, h = 110 }: { w: number; h?: number }) {
  const tree = (x: number, s: number) => `M${x} ${h - 58 * s - 22} l${15 * s} ${24 * s} h${-8 * s} l${12 * s} ${20 * s} h${-9 * s} l${12 * s} ${20 * s} h${-44 * s} l${12 * s} ${-20 * s} h${-9 * s} l${12 * s} ${-20 * s} h${-8 * s} Z`;
  return (
    <Svg pointerEvents="none" width={w} height={h}>
      <Path d={`${tree(w * 0.13, 1)} ${tree(w * 0.83, 1.15)} ${tree(w * 0.66, 0.7)}`} fill="#0F3D3A" />
      <Path d={`M0 ${h * 0.62} Q${w * 0.22} ${h * 0.3} ${w * 0.5} ${h * 0.6} T${w} ${h * 0.5} V${h} H0 Z`} fill="#C7D8F5" opacity={0.55} />
      <Path d={`M0 ${h * 0.8} Q${w * 0.3} ${h * 0.5} ${w * 0.62} ${h * 0.78} T${w} ${h * 0.7} V${h} H0 Z`} fill={XMAS.snow} />
    </Svg>
  );
}

/** Snow settled along the top edge of a door. */
function SnowCap({ w }: { w: number }) {
  const n = Math.max(3, Math.round(w / 26));
  const seg = w / n;
  let d = `M0 9 V5 Q0 0 6 0 H${w - 6} Q${w} 0 ${w} 5 V9`;
  for (let i = n; i > 0; i--) d += ` Q${(i - 0.5) * seg} ${9 + (i % 2 ? 9 : 4)} ${(i - 1) * seg} 9`;
  return <Svg pointerEvents="none" width={w} height={20} style={{ position: 'absolute', top: -3, left: 0 }}><Path d={`${d} Z`} fill={XMAS.snow} /></Svg>;
}

function Bow({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 40 24">
      <Path d="M20 12 C12 -2 -2 2 2 12 C-2 22 12 26 20 12 Z" fill={XMAS.gold} stroke={XMAS.goldDeep} strokeWidth={1.5} />
      <Path d="M20 12 C28 -2 42 2 38 12 C42 22 28 26 20 12 Z" fill={XMAS.gold} stroke={XMAS.goldDeep} strokeWidth={1.5} />
      <Circle cx={20} cy={12} r={4.5} fill={XMAS.goldDeep} />
    </Svg>
  );
}

/**
 * A door wrapped like a gift: coloured paper, a gold ribbon with a bow, snow on top and its number on a tag.
 * `dim` is a door whose day has not come; `open` shows the OPEN label under the tag.
 */
export function GiftFace({ w, h, n, last = false, dim = false, open = false, radius = 18, note }: {
  w: number; h: number; n: number; last?: boolean; dim?: boolean; open?: boolean; radius?: number; note?: string;
}) {
  const c = doorColors(n, last);
  const tag = Math.round(Math.min(w, h) * (last ? 0.5 : 0.48));
  const band = Math.max(10, Math.round(Math.min(w, h) * 0.13));
  return (
    <View style={{ width: w, height: h }}>
      <View style={{ width: w, height: h, borderRadius: radius, backgroundColor: c.face, borderWidth: 2, borderBottomWidth: 5, borderColor: open ? XMAS.gold : c.deep, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: (w - band) / 2 - 2, top: 0, bottom: 0, width: band, backgroundColor: XMAS.gold, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: XMAS.goldDeep }} />
        {last && <View style={{ position: 'absolute', top: (h - band) / 2 - 3, left: 0, right: 0, height: band, backgroundColor: XMAS.gold, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: XMAS.goldDeep }} />}
        <View style={{ width: tag, height: tag, borderRadius: tag / 2, backgroundColor: XMAS.cream, borderWidth: 2, borderColor: XMAS.goldDeep, alignItems: 'center', justifyContent: 'center' }}>
          <Text maxFontSizeMultiplier={1.1} style={{ fontSize: tag * 0.46, fontWeight: '900', color: XMAS.ink, lineHeight: tag * 0.52 }}>{n}</Text>
          {open
            ? <Text maxFontSizeMultiplier={1.1} style={{ fontSize: Math.max(8, tag * 0.15), fontWeight: '900', letterSpacing: 0.8, color: c.face }}>OPEN</Text>
            : dim ? <Feather name="lock" size={Math.max(9, tag * 0.17)} color="#94A3B8" /> : null}
        </View>
        {note ? <Text maxFontSizeMultiplier={1.2} style={{ position: 'absolute', bottom: 8, fontSize: 12, fontWeight: '900', color: XMAS.cream, backgroundColor: c.deep, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' }}>{note}</Text> : null}
        {dim && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: last ? 'rgba(7,18,51,0.16)' : 'rgba(7,18,51,0.42)' }]} />}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: -Math.round(tag * 0.2), left: 0, right: 0, alignItems: 'center' }}><Bow size={Math.round(tag * 0.78)} /></View>
      <SnowCap w={w} />
    </View>
  );
}

/** Rocks its child a few degrees, with a rest between: a gift that wants to be opened. */
export function Wiggle({ children, phase = 0, style }: { children: React.ReactNode; phase?: number; style?: ViewStyle }) {
  const off = useMotionOff();
  const r = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (off) { r.setValue(0); return; }
    const step = (to: number) => Animated.timing(r, { toValue: to, duration: 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([Animated.delay(phase), step(1), step(-1), step(1), step(-1), step(0), Animated.delay(1700)]));
    loop.start();
    return () => loop.stop();
  }, [off, phase, r]);
  return <Animated.View style={[style, { transform: [{ rotate: r.interpolate({ inputRange: [-1, 1], outputRange: ['-3.5deg', '3.5deg'] }) }] }]}>{children}</Animated.View>;
}

const CONFETTI = [XMAS.red, XMAS.green, XMAS.gold, XMAS.snow, '#60A5FA'];
/** Confetti thrown out from the middle and falling away, once, when `fire` turns true. */
export function ConfettiBurst({ fire, size, count = 34 }: { fire: boolean; size: number; count?: number }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!fire || reduce) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [fire, reduce, v]);
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + rnd(i, 8);
    const far = size * (0.55 + rnd(i, 9) * 0.75);
    return { dx: Math.cos(a) * far, dy: Math.sin(a) * far * 0.8 - size * 0.25, w: 6 + rnd(i, 10) * 6, color: CONFETTI[i % CONFETTI.length], turn: `${Math.round(240 + rnd(i, 11) * 480)}deg`, round: i % 3 === 0 };
  }), [count, size]);
  if (!fire || reduce) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{ position: 'absolute', width: b.w, height: b.round ? b.w : b.w * 1.7, borderRadius: b.round ? b.w / 2 : 2, backgroundColor: b.color,
          opacity: v.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) },
            { translateY: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, b.dy, b.dy + size * 0.55] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', b.turn] }) },
          ] }} />
      ))}
    </View>
  );
}

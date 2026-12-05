/**
 * Leo's campfire: the streak as a fire Leo keeps going (the app already calls a streak save
 * "Leo added logs to your fire"). The flame is MarketLingo's streak mark, the fire glyph from
 * the Home streak badge, drawn in three layers that flicker out of step, over two crossed
 * logs, with a warm glow and sparks. `lit` turns false → true to ignite it from an ember.
 *
 * Motion uses Animated on transforms and opacity with the native driver, and rests under
 * reduced motion (the fire is drawn lit and still).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useReduceMotion } from '../shop/Motion';

// The streak flame (MaterialCommunityIcons "fire"), outer outline and inner tongue, in a 306 x 387 box.
const OUTER = 'M272 175Q268 170 258 160L255 157Q249 152 235 142Q219 129 211 122Q187 99 182 64.5Q177 30 193 0Q167 6 139 28Q98 62 83.5 115Q69 168 88 218Q90 222 90 225Q90 233 82.5 236Q75 239 69 233Q67 232 66 230Q48 207 45 177Q42 147 54 120Q28 142 14 176Q0 210 2 245Q4 266 8 277Q12 294 23 314Q40 341 68.5 359.5Q97 378 129 382Q165 387 198 379Q233 371 258 348Q288 321 297 282.5Q306 244 291 207L288 202Q284 192 272 175Z';
const INNER = 'M204 309Q193 319 181 322Q164 328 146 322Q131 317 119 305Q137 300 148.5 288Q160 276 164 261Q167 249 161 227L158 213Q154 189 162 169Q169 185 175 192Q181 199 194 210.5Q207 222 212 229Q220 239 223 252Q224 256 224 261Q225 274 219.5 287.5Q214 301 204 309Z';
const VB_W = 306;
const VB_H = 387;

/** 0 → 1 → 0 forever, eased like breathing; `period` in ms. */
function useWave(period: number, phase: number, off: boolean) {
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (off) { v.setValue(0.5); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: period / 2, easing: ease, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: period / 2, easing: ease, useNativeDriver: true }),
    ]));
    const t = setTimeout(() => loop.start(), phase);
    return () => { clearTimeout(t); loop.stop(); };
  }, [off, period, phase, v]);
  return v;
}

/** A flame layer that stretches and sways from its base, so the tip moves and the bottom stays put. */
function Tongue({ w, h, left, bottom, stretch, sway, children }: {
  w: number; h: number; left: number; bottom: number; stretch: Animated.Value; sway: Animated.Value; children: React.ReactNode;
}) {
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', width: w, height: h, left, bottom,
      transform: [
        { translateY: h / 2 },
        { scaleY: stretch.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.07] }) },
        { scaleX: stretch.interpolate({ inputRange: [0, 1], outputRange: [1.04, 0.96] }) },
        { skewX: sway.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '5deg'] }) },
        { translateY: -h / 2 },
      ],
    }}>{children}</Animated.View>
  );
}

/** One spark: rises from the flame, drifts sideways, fades and shrinks, then starts again. */
function Spark({ size, color, fromX, drift, rise, delay, period, off }: {
  size: number; color: string; fromX: number; drift: number; rise: number; delay: number; period: number; off: boolean;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (off) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: period, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [off, delay, period, v]);
  if (off) return null;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: fromX - size / 2, bottom: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: color,
      opacity: v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift * 0.4, drift] }) },
        { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) },
      ],
    }} />
  );
}

export function Campfire({ width, lit = true, delay = 0, onLit }: { width: number; lit?: boolean; delay?: number; onLit?: () => void }) {
  const reduce = useReduceMotion();
  const off = reduce;
  const flameH = width * 0.78;
  const flameW = flameH * (VB_W / VB_H);
  const logsH = width * 0.26;
  const height = flameH + logsH * 0.6;
  const base = logsH * 0.42; // flames start a little inside the logs
  const cx = width / 2;

  // Three layers, each with its own rhythm, so the fire never repeats in an obvious way.
  const s1 = useWave(760, 0, off), w1 = useWave(1300, 120, off);
  const s2 = useWave(540, 200, off), w2 = useWave(980, 0, off);
  const s3 = useWave(420, 90, off), w3 = useWave(700, 300, off);
  const glow = useWave(1600, 0, off);

  // Ignition: the ember glows, then the flame springs up past full size and settles.
  const grow = useRef(new Animated.Value(lit || reduce ? 1 : 0)).current;
  const ember = useWave(900, 0, off);
  useEffect(() => {
    if (!lit) { grow.setValue(0); return; }
    if (reduce) { grow.setValue(1); onLit?.(); return; }
    const a = Animated.sequence([
      Animated.delay(delay),
      Animated.spring(grow, { toValue: 1, friction: 4.5, tension: 60, useNativeDriver: true }),
    ]);
    a.start(({ finished }) => { if (finished) onLit?.(); });
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, reduce, delay]);

  const sparks = useMemo(() => [
    { size: 6, color: '#FCD34D', dx: -0.12, drift: -14, delay: 0, period: 1500 },
    { size: 4, color: '#FDBA74', dx: 0.08, drift: 18, delay: 380, period: 1300 },
    { size: 5, color: '#C4B5FD', dx: 0.02, drift: -6, delay: 760, period: 1700 },
    { size: 4, color: '#FCD34D', dx: 0.15, drift: 10, delay: 1100, period: 1400 },
    { size: 3, color: '#FFFFFF', dx: -0.05, drift: 22, delay: 540, period: 1200 },
    { size: 5, color: '#A78BFA', dx: -0.18, drift: -20, delay: 1400, period: 1800 },
  ], []);

  const flameLeft = cx - flameW / 2;
  const innerW = flameW * 0.68, innerH = flameH * 0.68;

  return (
    <View pointerEvents="none" style={{ width, height }}>
      {/* Warm light on the ground and behind the flame. */}
      <Animated.View style={{
        position: 'absolute', left: -width * 0.5, top: -height * 0.35, width: width * 2, height: height * 1.6,
        opacity: Animated.multiply(grow, glow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] })),
        transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.05] }) }],
      }}>
        {/* Drawn well inside its own box, so the light fades out instead of ending at an edge. */}
        <Svg width={width * 2} height={height * 1.6}>
          <Defs>
            <RadialGradient id="cf-glow" cx="50%" cy="58%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#FDBA74" stopOpacity="0.55" />
              <Stop offset="0.45" stopColor="#FB923C" stopOpacity="0.18" />
              <Stop offset="1" stopColor="#FB923C" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx={width} cy={height * 0.95} rx={width * 0.95} ry={height * 0.75} fill="url(#cf-glow)" />
        </Svg>
      </Animated.View>

      {/* The flame, grown from its base on ignition. */}
      <Animated.View style={[StyleSheet.absoluteFill, {
        opacity: grow.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }),
        transform: [
          { translateY: (height - base) / 2 },
          { scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.05, 1] }) },
          { translateY: -(height - base) / 2 },
        ],
      }]}>
        <Tongue w={flameW} h={flameH} left={flameLeft} bottom={base} stretch={s1} sway={w1}>
          <Svg width={flameW} height={flameH} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Defs>
              <LinearGradient id="cf-outer" x1="0" y1="1" x2="0" y2="0">
                <Stop offset="0" stopColor="#F97316" />
                <Stop offset="1" stopColor="#FB923C" />
              </LinearGradient>
            </Defs>
            <Path d={OUTER} fill="url(#cf-outer)" stroke="#C2410C" strokeWidth={14} strokeLinejoin="round" />
          </Svg>
        </Tongue>
        <Tongue w={innerW} h={innerH} left={cx - innerW / 2} bottom={base + flameH * 0.04} stretch={s2} sway={w2}>
          <Svg width={innerW} height={innerH} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Defs>
              <LinearGradient id="cf-inner" x1="0" y1="1" x2="0" y2="0">
                <Stop offset="0" stopColor="#FBBF24" />
                <Stop offset="1" stopColor="#FDE68A" />
              </LinearGradient>
            </Defs>
            <Path d={OUTER} fill="url(#cf-inner)" />
          </Svg>
        </Tongue>
        {/* The streak mark's own inner tongue, white-hot, in the place it has on the badge. */}
        <Tongue w={flameW} h={flameH} left={flameLeft} bottom={base} stretch={s3} sway={w3}>
          <Svg width={flameW} height={flameH} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Path d={INNER} fill="#FFF7ED" />
          </Svg>
        </Tongue>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: base + flameH * 0.35, height: 1 }}>
          {sparks.map((p, i) => (
            <Spark key={i} size={p.size} color={p.color} fromX={cx + p.dx * width} drift={p.drift}
              rise={flameH * 0.75} delay={p.delay} period={p.period} off={off || !lit} />
          ))}
        </View>
      </Animated.View>

      {/* Ember: glows on the logs before the fire catches. */}
      <Animated.View style={{
        position: 'absolute', left: cx - width * 0.14, bottom: logsH * 0.38, width: width * 0.28, height: width * 0.12, borderRadius: width,
        backgroundColor: '#FB923C',
        opacity: Animated.multiply(grow.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }), ember.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.95] })),
      }} />

      {/* Two crossed logs in Leo's outline style. */}
      <View style={{ position: 'absolute', left: 0, bottom: 0, width, height: logsH }}>
        <Svg width={width} height={logsH} viewBox="0 0 200 52">
          <G>
            <G rotation={-12} origin="100,30">
              <Rect x={24} y={20} width={152} height={22} rx={11} fill="#9A5A32" stroke="#5B2E17" strokeWidth={4} />
              <Ellipse cx={164} cy={31} rx={8} ry={9} fill="#E0A877" stroke="#5B2E17" strokeWidth={3} />
            </G>
            <G rotation={12} origin="100,30">
              <Rect x={24} y={20} width={152} height={22} rx={11} fill="#B06A3B" stroke="#5B2E17" strokeWidth={4} />
              <Ellipse cx={36} cy={31} rx={8} ry={9} fill="#E8B88A" stroke="#5B2E17" strokeWidth={3} />
              <Path d="M60 27 H120 M80 35 H140" stroke="#7A4322" strokeWidth={3} strokeLinecap="round" />
            </G>
          </G>
        </Svg>
      </View>
    </View>
  );
}

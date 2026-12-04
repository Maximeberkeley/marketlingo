import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { COLORS } from '../../lib/constants';

/**
 * The Course orbit: a thin ring, the day's progress as a glowing gradient arc
 * with a bright head, a soft halo behind Leo and a few twinkling stars. Presentation only: the
 * fraction comes from the same five activities the ring has always counted.
 */

/** The orbit's radius and centre inside its canvas; the canvas is wider than the ring so thick strokes are never clipped. */
export const ORBIT = { radius: 132.5, canvas: 300, centre: 150, track: 10, arc: 10, glow: 20 } as const;

const STARS: Array<{ left: `${number}%`; top: number; size: number; diamond?: boolean; delay: number; duration: number }> = [
  { left: '7%', top: 28, size: 3, delay: 0, duration: 2600 },
  { left: '29%', top: 16, size: 5, diamond: true, delay: 900, duration: 3200 },
  { left: '71%', top: 20, size: 3, delay: 400, duration: 2200 },
  { left: '90%', top: 34, size: 5, diamond: true, delay: 1500, duration: 3000 },
  { left: '4%', top: 232, size: 4, diamond: true, delay: 700, duration: 2800 },
  { left: '95%', top: 226, size: 3, delay: 1200, duration: 2400 },
  { left: '50%', top: 360, size: 4, diamond: true, delay: 300, duration: 3400 },
];

function Star({ star, moving }: { star: typeof STARS[number]; moving: boolean }) {
  const twinkle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    twinkle.setValue(0);
    if (!moving) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(star.delay),
      Animated.timing(twinkle, { toValue: 1, duration: star.duration / 2, easing: ease, useNativeDriver: true }),
      Animated.timing(twinkle, { toValue: 0, duration: star.duration / 2, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [moving, star.delay, star.duration, twinkle]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.star,
        {
          left: star.left,
          top: star.top,
          width: star.size,
          height: star.size,
          borderRadius: star.diamond ? 1 : star.size / 2,
          opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.95] }),
          transform: [
            { rotate: star.diamond ? '45deg' : '0deg' },
            { scale: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] }) },
          ],
        },
      ]}
    />
  );
}

export function OrbitRing({ fraction, moving }: { fraction: number; moving: boolean }) {
  const progress = Math.max(0, Math.min(1, fraction));
  const { radius, canvas, centre } = ORBIT;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  // The bright head rides the end of the arc (clockwise from the top).
  const angle = -Math.PI / 2 + progress * 2 * Math.PI;
  const headX = centre + radius * Math.cos(angle);
  const headY = centre + radius * Math.sin(angle);
  const showHead = progress > 0 && progress < 1;

  return (
    <>
      {STARS.map((star, index) => <Star key={index} star={star} moving={moving} />)}
      <View pointerEvents="none" style={styles.canvas}>
        {/* Halo behind Leo and the ring itself. */}
        <Svg width={canvas} height={canvas} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="leoHalo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={COLORS.accent} stopOpacity={0.24} />
              <Stop offset="0.6" stopColor={COLORS.accent} stopOpacity={0.08} />
              <Stop offset="1" stopColor={COLORS.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={centre} cy={centre + 10} r={92} fill="url(#leoHalo)" />
          <Circle cx={centre} cy={centre} r={radius} fill="none" stroke={COLORS.accentMedium} strokeWidth={ORBIT.track} />
        </Svg>
        {/* Progress: a soft glow under a gradient arc, then the bright head. */}
        <Svg width={canvas} height={canvas} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="orbitArc" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={COLORS.courseHeader} />
              <Stop offset="1" stopColor={COLORS.accent} />
            </LinearGradient>
          </Defs>
          {progress > 0 && <>
            <Circle cx={centre} cy={centre} r={radius} fill="none" stroke={COLORS.accent} strokeOpacity={0.22} strokeWidth={ORBIT.glow}
              strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={offset} rotation={-90} origin={`${centre}, ${centre}`} />
            <Circle cx={centre} cy={centre} r={radius} fill="none" stroke="url(#orbitArc)" strokeWidth={ORBIT.arc}
              strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={offset} rotation={-90} origin={`${centre}, ${centre}`} />
          </>}
          {showHead && <>
            <Circle cx={headX} cy={headY} r={12} fill={COLORS.accent} fillOpacity={0.25} />
            <Circle cx={headX} cy={headY} r={6.5} fill={COLORS.textOnAccent} stroke={COLORS.accent} strokeWidth={3} />
          </>}
        </Svg>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Same centre as the old 268 pt ring (left 50%, top 42 + 134), on a wider canvas.
  canvas: { position: 'absolute', width: ORBIT.canvas, height: ORBIT.canvas, left: '50%', marginLeft: -ORBIT.centre, top: 42 + 134 - ORBIT.centre, zIndex: 0 },
  star: { position: 'absolute', backgroundColor: COLORS.accent, zIndex: 0 },
});

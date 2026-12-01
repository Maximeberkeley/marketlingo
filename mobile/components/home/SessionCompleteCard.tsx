/**
 * The moment after a lesson: a night-violet scene with Leo glowing in the middle, the XP counting up in gold,
 * the streak and the stage bar filling, and a reason to come back tomorrow.
 *
 * Motion: only transforms and opacity run on the native driver; the counters tick through a JS listener.
 * Every loop stops and every number lands at its final value when the phone asks for reduced motion.
 * The scene keeps its own night palette in light and dark mode, because the celebration is the brand's moment.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, Easing, LayoutChangeEvent, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LeoAnimated } from '../mascot/LeoAnimated';
import { useLessonCompleteLeo } from '../mascot/useLeoAnimations';
import { useAuth } from '../../hooks/useAuth';
import { STARTUP_STAGES } from '../../hooks/useUserXP';
import { ConfettiBurst } from '../ui/ConfettiBurst';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';
import { Twinkles } from '../shop/Scene';
import { Spin, useReduceMotion } from '../shop/Motion';

interface SessionCompleteCardProps {
  dayNumber: number;
  marketName: string;
  marketEmoji: string;
  xpEarned: number;
  streak: number;
  lessonTitle: string;
  totalXP: number;
  stageName: string;
  onContinue: () => void;
  onDismiss: () => void;
  onAskMentor?: () => void;
  mentorName?: string;
}

const NIGHT = ['#0E0A22', '#1A1240', '#2A1863'] as const;
const VIOLET = '#8B5CF6';
const LAVENDER = '#C4B5FD';
const GOLD = '#FBBF24';
const GOLD_SOFT = '#FDE68A';
const EMBER = '#FB923C';
const INK = '#F5F3FF';
const MUTED = 'rgba(237, 233, 254, 0.64)';
const TILE = 'rgba(255, 255, 255, 0.06)';
const TILE_EDGE = 'rgba(196, 181, 253, 0.18)';

const COUNT_MS = 1000;
const fmt = (n: number) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Where the learner stands in the startup stages, before and after this lesson's XP. */
function stageProgress(stageName: string, totalXP: number, xpEarned: number) {
  const idx = STARTUP_STAGES.findIndex(s => s.name === stageName);
  if (idx < 0) return null;
  const cur = STARTUP_STAGES[idx];
  const next = STARTUP_STAGES[idx + 1] || null;
  const pct = (xp: number) => (next ? Math.min(1, Math.max(0, (xp - cur.xpRequired) / (next.xpRequired - cur.xpRequired))) : 1);
  return {
    name: cur.name,
    description: cur.description,
    next: next?.name ?? null,
    toNext: next ? Math.max(0, next.xpRequired - totalXP) : 0,
    from: pct(totalXP - xpEarned),
    to: pct(totalXP),
  };
}

/** A value that eases from `from` to `to` after `delay`, reported as a whole number. Lands instantly when reduced. */
function useCountUp(from: number, to: number, delay: number, reduce: boolean, onLand?: () => void) {
  const [shown, setShown] = useState(reduce ? to : from);
  const v = useRef(new Animated.Value(from)).current;
  useEffect(() => {
    if (reduce) { setShown(to); return; }
    const id = v.addListener(({ value }) => setShown(Math.round(value)));
    const anim = Animated.timing(v, { toValue: to, duration: COUNT_MS, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start(({ finished }) => { if (finished) onLand?.(); });
    return () => { anim.stop(); v.removeListener(id); };
  }, [from, to, reduce]);
  return shown;
}

/** A 0 → 1 driver that starts after `delay` (for staggered rises). */
function useEntrance(delay: number, reduce: boolean) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reduce]);
  return v;
}

/** A gentle back-and-forth between 0 and 1, forever, unless reduced. */
function useLoop(period: number, reduce: boolean, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) { v.setValue(0.5); return; }
    const half = period / 2;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [reduce]);
  return v;
}

function Rise({ v, children, style }: { v: Animated.Value; children: React.ReactNode; style?: any }) {
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** The soft violet-and-gold halo behind Leo. */
function Halo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="scHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={GOLD_SOFT} stopOpacity={0.55} />
          <Stop offset="0.28" stopColor={VIOLET} stopOpacity={0.5} />
          <Stop offset="0.65" stopColor={VIOLET} stopOpacity={0.14} />
          <Stop offset="1" stopColor={VIOLET} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#scHalo)" />
    </Svg>
  );
}

/** Slow-turning light rays that fade out from the middle, with no hard core. */
function Rays({ size, cx, cy }: { size: number; cx: number; cy: number }) {
  const rays = 18;
  const wedges = Array.from({ length: rays }, (_, i) => {
    const a0 = (i * 2 * Math.PI) / rays;
    const a1 = a0 + Math.PI / rays;
    const p = (a: number) => `${(Math.cos(a) * 100).toFixed(2)} ${(Math.sin(a) * 100).toFixed(2)}`;
    return `M0 0 L${p(a0)} L${p(a1)} Z`;
  });
  return (
    <Spin period={48000} style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        <Defs>
          <RadialGradient id="scRays" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse">
            <Stop offset="0.1" stopColor={GOLD_SOFT} stopOpacity={0.2} />
            <Stop offset="0.6" stopColor={GOLD_SOFT} stopOpacity={0.06} />
            <Stop offset="1" stopColor={GOLD_SOFT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {wedges.map((d, i) => <Path key={i} d={d} fill="url(#scRays)" />)}
      </Svg>
    </Spin>
  );
}

export function SessionCompleteCard({
  dayNumber, marketName, marketEmoji, xpEarned, streak,
  lessonTitle, totalXP, stageName, onContinue, onDismiss, onAskMentor, mentorName,
}: SessionCompleteCardProps) {
  const { user } = useAuth();
  const leo = useLessonCompleteLeo(user?.id, streak);
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const leoSize = compact ? 112 : 164;
  const stage = useMemo(() => stageProgress(stageName, totalXP, xpEarned), [stageName, totalXP, xpEarned]);

  // Entrance: the scene fades in, Leo pops, then each block rises a beat after the one above it.
  const scene = useEntrance(0, reduce);
  const pop = useRef(new Animated.Value(reduce ? 1 : 0.6)).current;
  const rTitle = useEntrance(220, reduce);
  const rXp = useEntrance(380, reduce);
  const rTiles = useEntrance(520, reduce);
  const rStage = useEntrance(660, reduce);
  const rActions = useEntrance(820, reduce);

  // Loops: Leo's halo breathes, the flame flickers, a sheen sweeps the button.
  const breathe = useLoop(3200, reduce);
  const flicker = useLoop(900, reduce, 600);
  const sheen = useRef(new Animated.Value(0)).current;
  const xpPop = useRef(new Animated.Value(1)).current;

  const xpShown = useCountUp(0, xpEarned, 520, reduce, () => {
    triggerHaptic('medium');
    Animated.sequence([
      Animated.timing(xpPop, { toValue: 1.12, duration: 140, useNativeDriver: true }),
      Animated.spring(xpPop, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
    ]).start();
  });
  const totalShown = useCountUp(Math.max(0, totalXP - xpEarned), totalXP, 620, reduce);

  // The stage bar fills from where this lesson started to where it ends.
  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(stage ? (reduce ? stage.to : stage.from) : 0)).current;
  useEffect(() => {
    if (!stage) return;
    if (reduce) { bar.setValue(stage.to); return; }
    const a = Animated.timing(bar, { toValue: stage.to, duration: 900, delay: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [stage?.to, reduce]);

  const [btnW, setBtnW] = useState(0);
  useEffect(() => {
    if (reduce || !btnW) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(1400),
      Animated.timing(sheen, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(sheen, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduce, btnW]);

  useEffect(() => {
    triggerCelebration();
    playSound('celebration');
    if (!reduce) Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, []);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Day ${dayNumber} done in ${marketName} on MarketLingo ${marketEmoji}\n\n"${lessonTitle}"\n+${xpEarned} XP · ${streak}-day streak · ${stageName}`.trim(),
        title: `MarketLingo — Day ${dayNumber} complete`,
      });
    } catch (_) {}
  };

  const haloSize = leoSize * 2.1;
  const burstSize = Math.min(width * 1.25, 520);
  const nextStreak = streak + 1;

  return (
    <Animated.View style={[styles.overlay, { opacity: scene }]}>
      <LinearGradient colors={NIGHT} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Twinkles w={width} h={height * 0.55} color={GOLD_SOFT} points={[[0.12, 0.22, 14], [0.86, 0.14, 18], [0.2, 0.62, 10], [0.9, 0.5, 12], [0.7, 0.3, 8]]} />
      </View>
      <ConfettiBurst show count={28} />

      <ScrollView contentContainerStyle={[styles.scroll, compact && { paddingVertical: 20 }]} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.column}>
          {/* Leo in his glow */}
          <View style={[styles.leoStage, { width: haloSize, height: leoSize * 1.35 }]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Rays size={burstSize} cx={haloSize / 2} cy={(leoSize * 1.35) / 2} />
            </View>
            <Animated.View pointerEvents="none" style={{
              position: 'absolute', width: haloSize, height: haloSize, top: (leoSize * 1.35 - haloSize) / 2,
              opacity: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
              transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }],
            }}>
              <Halo size={haloSize} />
            </Animated.View>
            <Animated.View style={{ transform: [{ scale: pop }] }}>
              {leo.clip
                ? <LeoAnimated clip={leo.clip} size={leoSize} fallback="celebrating" onEnd={leo.onEnd} />
                : <View style={{ width: leoSize, height: leoSize }} />}
            </Animated.View>
          </View>

          <Rise v={rTitle} style={styles.center}>
            <Text style={styles.kicker}>Day {dayNumber} · {marketName}</Text>
            <Text style={[styles.title, compact && { fontSize: 26 }]}>Lesson complete</Text>
            <Text style={styles.lesson} numberOfLines={2}>“{lessonTitle}”</Text>
          </Rise>

          {/* The XP, counting up in gold */}
          <Rise v={rXp} style={styles.center}>
            <Animated.View style={[styles.xpRow, compact && { marginTop: 12, marginBottom: 12 }, { transform: [{ scale: xpPop }] }]}>
              <MaterialCommunityIcons name="flask" size={compact ? 26 : 30} color={GOLD} />
              <Text style={[styles.xpValue, compact && { fontSize: 44 }]} accessibilityLabel={`${xpEarned} XP earned`}>+{fmt(xpShown)}</Text>
              <Text style={styles.xpUnit}>XP</Text>
            </Animated.View>
          </Rise>

          <Rise v={rTiles} style={styles.tiles}>
            <View style={styles.tile}>
              <Animated.View style={{ transform: [{ scale: flicker.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.1] }) }] }}>
                <MaterialCommunityIcons name="fire" size={22} color={EMBER} />
              </Animated.View>
              <View>
                <Text style={styles.tileValue}>{streak}</Text>
                <Text style={styles.tileLabel}>day streak</Text>
              </View>
            </View>
            <View style={styles.tile}>
              <MaterialCommunityIcons name="star-four-points" size={20} color={LAVENDER} />
              <View>
                <Text style={styles.tileValue}>{fmt(totalShown)}</Text>
                <Text style={styles.tileLabel}>total XP</Text>
              </View>
            </View>
          </Rise>

          {stage && (
            <Rise v={rStage} style={styles.stageCard}>
              <View style={styles.stageHead}>
                <Text style={styles.stageName}>{stage.name}</Text>
                <Text style={styles.stageNote}>
                  {stage.next ? `${fmt(stage.toNext)} XP to ${stage.next}` : 'Top stage reached'}
                </Text>
              </View>
              <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}>
                {barW > 0 && (
                  <Animated.View style={[styles.fillClip, {
                    transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }],
                  }]}>
                    <LinearGradient colors={[VIOLET, '#A78BFA', GOLD_SOFT, GOLD]} locations={[0, 0.8, 0.94, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
                  </Animated.View>
                )}
              </View>
              {!stage.next && <Text style={styles.stageDesc}>{stage.description}. Keep stacking days.</Text>}
            </Rise>
          )}

          <Rise v={rActions} style={styles.actions}>
            <View style={styles.tomorrow}>
              <MaterialCommunityIcons name="weather-night" size={15} color={LAVENDER} />
              <Text style={styles.tomorrowText}>
                Day {dayNumber + 1} unlocks tomorrow. Make it a {nextStreak}-day streak.
              </Text>
            </View>

            <Pressable
              onPress={onContinue}
              onLayout={(e: LayoutChangeEvent) => setBtnW(e.nativeEvent.layout.width)}
              style={({ pressed }) => [styles.continueBtn, pressed && { transform: [{ scale: 0.98 }] }]}
              accessibilityRole="button"
            >
              <LinearGradient colors={['#9D6BFF', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              {btnW > 0 && (
                <Animated.View pointerEvents="none" style={[styles.sheen, {
                  transform: [{ translateX: sheen.interpolate({ inputRange: [0, 1], outputRange: [-120, btnW + 40] }) }, { rotate: '18deg' }],
                }]}>
                  <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
                </Animated.View>
              )}
              <Text style={styles.continueText}>Continue</Text>
            </Pressable>

            {onAskMentor && (
              <Pressable onPress={onAskMentor} style={styles.ghostBtn} accessibilityRole="button">
                <Text style={styles.ghostText}>Discuss with {mentorName || 'Mentor'}</Text>
              </Pressable>
            )}
            <Pressable onPress={handleShare} style={styles.shareBtn} accessibilityRole="button" hitSlop={8}>
              <MaterialCommunityIcons name="export-variant" size={16} color={LAVENDER} />
              <Text style={styles.shareText}>Share your day</Text>
            </Pressable>
          </Rise>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: NIGHT[0], zIndex: 100 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 36 },
  column: { width: '100%', maxWidth: 380, alignSelf: 'center', alignItems: 'center' },
  center: { alignItems: 'center', width: '100%' },
  leoStage: { alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  kicker: { fontSize: 13, fontWeight: '700', color: LAVENDER, letterSpacing: 0.3, marginBottom: 6 },
  title: { fontSize: 32, fontWeight: '800', color: INK, letterSpacing: -0.5, marginBottom: 6 },
  lesson: { fontSize: 14, fontStyle: 'italic', color: MUTED, textAlign: 'center', paddingHorizontal: 12, lineHeight: 20 },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 18 },
  xpValue: {
    fontSize: 52, fontWeight: '800', color: GOLD, letterSpacing: -1, fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(251, 191, 36, 0.55)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 18,
  },
  xpUnit: { fontSize: 20, fontWeight: '800', color: GOLD_SOFT, marginTop: 14 },
  tiles: { flexDirection: 'row', gap: 10, width: '100%', marginBottom: 10 },
  tile: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14,
    backgroundColor: TILE, borderRadius: 16, borderWidth: 1, borderColor: TILE_EDGE,
  },
  tileValue: { fontSize: 18, fontWeight: '800', color: INK, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 12, color: MUTED, fontWeight: '500' },
  stageCard: {
    width: '100%', padding: 14, borderRadius: 16, backgroundColor: TILE, borderWidth: 1, borderColor: TILE_EDGE, marginBottom: 18,
  },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  stageName: { fontSize: 15, fontWeight: '800', color: INK },
  stageNote: { fontSize: 12, fontWeight: '600', color: LAVENDER },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fillClip: { ...StyleSheet.absoluteFillObject, borderRadius: 4, overflow: 'hidden' },
  stageDesc: { fontSize: 12, color: MUTED, marginTop: 8 },
  actions: { width: '100%', alignItems: 'center' },
  tomorrow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14, paddingHorizontal: 6 },
  tomorrowText: { flexShrink: 1, fontSize: 13, color: MUTED, lineHeight: 18 },
  continueBtn: {
    width: '100%', height: 54, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    shadowColor: VIOLET, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.55, shadowRadius: 22, elevation: 10,
  },
  sheen: { position: 'absolute', top: -20, bottom: -20, left: 0, width: 70 },
  continueText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.2 },
  ghostBtn: {
    width: '100%', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10,
    borderWidth: 1, borderColor: TILE_EDGE, backgroundColor: TILE,
  },
  ghostText: { fontSize: 14, fontWeight: '700', color: INK },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, paddingVertical: 6 },
  shareText: { fontSize: 14, fontWeight: '700', color: LAVENDER },
});

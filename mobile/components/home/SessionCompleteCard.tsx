/**
 * The moment after a lesson, in the same language as the rest of the app (see app/daily-leo.tsx):
 * the theme's own background, a purple eyebrow over a heavy headline, Leo with one speech-bubble line,
 * the day's numbers in the app's XP and streak badge colours, and the purple Continue button.
 *
 * Motion is a single settle: the blocks fade up once, the XP counts up and the stage bar fills.
 * Transforms and opacity run on the native driver; the counters tick through a listener.
 * Everything lands still under reduced motion.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LeoAnimated } from '../mascot/LeoAnimated';
import { useLessonCompleteLeo } from '../mascot/useLeoAnimations';
import { SpeechBubble } from '../ui/SpeechBubble';
import { useAuth } from '../../hooks/useAuth';
import { STARTUP_STAGES } from '../../hooks/useUserXP';
import { COLORS, SHADOWS } from '../../lib/constants';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';
import { useReduceMotion } from '../shop/Motion';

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

const fmt = (n: number) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** One whole line for Leo's bubble, about eight words, picked from the learner's streak. */
function leoLine(streak: number): string {
  if (streak >= 30) return `${streak} days straight. You're unstoppable.`;
  if (streak >= 7) return `${streak} days in a row. Keep going!`;
  if (streak >= 2) return `That's ${streak} days in a row. Nice!`;
  return 'Nice work. Same time tomorrow?';
}

/** Where the learner stands in the startup stages, before and after this lesson's XP. */
function stageProgress(stageName: string, totalXP: number, xpEarned: number) {
  const idx = STARTUP_STAGES.findIndex(s => s.name === stageName);
  if (idx < 0) return null;
  const cur = STARTUP_STAGES[idx];
  const next = STARTUP_STAGES[idx + 1] || null;
  const pct = (xp: number) => (next ? Math.min(1, Math.max(0, (xp - cur.xpRequired) / (next.xpRequired - cur.xpRequired))) : 1);
  return {
    name: cur.name,
    next: next?.name ?? null,
    toNext: next ? Math.max(0, next.xpRequired - totalXP) : 0,
    from: pct(totalXP - xpEarned),
    to: pct(totalXP),
  };
}

function useCountUp(from: number, to: number, delay: number, reduce: boolean) {
  const [shown, setShown] = useState(reduce ? to : from);
  const v = useRef(new Animated.Value(from)).current;
  useEffect(() => {
    if (reduce) { setShown(to); return; }
    const id = v.addListener(({ value }) => setShown(Math.round(value)));
    const a = Animated.timing(v, { toValue: to, duration: 900, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => { a.stop(); v.removeListener(id); };
  }, [from, to, reduce]);
  return shown;
}

function useSettle(delay: number, reduce: boolean) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reduce]);
  return { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] };
}

export function SessionCompleteCard({
  dayNumber, marketName, marketEmoji, xpEarned, streak,
  lessonTitle, totalXP, stageName, onContinue, onDismiss, onAskMentor, mentorName,
}: SessionCompleteCardProps) {
  const { user } = useAuth();
  const leo = useLessonCompleteLeo(user?.id, streak);
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 760;
  const leoSize = compact ? 124 : 190;
  const stage = useMemo(() => stageProgress(stageName, totalXP, xpEarned), [stageName, totalXP, xpEarned]);

  const head = useSettle(0, reduce);
  const scene = useSettle(120, reduce);
  const stats = useSettle(260, reduce);
  const foot = useSettle(380, reduce);

  const xpShown = useCountUp(0, xpEarned, 350, reduce);
  const totalShown = useCountUp(Math.max(0, totalXP - xpEarned), totalXP, 350, reduce);

  const [barW, setBarW] = useState(0);
  const bar = useRef(new Animated.Value(stage ? (reduce ? stage.to : stage.from) : 0)).current;
  useEffect(() => {
    if (!stage) return;
    if (reduce) { bar.setValue(stage.to); return; }
    const a = Animated.timing(bar, { toValue: stage.to, duration: 800, delay: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [stage?.to, reduce]);

  useEffect(() => {
    triggerCelebration();
    playSound('celebration');
  }, []);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Day ${dayNumber} done in ${marketName} on MarketLingo ${marketEmoji}\n\n"${lessonTitle}"\n+${xpEarned} XP · ${streak}-day streak`.trim(),
        title: `MarketLingo — Day ${dayNumber} complete`,
      });
    } catch (_) {}
  };

  return (
    <View style={styles.overlay}>
      <ScrollView
        contentContainerStyle={[styles.root, { paddingTop: insets.top + (compact ? 16 : 28), paddingBottom: insets.bottom + 22 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.heading, head]}>
          <Text style={styles.eyebrow}>{`DAY ${dayNumber} · ${marketName.toUpperCase()}`}</Text>
          <Text style={[styles.title, compact && { fontSize: 28, lineHeight: 34 }]}>Lesson complete</Text>
          <Text style={styles.lesson} numberOfLines={2}>{lessonTitle}</Text>
        </Animated.View>

        <Animated.View style={[styles.scene, scene]}>
          <SpeechBubble text={leoLine(streak)} tail="bottom-center" showLabel style={styles.bubble} />
          <View style={{ width: leoSize, height: leoSize, alignItems: 'center', justifyContent: 'center' }}>
            {leo.clip
              ? <LeoAnimated clip={leo.clip} size={leoSize} fallback="celebrating" onEnd={leo.onEnd} />
              : null}
          </View>
        </Animated.View>

        <Animated.View style={[styles.stats, stats]}>
          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: COLORS.xpBadgeSurface, borderColor: COLORS.xpBadgeBorder }]}>
              <MaterialCommunityIcons name="flask" size={18} color={COLORS.xpBadgeIcon} />
              <Text style={[styles.badgeValue, { color: COLORS.xpBadgeText }]} accessibilityLabel={`${xpEarned} XP earned`}>+{fmt(xpShown)}</Text>
              <Text style={styles.badgeLabel}>XP earned</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: COLORS.streakBadgeSurface, borderColor: COLORS.streakBadgeBorder }]}>
              <MaterialCommunityIcons name="fire" size={18} color={COLORS.streak} />
              <Text style={[styles.badgeValue, { color: COLORS.streak }]}>{streak}</Text>
              <Text style={styles.badgeLabel}>day streak</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: COLORS.bg1, borderColor: COLORS.border }]}>
              <MaterialCommunityIcons name="star-four-points-outline" size={18} color={COLORS.accent} />
              <Text style={styles.badgeValue}>{fmt(totalShown)}</Text>
              <Text style={styles.badgeLabel}>total XP</Text>
            </View>
          </View>

          {stage && (
            <View style={styles.stage}>
              <View style={styles.stageHead}>
                <Text style={styles.stageName}>{stage.name}</Text>
                <Text style={styles.stageNote}>{stage.next ? `${fmt(stage.toNext)} XP to ${stage.next}` : 'Top stage reached'}</Text>
              </View>
              <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}>
                {barW > 0 && (
                  <Animated.View style={[styles.fill, {
                    transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }],
                  }]} />
                )}
              </View>
            </View>
          )}
        </Animated.View>

        <Animated.View style={[styles.footer, foot]}>
          <Text style={styles.caption}>Day {dayNumber + 1} unlocks tomorrow.</Text>
          <TouchableOpacity
            style={styles.continueButton}
            activeOpacity={0.88}
            onPress={() => { triggerHaptic('medium'); onContinue(); }}
            accessibilityRole="button"
          >
            <Text style={styles.continueText}>Continue</Text>
            <Feather name="arrow-right" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          {onAskMentor && (
            <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.85} onPress={onAskMentor} accessibilityRole="button">
              <Text style={styles.secondaryText}>Discuss with {mentorName || 'Mentor'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleShare} style={styles.shareButton} accessibilityRole="button" hitSlop={8}>
            <Feather name="share" size={15} color={COLORS.accent} />
            <Text style={styles.shareText}>Share your day</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.bg0, zIndex: 100 },
  root: { flexGrow: 1, paddingHorizontal: 22, justifyContent: 'space-between' },
  heading: { paddingTop: 12 },
  eyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.accent, letterSpacing: 1.2, marginBottom: 10 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '900', color: COLORS.textPrimary },
  lesson: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: COLORS.textSecondary, marginTop: 6 },
  scene: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  bubble: { maxWidth: 260, marginBottom: 6, alignSelf: 'center' },
  stats: { gap: 12, marginBottom: 18 },
  badges: { flexDirection: 'row', gap: 10 },
  badge: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, gap: 2 },
  badgeValue: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary, fontVariant: ['tabular-nums'], marginTop: 2 },
  badgeLabel: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary },
  stage: { padding: 14, borderRadius: 16, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  stageName: { fontSize: 15, fontWeight: '900', color: COLORS.textPrimary },
  stageNote: { fontSize: 12.5, fontWeight: '700', color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.accentMedium, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 4, backgroundColor: COLORS.accentFill },
  footer: { gap: 14 },
  caption: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', fontWeight: '600' },
  continueButton: { height: 58, borderRadius: 18, backgroundColor: COLORS.accentFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, ...SHADOWS.accent },
  continueText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  secondaryButton: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.accentSoft },
  secondaryText: { color: COLORS.accent, fontSize: 15, fontWeight: '800' },
  shareButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 2 },
  shareText: { color: COLORS.accent, fontSize: 14, fontWeight: '800' },
});

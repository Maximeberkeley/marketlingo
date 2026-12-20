/**
 * The streak goal sheet, opened from the streak badge on Home: how far the learner is
 * toward the goal they picked in onboarding, and a way to change it. When the streak
 * reaches the goal, Home opens it once in "reached" mode to celebrate and offer the next one.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../../lib/constants';
import { nextStreakGoal, StreakGoal, streakGoalProgress } from '../../lib/streakGoal';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { Campfire } from '../onboarding/Campfire';

const CHOICES = [7, 14, 30, 60, 100];

export function StreakGoalSheet({ visible, onClose, streak, goal, onSave, reached = false }: {
  visible: boolean;
  onClose: () => void;
  streak: number;
  goal: StreakGoal | null;
  onSave: (days: number) => void;
  reached?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const progress = streakGoalProgress(streak, goal);
  const next = goal ? nextStreakGoal(goal.days) : 7;
  const [pick, setPick] = useState<number>(goal?.days ?? 7);
  useEffect(() => {
    if (!visible) return;
    setPick(reached ? next : goal?.days ?? 7);
    if (reached) void triggerCelebration();
  }, [visible, reached, goal?.days, next]);

  const save = (days: number) => {
    void triggerHaptic('medium');
    onSave(days); // the parent closes the sheet
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.grabber} />
        <View style={styles.fire}><Campfire width={reached ? 120 : 92} /></View>

        {reached && goal ? (
          <>
            <Text style={styles.title}>{`${goal.days}-day goal reached!`}</Text>
            <Text style={styles.body}>{`Leo's fire has been burning for ${streak} days straight. Ready for the next one?`}</Text>
            <Pressable style={styles.primary} onPress={() => save(next)} accessibilityRole="button">
              <Text style={styles.primaryText}>{`Go for ${next} days`}</Text>
            </Pressable>
            <Pressable onPress={onClose} accessibilityRole="button"><Text style={styles.later}>Not now</Text></Pressable>
          </>
        ) : (
          <>
            <Text style={styles.title}>{goal ? 'Your streak goal' : 'Set a streak goal'}</Text>
            {goal && progress ? (
              <View style={styles.progress}>
                <View style={styles.progressHead}>
                  <Text style={styles.progressDays}>{`${progress.done} of ${goal.days} days`}</Text>
                  <Text style={styles.progressLeft}>{progress.left === 1 ? '1 to go' : `${progress.left} to go`}</Text>
                </View>
                <View style={styles.track}><View style={[styles.fill, { width: `${progress.pct * 100}%` }]} /></View>
              </View>
            ) : (
              <Text style={styles.body}>Every lesson adds a log to Leo's fire. How long will you keep it going?</Text>
            )}
            <Text style={styles.label}>{goal ? 'Change goal' : 'Pick a goal'}</Text>
            <View style={styles.choices}>
              {CHOICES.map(d => (
                <Pressable key={d} onPress={() => { void triggerHaptic('light'); setPick(d); }}
                  style={[styles.choice, pick === d && styles.choiceOn]} accessibilityRole="radio" accessibilityState={{ selected: pick === d }}>
                  <MaterialCommunityIcons name="fire" size={16} color={pick === d ? COLORS.streak : COLORS.textMuted} />
                  <Text style={[styles.choiceText, pick === d && { color: COLORS.streak }]}>{d}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={[styles.primary, goal?.days === pick && styles.primaryOff]} disabled={goal?.days === pick}
              onPress={() => save(pick)} accessibilityRole="button">
              <Text style={[styles.primaryText, goal?.days === pick && { color: COLORS.textMuted }]}>
                {goal?.days === pick ? 'Current goal' : `Set ${pick}-day goal`}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(15, 17, 26, 0.45)' },
  sheet: { backgroundColor: COLORS.bg0, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10, alignItems: 'stretch' },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: COLORS.border, marginBottom: 8 },
  fire: { alignItems: 'center', marginTop: 18, marginBottom: 4 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center', marginTop: 6 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: 6 },
  progress: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: COLORS.streakBadgeSurface, borderWidth: 1, borderColor: COLORS.streakBadgeBorder },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  progressDays: { fontSize: 16, fontWeight: '900', color: COLORS.streak },
  progressLeft: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.streakBadgeBorder, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: COLORS.streak },
  label: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary, marginTop: 18, marginBottom: 8 },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.bg2 },
  choiceOn: { borderColor: COLORS.streak, backgroundColor: COLORS.streakBadgeSurface },
  choiceText: { fontSize: 16, fontWeight: '900', color: COLORS.textPrimary },
  primary: { marginTop: 18, height: 56, borderRadius: 18, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', ...SHADOWS.accent },
  primaryOff: { backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, shadowOpacity: 0, elevation: 0 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  later: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: COLORS.textMuted, paddingVertical: 12 },
});

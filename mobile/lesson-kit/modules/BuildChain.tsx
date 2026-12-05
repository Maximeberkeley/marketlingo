import { stepScore } from '../screens/lessonCredit';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { tokens } from '../theme/tokens';
import { BuildChainExercise } from '../types';
import { ExerciseProps } from '../exercises/types';
import { Prompt, shuffle, tap, tick, useShake } from './shared';
import { ColorText } from '../components/ColorText';


/**
 * Build the Chain — tap the steps in the real order.
 * Each correct step snaps into the chain; the whole chain pulses when complete.
 */
export function BuildChain({ exercise, phase, onChange }: ExerciseProps<BuildChainExercise>) {
  const bank = useMemo(
    () => shuffle(exercise.steps.map((label, i) => ({ label, i }))),
    [exercise.id],
  );
  const [used, setUsed] = useState<number[]>([]);
  const [wrongs, setWrongs] = useState(0);
  const { shake, translateX } = useShake();
  const pulse = useMemo(() => new Animated.Value(0), [exercise.id]);

  useEffect(() => {
    setUsed([]);
    setWrongs(0);
    onChange({ canCheck: false, isCorrect: false });
  }, [exercise.id]);

  const complete = used.length === exercise.steps.length;
  // Reopened with Back after it was graded: the card remounts empty, so show the finished chain, not blank slots.
  const placed = phase === 'feedback' && used.length === 0 ? exercise.steps.map((_, i) => i) : used;

  useEffect(() => {
    if (!complete) return;
    onChange({ canCheck: true, isCorrect: wrongs === 0, score: stepScore(exercise.steps.length, wrongs), slips: wrongs });
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [complete, wrongs]);

  const pick = (stepIndex: number) => {
    if (phase === 'feedback' || complete) return;
    if (used.includes(stepIndex)) return;
    if (stepIndex === used.length) {
      tick(true);
      setUsed(u => [...u, stepIndex]);
    } else {
      tick(false);
      setWrongs(w => w + 1);
      shake();
    }
  };

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <View style={styles.wrap}>
      <Prompt eyebrow="Build the chain" text={exercise.prompt} />

      <Animated.View style={[styles.chain, { transform: [{ scale }] }]}>
        {exercise.steps.map((_, slot) => {
          // Only right taps fill a slot, so slot N holds step N. When the clock ran out
          // mid-chain, feedback fills the rest so the learner still sees the real order.
          const filled = slot < placed.length || phase === 'feedback';
          return (
            <View key={slot} style={styles.slotRow}>
              <View style={[styles.slot, filled && styles.slotFilled]}>
                <Text style={[styles.slotNum, filled && styles.slotNumFilled]}>{slot + 1}</Text>
                <ColorText
                  text={filled ? exercise.steps[placed[slot] ?? slot] : slot === 0 ? 'Starts here' : slot === exercise.steps.length - 1 ? 'Ends here' : 'Next'}
                  style={[styles.slotText, filled && styles.slotTextFilled]}
                  maxSentences={10000}
                  maxLength={1000000}
                />
              </View>
              {slot < exercise.steps.length - 1 && (
                <Feather
                  name="chevron-down"
                  size={12}
                  color={filled ? tokens.color.accent : tokens.color.border}
                  style={styles.arrow}
                />
              )}
            </View>
          );
        })}
      </Animated.View>

      {wrongs > 0 && (
        <Text style={styles.slips} accessibilityLiveRegion="polite">
          {phase === 'feedback' || complete
            ? `Right chain, with ${wrongs === 1 ? '1 tap' : `${wrongs} taps`} out of order on the way.`
            : 'That step comes later. Try another one.'}
        </Text>
      )}

      <Animated.View style={[styles.bank, { transform: [{ translateX }] }]}>
        {bank.map(({ label, i }) => {
          const spent = placed.includes(i);
          return (
            <TouchableOpacity
              key={i}
              disabled={spent || phase === 'feedback'}
              onPress={() => {
                tap();
                pick(i);
              }}
              style={[styles.tile, spent && styles.tileSpent]}
            >
              <Text style={[styles.tileText, spent && styles.tileTextSpent]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0, maxWidth: '100%', alignSelf: 'stretch' },
  chain: { gap: 0 },
  slotRow: { alignItems: 'stretch' },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    borderRadius: tokens.radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    paddingVertical: 8,
    paddingHorizontal: tokens.space.md,
    minHeight: 44,
  },
  slotFilled: {
    borderStyle: 'solid',
    borderColor: tokens.color.accent,
    backgroundColor: tokens.color.accentSoft,
  },
  slotNum: {
    fontSize: tokens.font.caption,
    fontWeight: '900',
    color: tokens.color.textMuted,
    width: 16,
    textAlign: 'center',
  },
  slotNumFilled: { color: tokens.color.accentDark },
  slotText: { flex: 1, minWidth: 0, flexShrink: 1, fontSize: tokens.font.caption + 2, fontWeight: '600', color: tokens.color.textMuted },
  slotTextFilled: { color: tokens.color.text, fontWeight: '800' },
  arrow: { alignSelf: 'center', marginVertical: 0 },
  slips: { marginTop: tokens.space.sm, fontSize: tokens.font.caption + 1, fontWeight: '700', color: tokens.color.textSecondary },
  bank: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.space.sm,
    marginTop: tokens.space.md,
  },
  tile: {
    maxWidth: '100%',
    minWidth: 0,
    flexShrink: 1,
    paddingHorizontal: tokens.space.md,
    paddingVertical: 8,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.card,
    borderWidth: 2,
    borderColor: tokens.color.borderStrong,
    borderBottomWidth: 4,
  },
  tileSpent: {
    backgroundColor: tokens.color.disabled,
    borderColor: tokens.color.disabled,
    borderBottomWidth: 2,
  },
  tileText: { flexShrink: 1, minWidth: 0, maxWidth: '100%', fontSize: tokens.font.caption + 2, fontWeight: '800', color: tokens.color.text },
  tileTextSpent: { color: tokens.color.disabledText },
});

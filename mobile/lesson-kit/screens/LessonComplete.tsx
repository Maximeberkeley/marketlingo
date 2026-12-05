import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeoAnimated } from '../../components/mascot/LeoAnimated';
import { useLessonCompleteLeo } from '../../components/mascot/useLeoAnimations';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StreakFlame } from '../../components/ui/StreakFlame';
import { router } from 'expo-router';
import { PrimaryButton } from '../components/PrimaryButton';
import { tokens } from '../theme/tokens';
import { playSound } from '../../lib/sounds';
import { triggerHaptic } from '../../lib/haptics';
import { lessonRewards, scoreHeadline, finishLines } from './lessonRewards';
import { doubleXpUntil } from '../../hooks/useShop';
import { doubleXpActive } from '../../lib/boosts';
import { useUserProgress } from '../../hooks/useUserProgress';
import { useDeliverable } from '../../hooks/useDeliverable';
import { useAuth } from '../../hooks/useAuth';
import { hasCalledToday } from '../../lib/leoCall';

interface Props {
  correct: number;
  total: number;
  /** Questions that come back tomorrow on the review ladder. */
  toReview?: number;
  /** XP earned from correct answers, before bonuses. */
  baseXp: number;
  bestCombo?: number;
  heartsLeft?: number;
  timeSpentSeconds?: number;
  streakDays?: number;
  /** Receives the final XP total (base + bonus). */
  onDone: (xp: number) => void | boolean | Promise<void | boolean>;
  doneLabel?: string;
  /** How many things the learner asked Leo during the lesson. */
  leoQuestions?: number;
  /** Market the lesson belongs to — used for the intel nudge. */
  marketId?: string;
  /** Today's lesson title and takeaway — passed to the Leo call. */
  lessonTitle?: string;
  takeaway?: string;
  /** Replaying a finished lesson banks no XP, so the screen must not promise any. */
  review?: boolean;
  /** Today's lesson is already done: this one is extra practice and banks EXTRA_PRACTICE_XP only. */
  doneToday?: boolean;
}

export function LessonComplete({
  correct,
  total,
  toReview = 0,
  baseXp,
  bestCombo = 0,
  heartsLeft,
  timeSpentSeconds = 0,
  streakDays,
  onDone,
  doneLabel = 'Continue',
  leoQuestions = 0,
  marketId,
  lessonTitle,
  takeaway,
  review = false,
  doneToday = false,
}: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const leo = useLessonCompleteLeo(user?.id, streakDays);
  const [calledToday, setCalledToday] = useState(false);
  useEffect(() => {
    let live = true;
    hasCalledToday(user?.id).then(v => { if (live) setCalledToday(v); });
    return () => { live = false; };
  }, [user?.id]);
  const { progress } = useUserProgress(marketId);
  const goal = (progress as { learning_goal?: string } | null)?.learning_goal ?? null;
  const dossier = useDeliverable(marketId, goal);
  const sectionCount = dossier.template.sections.length;
  const nextSection = dossier.firstOpenSection;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;
  const praise = scoreHeadline(accuracy, total);
  // The same total the next screen shows: the streak bonus saving adds is listed here too.
  const ledger = useRef(finishLines(
    lessonRewards(baseXp, accuracy, total, bestCombo, heartsLeft, timeSpentSeconds, doubleXpActive(doubleXpUntil(), Date.now())),
    streakDays, doneToday,
  )).current;
  const bonuses = ledger.lines;
  const totalXp = bonuses.reduce((sum, line) => sum + line.xp, 0);

  const [shown, setShown] = useState(0);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const finish = async (navigate?: () => void) => {
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    try {
      const saved = await onDone(ledger.lessonXp);
      if (saved !== false) navigate?.();
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  };

  useEffect(() => {
    playSound('celebration').catch(() => {});
  }, []);

  useEffect(() => {
    if (shown >= bonuses.length) return;
    const t = setTimeout(() => {
      setShown(s => s + 1);
      playSound('xpEarn').catch(() => {});
    }, 350 + shown * 300);
    return () => clearTimeout(t);
  }, [shown, bonuses.length]);

  return (
    <View style={styles.root}>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.wrap}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.leoHero}>
        {leo.clip ? <LeoAnimated clip={leo.clip} size={132} fallback="celebrating" onEnd={leo.onEnd} /> : <View style={{ width: 132, height: 132 }} />}
      </View>
      <Text style={styles.title}>{praise}</Text>
      {typeof streakDays === 'number' && streakDays > 0 ? (
        <View style={styles.streakLine}>
          <StreakFlame size={20} />
          <Text style={[styles.subtitle, styles.streakLineText]}>{streakDays}-day streak — come back tomorrow to keep it.</Text>
        </View>
      ) : (
        <Text style={styles.subtitle}>You just started a streak. Come back tomorrow to keep it.</Text>
      )}

      {review ? (
        <Text style={styles.reviewLine}>Review run. You earned this lesson's XP the first time.</Text>
      ) : <Text style={styles.xpBig}>+{totalXp} XP</Text>}

      {total > 0 && !review && <View style={styles.bonusList}>
        {bonuses.map((b, i) => (
          <View key={i} style={styles.bonusRow}>
            <MaterialCommunityIcons name="flask" size={14} color={tokens.color.accent} />
            <Text style={styles.bonusLabel}>{b.label}</Text>
            <Text style={styles.bonusXp}>+{b.xp}</Text>
          </View>
        ))}
      </View>}

      {leoQuestions > 0 && (
        <Text style={styles.leoLine}>
          You asked Leo {leoQuestions} {leoQuestions === 1 ? 'thing' : 'things'}. That's how it sticks.
        </Text>
      )}

      {toReview > 0 && (
        <Text style={styles.leoLine}>
          {toReview === 1 ? 'One question comes back tomorrow to make it stick.' : `${toReview} questions come back tomorrow to make them stick.`}
        </Text>
      )}

      {/* Real progress: only sections the learner wrote count. */}
      {!dossier.loading && (
        <TouchableOpacity
          style={styles.dossierCard}
          disabled={saving}
          activeOpacity={0.85}
          onPress={() => {
            triggerHaptic('medium');
            void finish(() => router.push({ pathname: '/deliverable', params: nextSection ? { section: nextSection.key } : {} }));
          }}
        >
          <View style={styles.dossierIcon}>
            <Feather name="file-text" size={18} color={tokens.color.accent} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.dossierEyebrow}>
              {dossier.template.title.toUpperCase()}
            </Text>
            <Text style={styles.dossierTitle}>{`${dossier.filledSections} of ${sectionCount} sections written by you`}</Text>
            <Text style={styles.dossierBody}>{nextSection ? `Next: ${nextSection.title}` : 'Every section is written. Open it to review or export.'}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={tokens.color.accent} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={calledToday ? 'Next call tomorrow' : 'Call Leo, 3 minutes'}
        disabled={calledToday || saving}
        style={[styles.callBtn, calledToday && { opacity: 0.55 }]}
        activeOpacity={0.8}
        onPress={() => {
          triggerHaptic('medium');
          void finish(() => router.push({ pathname: '/leo-call', params: { marketId: marketId ?? '', lessonTitle: lessonTitle ?? '', takeaway: takeaway ?? '' } }));
        }}
      >
        <Feather name="phone" size={16} color={tokens.color.accent} />
        <Text style={styles.callBtnText}>{calledToday ? 'Next call tomorrow' : 'Call Leo · 3 min'}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="link"
        accessibilityLabel="Today's intel · 3 stories →"
        style={styles.intelLink}
        disabled={saving}
        activeOpacity={0.7}
        onPress={() => {
          triggerHaptic('light');
          void finish(() => router.push({ pathname: '/(tabs)/roadmap', params: { autoOpen: '1' } }));
        }}
      >
        <Text style={styles.intelLinkText}>Today's intel · 3 stories →</Text>
      </TouchableOpacity>
    </ScrollView>
      {/* Pinned: on a small phone the bonus list and the dossier, call and intel links pushed it below the fold. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + tokens.space.md }]}>
        <PrimaryButton
          label={saving ? 'Saving your XP…' : doneLabel}
          variant={saving ? 'disabled' : 'primary'}
          onPress={() => {
            triggerHaptic('light');
            void finish();
          }}
        />
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  leoHero: { width: 132, height: 132, alignSelf: 'center', marginBottom: 8 },
  root: { flex: 1, backgroundColor: tokens.color.bg },
  scroll: { flex: 1, backgroundColor: tokens.color.bg },
  footer: { paddingHorizontal: tokens.space.xl, paddingTop: tokens.space.sm, backgroundColor: tokens.color.bg },
  wrap: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: tokens.space.xl,
    paddingBottom: tokens.space.lg,
    gap: tokens.space.sm,
    backgroundColor: tokens.color.bg,
  },
  callBtn: { alignSelf: 'stretch', minHeight: 50, borderRadius: 14, borderWidth: 1.5, borderColor: tokens.color.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 },
  callBtnText: { fontSize: tokens.font.body, fontWeight: '700', color: tokens.color.accent },
  intelLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'stretch', alignItems: 'center' },
  intelLinkText: { fontSize: tokens.font.caption + 1, color: tokens.color.accent, fontWeight: '600', textAlign: 'center' },

  badge: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: tokens.color.accentSoft,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: tokens.space.sm,
  },
  title: { maxWidth: '100%', textAlign: 'center', fontSize: tokens.font.title, fontWeight: '800', color: tokens.color.text },
  subtitle: { maxWidth: '100%', textAlign: 'center', fontSize: tokens.font.body, color: tokens.color.textSecondary },
  streakLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, maxWidth: '100%' },
  streakLineText: { flexShrink: 1 },
  xpBig: {
    fontSize: 40,
    fontWeight: '900',
    color: tokens.color.accent,
    marginTop: tokens.space.md,
  },
  leoLine: {
    fontSize: tokens.font.caption,
    fontWeight: '700',
    color: tokens.color.accent,
    textAlign: 'center',
    marginBottom: tokens.space.md,
  },
  bonusList: { alignSelf: 'stretch', gap: 6, marginTop: tokens.space.sm },
  bonusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.sm,
    backgroundColor: tokens.color.surface,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
  },
  bonusLabel: { flex: 1, minWidth: 0, flexShrink: 1, fontSize: tokens.font.caption + 1, fontWeight: '700', color: tokens.color.textSecondary },
  bonusXp: { fontSize: tokens.font.caption + 1, fontWeight: '800', color: tokens.color.accent },
  reviewLine: { maxWidth: '100%', textAlign: 'center', fontSize: tokens.font.body, fontWeight: '700', color: tokens.color.textSecondary, marginTop: tokens.space.md },
  dossierCard: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    marginTop: tokens.space.lg,
    padding: tokens.space.md,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.accent,
    backgroundColor: tokens.color.card,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 4,
  },
  dossierIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.accentSoft,
  },
  dossierEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
    color: tokens.color.accent,
  },
  dossierTitle: {
    fontSize: tokens.font.caption + 2,
    fontWeight: '800',
    color: tokens.color.text,
    marginTop: 3,
  },
  dossierBody: { fontSize: tokens.font.caption, color: tokens.color.textSecondary, marginTop: 2 },
});

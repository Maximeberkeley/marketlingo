/**
 * Plays an industry's first lesson (lib/firstLessons) in the style of the AI demo lesson:
 * a guess, a hands-on step (reveal, sort or put in order), then a quiz. Every step is a tap,
 * wrong taps get a nudge rather than a penalty, and each step ends on one sourced takeaway.
 */
import React, { useMemo, useRef, useState } from 'react';
import {
  Animated, Easing, Image, ImageSourcePropType, Linking, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SHADOWS } from '../../lib/constants';
import { triggerCelebration, triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';
import { ConfettiBurst } from '../ui/ConfettiBurst';
import type {
  IndustryFirstLesson, OrderStage, PickStage, RevealStage, SortStage, Source,
} from '../../lib/firstLessons';

const HERO: Record<string, ImageSourcePropType> = {
  aerospace: require('../../assets/mascot/leo_aerospace.png'),
  agtech: require('../../assets/mascot/leo_AgTech.png'),
  biotech: require('../../assets/mascot/leo_biotech.png'),
  cybersecurity: require('../../assets/mascot/leo_cybersecurity.png'),
  ev: require('../../assets/mascot/leo_ev.png'),
  fintech: require('../../assets/mascot/leo_fintech.png'),
  neuroscience: require('../../assets/mascot/leo_neuroscience.png'),
  robotics: require('../../assets/mascot/leo_robotics.png'),
};
const DEFAULT_HERO = require('../../assets/mascot/leo-study.png');

type Stage = 0 | 1 | 2;
/** Window height (pt) below which the guess shows a smaller Leo: iPhone SE / 8 class phones are 667. */
export const SHORT_SCREEN = 740;

export function FirstLessonPlayer({ lesson, onComplete, onSkip }: {
  lesson: IndustryFirstLesson;
  onComplete: () => void;
  onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [stage, setStage] = useState<Stage>(0);
  const [stepDone, setStepDone] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const content = useRef(new Animated.Value(1)).current;
  const scroll = useRef<ScrollView>(null);

  const moveTo = (next: Stage) => {
    content.setValue(0);
    setStepDone(false);
    setStage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(content, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const done = () => {
    setStepDone(true);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
  };

  const handsOnLabel = lesson.handsOn.kind === 'reveal' ? 'Explore' : lesson.handsOn.kind === 'sort' ? 'Sort' : 'Order';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 6 }]}>
      <ConfettiBurst show={celebrate} count={30} />
      <View style={styles.topBar}>
        <View style={styles.progressWrap} accessibilityLabel={`Step ${stage + 1} of 3`}>
          {['Guess', handsOnLabel, 'Quiz'].map((label, index) => (
            <View key={label} style={styles.progressItem}>
              <View style={[styles.progressTrack, index <= stage && styles.progressTrackActive]} />
              <Text style={[styles.progressLabel, index === stage && styles.progressLabelActive]}>{label}</Text>
            </View>
          ))}
        </View>
        <TouchableOpacity style={styles.skipButton} onPress={onSkip} accessibilityRole="button" accessibilityLabel="Skip lesson">
          <Text style={styles.skipText}>Skip</Text>
          <Feather name="x" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.flex, {
        opacity: content,
        transform: [{ translateY: content.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }]}>
        <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
          <Tag>{lesson.topic}</Tag>
          {stage === 0 && (
            <>
              <Text style={styles.eyebrow}>{lesson.guess.tag} · CONCEPT 1/3</Text>
              <Text style={styles.title}>{lesson.guess.title}</Text>
              {/* A smaller Leo on short phones, so the guess options are on screen without scrolling. */}
              <Image source={HERO[lesson.marketId] ?? DEFAULT_HERO} style={[styles.heroLeo, height < SHORT_SCREEN && styles.heroLeoShort]} resizeMode="contain" />
              <Pick stage={lesson.guess} onDone={done} />
              {stepDone && <Takeaway icon="zap" text={lesson.guess.takeaway} source={lesson.guess.source} />}
              <Primary label="Continue" disabled={!stepDone} onPress={() => moveTo(1)} />
            </>
          )}
          {stage === 1 && (
            <>
              <Text style={styles.eyebrow}>{lesson.handsOn.tag} · CONCEPT 2/3</Text>
              <Text style={styles.title}>{lesson.handsOn.title}</Text>
              {lesson.handsOn.kind === 'reveal' && <Reveal stage={lesson.handsOn} onDone={done} />}
              {lesson.handsOn.kind === 'sort' && <Sort stage={lesson.handsOn} onDone={done} />}
              {lesson.handsOn.kind === 'order' && <Order stage={lesson.handsOn} onDone={done} />}
              {stepDone && <Takeaway icon="git-merge" text={lesson.handsOn.takeaway} source={lesson.handsOn.source} />}
              <Primary label="Ready for the quiz" disabled={!stepDone} onPress={() => moveTo(2)} />
            </>
          )}
          {stage === 2 && (
            <Quiz
              lesson={lesson}
              onCorrect={() => { setCelebrate(true); done(); }}
              solved={stepDone}
              onFinish={() => { void triggerHaptic('medium'); onComplete(); }}
            />
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/* ---------- step 1: guess ---------- */

function Pick({ stage, onDone }: { stage: PickStage; onDone: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const correctIndex = stage.options.findIndex(o => o.correct);
  const stacked = stage.options.some(o => o.label.length > 12);
  const choose = (index: number) => {
    if (picked !== null) return;
    setPicked(index);
    const right = index === correctIndex;
    void triggerHaptic(right ? 'success' : 'selection');
    void playSound(right ? 'correct' : 'tap');
    onDone();
  };
  return (
    <View style={styles.promptCard}>
      <Text style={styles.promptLead}>Make your guess</Text>
      <View style={[styles.chips, stacked && styles.chipsStacked]}>
        {stage.options.map((option, index) => {
          const revealed = picked !== null;
          const isPicked = picked === index;
          const isRight = revealed && index === correctIndex;
          return (
            <TouchableOpacity
              key={option.label}
              style={[styles.chip, stacked && styles.chipStacked, isPicked && styles.chipPicked, isRight && styles.chipRight]}
              onPress={() => choose(index)}
              disabled={revealed}
              accessibilityRole="button"
              accessibilityState={{ selected: isPicked }}
            >
              <Text style={[styles.chipText, (isPicked || isRight) && styles.chipTextStrong]}>{option.label}</Text>
              {revealed && option.note ? <Text style={[styles.chipNote, isRight && styles.chipNoteRight]}>{option.note}</Text> : null}
              {isRight && <Feather name="check-circle" size={16} color={COLORS.success} style={stacked ? styles.chipIconStacked : styles.chipIcon} />}
            </TouchableOpacity>
          );
        })}
      </View>
      {picked !== null && (
        <Text style={styles.verdict}>
          {picked === correctIndex ? 'Spot on!' : `Good guess. It’s ${stage.options[correctIndex]?.label}.`}
        </Text>
      )}
    </View>
  );
}

/* ---------- step 2: hands on ---------- */

function Reveal({ stage, onDone }: { stage: RevealStage; onDone: () => void }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const tap = (index: number) => {
    if (open.has(index)) return;
    const next = new Set(open).add(index);
    setOpen(next);
    void triggerHaptic('selection');
    void playSound('tap');
    if (next.size === stage.items.length) onDone();
  };
  return (
    <View style={styles.handsOn}>
      <Text style={styles.instruction}>Tap each one to see its job · {open.size}/{stage.items.length}</Text>
      {stage.items.map((item, index) => {
        const shown = open.has(index);
        return (
          <Pressable key={item.label} onPress={() => tap(index)} accessibilityRole="button"
            style={({ pressed }) => [styles.revealCard, shown && styles.revealCardOpen, pressed && !shown && styles.pressed]}>
            <View style={styles.revealHead}>
              <View style={[styles.revealDot, shown && styles.revealDotOpen]}>
                <Text style={[styles.revealDotText, shown && styles.revealDotTextOpen]}>{index + 1}</Text>
              </View>
              <Text style={styles.revealLabel}>{item.label}</Text>
              <Feather name={shown ? 'check' : 'plus'} size={18} color={shown ? COLORS.accent : COLORS.textMuted} />
            </View>
            {shown && <Text style={styles.revealDetail}>{item.detail}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

function Sort({ stage, onDone }: { stage: SortStage; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const finished = at >= stage.items.length;
  const item = stage.items[Math.min(at, stage.items.length - 1)];
  const placed = stage.items.slice(0, at);

  const choose = (bucket: string) => {
    if (finished) return;
    if (bucket !== item.bucket) {
      setWrong(bucket);
      void triggerHaptic('warning');
      void playSound('wrong');
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerHaptic('success');
    void playSound('correct');
    const next = at + 1;
    setAt(next);
    if (next >= stage.items.length) onDone();
  };

  return (
    <View style={styles.handsOn}>
      <Text style={styles.instruction}>{finished ? 'All sorted!' : `Tap where it belongs · ${at + 1}/${stage.items.length}`}</Text>
      {!finished && (
        <Animated.View style={[styles.sortCard, { transform: [{ translateX: shake }] }]}>
          <Text style={styles.sortItem}>{item.label}</Text>
        </Animated.View>
      )}
      <View style={styles.buckets}>
        {stage.buckets.map(bucket => (
          <View key={bucket} style={styles.bucketCol}>
            <TouchableOpacity
              style={[styles.bucket, wrong === bucket && styles.bucketWrong, finished && styles.bucketDone]}
              onPress={() => choose(bucket)}
              disabled={finished}
              accessibilityRole="button"
            >
              <Text style={styles.bucketText} numberOfLines={2}>{bucket}</Text>
            </TouchableOpacity>
            {placed.filter(p => p.bucket === bucket).map(p => (
              <View key={p.label} style={styles.placed}><Text style={styles.placedText} numberOfLines={2}>{p.label}</Text></View>
            ))}
          </View>
        ))}
      </View>
      {wrong && !finished && <Text style={styles.hint}>Not {wrong}. Try another one.</Text>}
    </View>
  );
}

function Order({ stage, onDone }: { stage: OrderStage; onDone: () => void }) {
  // A fixed shuffle that never starts in the right order.
  const shuffled = useMemo(() => {
    const order = [2, 0, 3, 1, 4, 5].filter(i => i < stage.steps.length);
    return order.map(i => stage.steps[i]);
  }, [stage.steps]);
  const [count, setCount] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const finished = count >= stage.steps.length;

  const choose = (step: string) => {
    if (finished || stage.steps.indexOf(step) < count) return;
    if (step !== stage.steps[count]) {
      setWrong(step);
      void triggerHaptic('warning');
      void playSound('wrong');
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerHaptic('success');
    void playSound('correct');
    setCount(count + 1);
    if (count + 1 >= stage.steps.length) onDone();
  };

  return (
    <View style={styles.handsOn}>
      <Text style={styles.instruction}>{finished ? 'In order!' : count === 0 ? 'Tap what happens first' : 'What comes next?'}</Text>
      <View style={styles.chain}>
        {stage.steps.map((step, index) => (
          <View key={step} style={[styles.slot, index < count && styles.slotFilled]}>
            <View style={[styles.slotNum, index < count && styles.slotNumFilled]}>
              <Text style={[styles.slotNumText, index < count && styles.slotNumTextFilled]}>{index + 1}</Text>
            </View>
            <Text style={[styles.slotText, index >= count && styles.slotTextEmpty]}>{index < count ? step : ' '}</Text>
          </View>
        ))}
      </View>
      {!finished && (
        <View style={styles.pool}>
          {shuffled.filter(step => stage.steps.indexOf(step) >= count).map(step => (
            <Animated.View key={step} style={wrong === step ? { transform: [{ translateX: shake }] } : undefined}>
              <TouchableOpacity style={[styles.poolItem, wrong === step && styles.poolItemWrong]} onPress={() => choose(step)} accessibilityRole="button">
                <Text style={styles.poolText}>{step}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      )}
    </View>
  );
}

/* ---------- step 3: quiz ---------- */

function Quiz({ lesson, onCorrect, solved, onFinish }: {
  lesson: IndustryFirstLesson; onCorrect: () => void; solved: boolean; onFinish: () => void;
}) {
  const { quiz } = lesson;
  const [wrong, setWrong] = useState<number | null>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const answer = (index: number) => {
    if (solved) return;
    if (index !== quiz.answer) {
      setWrong(index);
      void triggerHaptic('warning');
      void playSound('wrong');
      runShake(shake);
      return;
    }
    setWrong(null);
    void triggerCelebration();
    void playSound('celebration');
    onCorrect();
  };
  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <Text style={styles.eyebrow}>ONE LAST QUESTION · CONCEPT 3/3</Text>
      <Text style={styles.quizTitle}>{quiz.question}</Text>
      <View style={styles.options}>
        {quiz.options.map((option, index) => {
          const isWrong = wrong === index && !solved;
          const isCorrect = solved && index === quiz.answer;
          return (
            <TouchableOpacity key={option} style={[styles.option, isWrong && styles.optionWrong, isCorrect && styles.optionCorrect]}
              onPress={() => answer(index)} disabled={solved} accessibilityRole="button">
              <View style={[styles.optionLetter, isWrong && styles.optionLetterWrong, isCorrect && styles.optionLetterCorrect]}>
                <Text style={styles.optionLetterText}>{String.fromCharCode(65 + index)}</Text>
              </View>
              <Text style={styles.optionText}>{option}</Text>
              {isCorrect && <Feather name="check-circle" size={20} color={COLORS.success} />}
            </TouchableOpacity>
          );
        })}
      </View>
      {wrong !== null && !solved && <Text style={styles.hint}>Not quite. {quiz.hint}</Text>}
      {solved && (
        <View style={styles.explanation}>
          <Text style={styles.explanationTitle}>Aha!</Text>
          <Text style={styles.explanationText}>{quiz.aha}</Text>
          <SourceLink source={quiz.source} />
        </View>
      )}
      <Primary label="Claim my reward" disabled={!solved} onPress={onFinish} />
    </Animated.View>
  );
}

/* ---------- pieces ---------- */

function runShake(value: Animated.Value) {
  value.setValue(0);
  Animated.sequence([
    Animated.timing(value, { toValue: 8, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: -8, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: 5, duration: 55, useNativeDriver: true }),
    Animated.timing(value, { toValue: 0, duration: 55, useNativeDriver: true }),
  ]).start();
}

function Tag({ children }: { children: string }) {
  return <View style={styles.tag}><Text style={styles.tagText}>{children}</Text></View>;
}

function SourceLink({ source }: { source: Source }) {
  return (
    <Pressable onPress={() => void Linking.openURL(source.url).catch(() => {})} accessibilityRole="link" hitSlop={6} style={styles.source}>
      <Feather name="external-link" size={12} color={COLORS.textMuted} />
      <Text style={styles.sourceText} numberOfLines={1}>Source: {source.label}</Text>
    </Pressable>
  );
}

function Takeaway({ text, icon, source }: { text: string; icon: keyof typeof Feather.glyphMap; source: Source }) {
  return (
    <View style={styles.takeaway}>
      <Feather name={icon} size={20} color={COLORS.accent} />
      <View style={styles.flex}>
        <Text style={styles.takeawayText}>{text}</Text>
        <SourceLink source={source} />
      </View>
    </View>
  );
}

function Primary({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.primary, disabled && styles.primaryDisabled]} disabled={disabled} onPress={onPress} activeOpacity={0.86}>
      <Text style={styles.primaryText}>{label}</Text><Feather name="arrow-right" size={18} color={COLORS.textOnAccent} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.bg0 },
  pressed: { opacity: 0.8 },
  topBar: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 18, paddingVertical: 10 },
  progressWrap: { flex: 1, flexDirection: 'row', gap: 6 },
  progressItem: { flex: 1, gap: 5 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: COLORS.bg2 },
  progressTrackActive: { backgroundColor: COLORS.accentFill },
  progressLabel: { fontSize: 10, color: COLORS.textMuted, textAlign: 'center', fontWeight: '600' },
  progressLabelActive: { color: COLORS.accent, fontWeight: '800' },
  skipButton: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 2 },
  skipText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  content: { paddingHorizontal: 20, paddingTop: 18 },
  tag: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: COLORS.accentSoft, marginBottom: 10 },
  tagText: { fontSize: 10, fontWeight: '900', color: COLORS.accent, letterSpacing: 1 },
  eyebrow: { fontSize: 11, fontWeight: '800', color: COLORS.textMuted, marginBottom: 6 },
  title: { fontSize: 27, lineHeight: 33, fontWeight: '900', color: COLORS.textPrimary },
  heroLeo: { width: 170, height: 170, alignSelf: 'center', marginVertical: 8 },
  heroLeoShort: { width: 110, height: 110, marginVertical: 4 },

  promptCard: { backgroundColor: COLORS.bg2, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, padding: 16, ...SHADOWS.sm },
  promptLead: { fontSize: 11, fontWeight: '800', color: COLORS.accent, marginBottom: 12, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', gap: 8 },
  chipsStacked: { flexDirection: 'column' },
  chip: { flex: 1, minHeight: 68, borderRadius: 14, backgroundColor: COLORS.bg1, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 8 },
  chipStacked: { flex: 0, minHeight: 54, alignItems: 'flex-start', paddingHorizontal: 14, paddingRight: 36 },
  chipPicked: { backgroundColor: COLORS.accentSoft, borderColor: COLORS.accent },
  chipRight: { backgroundColor: COLORS.successSoft, borderColor: COLORS.success },
  chipText: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  chipTextStrong: { color: COLORS.textPrimary },
  chipNote: { fontSize: 11, color: COLORS.textMuted, marginTop: 3, fontWeight: '700' },
  chipNoteRight: { color: COLORS.success, fontWeight: '900' },
  chipIcon: { position: 'absolute', top: 6, right: 6 },
  chipIconStacked: { position: 'absolute', right: 12, top: '50%', marginTop: -8 },
  verdict: { marginTop: 12, fontSize: 14, fontWeight: '800', color: COLORS.textSecondary, textAlign: 'center' },

  handsOn: { marginTop: 18, gap: 10 },
  instruction: { fontSize: 12, fontWeight: '800', color: COLORS.accent, textTransform: 'uppercase', letterSpacing: 0.4 },

  revealCard: { borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, backgroundColor: COLORS.bg2, padding: 14 },
  revealCardOpen: { borderColor: COLORS.accent, backgroundColor: COLORS.accentSoft },
  revealHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  revealDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg1 },
  revealDotOpen: { backgroundColor: COLORS.accentFill },
  revealDotText: { fontSize: 13, fontWeight: '900', color: COLORS.textSecondary },
  revealDotTextOpen: { color: COLORS.textOnAccent },
  revealLabel: { flex: 1, fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
  revealDetail: { marginTop: 8, marginLeft: 42, fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.textSecondary },

  sortCard: { minHeight: 92, borderRadius: 20, backgroundColor: COLORS.bg2, borderWidth: 2, borderColor: COLORS.accent, alignItems: 'center', justifyContent: 'center', padding: 16, ...SHADOWS.sm },
  sortItem: { fontSize: 21, lineHeight: 27, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center' },
  buckets: { flexDirection: 'row', gap: 8, marginTop: 4 },
  bucketCol: { flex: 1, gap: 6 },
  bucket: { minHeight: 58, borderRadius: 14, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, ...SHADOWS.accent },
  bucketWrong: { backgroundColor: COLORS.error },
  bucketDone: { opacity: 0.55 },
  bucketText: { fontSize: 14, fontWeight: '900', color: COLORS.textOnAccent, textAlign: 'center' },
  placed: { borderRadius: 10, backgroundColor: COLORS.successSoft, borderWidth: 1, borderColor: COLORS.success, paddingHorizontal: 8, paddingVertical: 6 },
  placedText: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },

  chain: { gap: 6 },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: COLORS.border, paddingHorizontal: 10, paddingVertical: 8 },
  slotFilled: { borderStyle: 'solid', borderColor: COLORS.success, backgroundColor: COLORS.successSoft },
  slotNum: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg2 },
  slotNumFilled: { backgroundColor: COLORS.success },
  slotNumText: { fontSize: 12, fontWeight: '900', color: COLORS.textMuted },
  slotNumTextFilled: { color: '#FFFFFF' },
  slotText: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '700', color: COLORS.textPrimary },
  slotTextEmpty: { color: COLORS.textMuted },
  pool: { gap: 8, marginTop: 8 },
  poolItem: { minHeight: 52, borderRadius: 14, backgroundColor: COLORS.bg2, borderWidth: 2, borderColor: COLORS.border, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, ...SHADOWS.sm },
  poolItemWrong: { borderColor: COLORS.error, backgroundColor: COLORS.errorSoft },
  poolText: { fontSize: 15, lineHeight: 20, fontWeight: '800', color: COLORS.textPrimary },

  takeaway: { flexDirection: 'row', gap: 12, backgroundColor: COLORS.accentSoft, borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1, borderColor: COLORS.border },
  takeawayText: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary, fontWeight: '600' },
  source: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  sourceText: { flex: 1, fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  primary: { minHeight: 56, borderRadius: 16, marginTop: 22, paddingHorizontal: 18, backgroundColor: COLORS.accentFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, ...SHADOWS.accent },
  primaryDisabled: { opacity: 0.35 },
  primaryText: { fontSize: 16, fontWeight: '800', color: COLORS.textOnAccent, textAlign: 'center' },

  quizTitle: { fontSize: 24, lineHeight: 31, fontWeight: '900', color: COLORS.textPrimary, marginBottom: 18 },
  options: { gap: 10 },
  option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, backgroundColor: COLORS.bg2, padding: 13 },
  optionWrong: { borderColor: COLORS.error, backgroundColor: COLORS.errorSoft },
  optionCorrect: { borderColor: COLORS.success, backgroundColor: COLORS.successSoft },
  optionLetter: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg1 },
  optionLetterWrong: { backgroundColor: COLORS.errorSoft },
  optionLetterCorrect: { backgroundColor: COLORS.successSoft },
  optionLetterText: { fontSize: 13, fontWeight: '900', color: COLORS.textSecondary },
  optionText: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600', color: COLORS.textPrimary },
  hint: { marginTop: 12, color: COLORS.error, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  explanation: { marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: COLORS.successSoft, borderWidth: 1, borderColor: COLORS.success },
  explanationTitle: { fontSize: 18, fontWeight: '900', color: COLORS.success, marginBottom: 4 },
  explanationText: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary },
});

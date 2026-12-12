import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Modal, TouchableOpacity, Animated, Easing, AccessibilityInfo } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { LessonHeader } from '../components/LessonHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { FeedbackFooter } from '../components/FeedbackFooter';
import { RevealCorrectProvider, useRevealCorrect } from '../components/RevealCorrect';
import { feedbackCopy, readingSlides, reviewCardFor } from '../components/feedbackCopy';
import { InfoCard } from '../exercises/InfoCard';
import { MultipleChoice } from '../exercises/MultipleChoice';
import { WordBank } from '../exercises/WordBank';
import { ColdOpen } from '../modules/ColdOpen';
import { MicroInsight } from '../modules/MicroInsight';
import { SortSignal } from '../modules/SortSignal';
import { BuildChain } from '../modules/BuildChain';
import { FaceOff } from '../modules/FaceOff';
import { SpeedRound } from '../modules/SpeedRound';
import { NumberSense } from '../modules/NumberSense';
import { SpotTheFake } from '../modules/SpotTheFake';
import { MapMarket } from '../modules/MapMarket';
import { ChartRead } from '../modules/ChartRead';
import { TheCall } from '../modules/TheCall';
import { SayIt } from '../modules/SayIt';
import { ExerciseState } from '../exercises/types';

import { LessonComplete } from './LessonComplete';
import { creditXp, lessonOutcome, type Outcome } from './lessonCredit';
import { tokens } from '../theme/tokens';
import { Exercise, Lesson } from '../types';
import { playSound } from '../../lib/sounds';
import { getMarketWorld } from '../../data/marketWorlds';
import { AskLeoOverlay, LeoMessage } from '../../components/ai/AskLeoOverlay';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LEO_HINT_KEY, LeoHintBubble, shouldShowLeoHint } from '../components/LeoHintBubble';
import { readingCardKind } from '../cardPresentation';
import { trackEvent } from '../../lib/analytics';

/** Flatten the current beat's visible text into a context string for Leo. */
/** The lesson's takeaway card text (or its last reading card), for the Leo call. */
function lessonTakeaway(exercises: Exercise[]): string {
  const reading = exercises.filter(e => e.kind === 'info' || e.kind === 'microInsight');
  const card = reading.find(e => readingCardKind(e) === 'takeaway') ?? reading[reading.length - 1];
  if (!card) return '';
  const rec = card as unknown as Record<string, unknown>;
  const text = [rec.title, rec.text, rec.body].filter(v => typeof v === 'string' && v).join(' — ');
  return text.slice(0, 300);
}

function exerciseContext(exercise?: Exercise): string {
  if (!exercise) return '';
  const e = exercise as unknown as Record<string, unknown>;
  const parts: string[] = [];
  for (const key of ['title', 'headline', 'prompt', 'text', 'body', 'question']) {
    const v = e[key];
    if (typeof v === 'string' && v.trim()) parts.push(v.trim());
  }
  return parts.join('\n');
}

const MAX_HEARTS = 3;

/** Beats that need no answer — the button just says Continue. */
const PASSIVE_KINDS = ['info', 'coldOpen', 'microInsight', 'sayIt'] as const;
const isPassiveKind = (kind?: string) => PASSIVE_KINDS.includes(kind as (typeof PASSIVE_KINDS)[number]);

export interface LessonScreenProps {
  lesson: Lesson;
  onExit: () => void;
  /** Fired when the learner finishes the lesson and taps the final CTA. */
  onFinish: (result: { correct: number; total: number; xp: number; timeSpentSeconds: number; missed: Exercise[] }) => void | boolean | Promise<void | boolean>;
  xpPerCorrect?: number;
  /** Rendered in the header overflow menu (e.g. Note / Save). */
  renderExtraActions?: (exerciseIndex: number, dismiss: () => void, exercise?: Exercise) => React.ReactNode;
  doneLabel?: string;
  /** Current daily streak, shown on the finish screen. */
  streakDays?: number;
  /** Skip the leave-confirmation prompt (e.g. review mode). */
  confirmExit?: boolean;
  marketId?: string;
  /** Saves one of Leo's answers to the learner's notes. */
  onSaveLeoAnswer?: (text: string, exerciseIndex: number, exercise?: Exercise) => void;
  /** Analytics: the lesson stack being played. */
  stackId?: string;
  /** Onboarding shows its own reward screen: hand the result back as soon as the lesson ends. */
  skipSummary?: boolean;
  /** Replaying a lesson already completed: it banks no XP, so the finish screen shows none. */
  isReview?: boolean;
  /** Today's lesson is already done: this one is extra practice (no streak at stake, small XP). */
  doneToday?: boolean;
}

export function LessonScreen({
  lesson,
  onExit,
  onFinish,
  xpPerCorrect = 10,
  renderExtraActions,
  doneLabel,
  streakDays,
  confirmExit = true,
  marketId,
  onSaveLeoAnswer,
  stackId,
  skipSummary = false,
  isReview = false,
  doneToday = false,
}: LessonScreenProps) {
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<Exercise[]>(lesson.exercises);
  const [cardSpace, setCardSpace] = useState(0);
  const [measuredCard, setMeasuredCard] = useState<{ id: string; height: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [maxIndexReached, setMaxIndexReached] = useState(0);
  const [phase, setPhase] = useState<'answering' | 'feedback'>('answering');
  const [state, setState] = useState<ExerciseState>({ canCheck: false, isCorrect: false });
  /** Sum of per-question credit (0..1 each): partial and second-try answers count part. */
  const [correctCount, setCorrectCount] = useState(0);
  const [answerXp, setAnswerXp] = useState(0);
  /** Second-try state per question, and each graded question's outcome for its footer. */
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [retryNote, setRetryNote] = useState<string | null>(null);
  const [gradedCount, setGradedCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const livesEnabled = typeof lesson.lives === 'number';
  const [hearts, setHearts] = useState(lesson.lives ?? MAX_HEARTS);
  const [missed, setMissed] = useState<Exercise[]>([]);
  /** Per-beat outcome (exercise id -> was correct) so back/forward navigation
   *  restores the real previous result instead of resetting the card. */
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  const [showHeartsPrompt, setShowHeartsPrompt] = useState(false);
  const [showAskLeo, setShowAskLeo] = useState(false);
  const [leoMessages, setLeoMessages] = useState<LeoMessage[]>([]);
  const [leoAutoAsk, setLeoAutoAsk] = useState<string | null>(null);
  const [showActions, setShowActions] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const enter = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef<ScrollView>(null);
  const revealCorrect = useRevealCorrect(scrollRef);
  const [finished, setFinished] = useState(false);
  const startedAt = useRef(Date.now());
  const world = getMarketWorld(marketId);

  // XP pop animation
  const [pop, setPop] = useState<string | null>(null);
  const popAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setQueue(lesson.exercises);
    setMeasuredCard(null);
    setIndex(0);
    setPhase('answering');
    setState({ canCheck: false, isCorrect: false });
    setCorrectCount(0);
    setAnswerXp(0);
    setAttempts({});
    setOutcomes({});
    setRetryNote(null);
    setGradedCount(0);
    setCombo(0);
    setBestCombo(0);
    setHearts(lesson.lives ?? MAX_HEARTS);
    setMissed([]);
    setResults({});
    setShowExitPrompt(false);
    setShowHeartsPrompt(false);
    setFinished(false);
    startedAt.current = Date.now();
    setLeoMessages([]);
    setLeoAutoAsk(null);
    setShowActions(false);
  }, [lesson.id]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setShowActions(false);
    enter.setValue(reduceMotion ? 1 : 0);
    const animation = Animated.timing(enter, {
      toValue: 1, duration: reduceMotion ? 0 : 180,
      easing: Easing.out(Easing.quad), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, lesson.id, reduceMotion, enter]);

  const exercise = queue[index];
  const combined = exercise?.kind === 'microInsight' && Boolean(exercise.mergedCards?.length);
  const combinedFits = measuredCard?.id === exercise?.id && cardSpace > 0 && measuredCard.height <= cardSpace;
  useEffect(() => {
    if (!combined || !exercise || measuredCard?.id !== exercise.id || cardSpace <= 0 || measuredCard.height <= cardSpace) return;
    // Native layout includes real text wrapping, font scaling, panels and controls.
    // Restore both originals before showing an overflowing combined card.
    setQueue(current => {
      const position = current.findIndex(card => card.id === exercise.id);
      if (position < 0) return current;
      return [...current.slice(0, position), ...(exercise.kind === 'microInsight' ? exercise.mergedCards || [exercise] : [exercise]), ...current.slice(position + 1)];
    });
    setMeasuredCard(null);
  }, [combined, exercise, measuredCard, cardSpace]);
  const sourceIndex = lesson.exercises.findIndex(card => card.id === exercise?.id ||
    (card.kind === 'microInsight' && card.mergedCards?.some(original => original.id === exercise?.id)));
  const actionIndex = sourceIndex >= 0 ? sourceIndex : index;
  const isInfo = isPassiveKind(exercise?.kind);
  const total = queue.length;
  const progress = total > 0 ? (index + (phase === 'feedback' ? 1 : 0)) / total : 0;

  const handleChange = useCallback((next: ExerciseState) => setState(next), []);

  /** Opens the chat, optionally with a question Leo answers straight away. */
  const openLeo = useCallback((question?: string) => {
    setLeoAutoAsk(question ?? null);
    setShowActions(false);
    setShowAskLeo(true);
  }, []);

  // A one-time hint on the learner's first quiz: Leo's help is behind the top-right button.
  const [leoHintSeen, setLeoHintSeen] = useState(true);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(LEO_HINT_KEY).then(value => { if (live) setLeoHintSeen(value === '1'); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const markLeoHintSeen = useCallback(() => {
    setLeoHintSeen(true);
    AsyncStorage.setItem(LEO_HINT_KEY, '1').catch(() => {});
  }, []);
  const showLeoHint = shouldShowLeoHint(leoHintSeen, isInfo || !exercise, phase, showAskLeo);
  useEffect(() => {
    if (!leoHintSeen && phase === 'feedback' && !isInfo) markLeoHintSeen();
  }, [phase, leoHintSeen, isInfo, markLeoHintSeen]);

  const firePop = useCallback((label: string) => {
    setPop(label);
    popAnim.setValue(0);
    Animated.timing(popAnim, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => setPop(null));
  }, [popAnim]);

  /** Moves to a beat, restoring its real previous state: graded cards show
   *  their original feedback (no re-answering, no double scoring), fresh or
   *  passive cards start clean. */
  const goToBeat = useCallback((target: number) => {
    const beat = queue[target];
    setIndex(target);
    setRetryNote(null);
    setShowActions(false);
    const graded = beat && !isPassiveKind(beat.kind) ? results[beat.id] : undefined;
    if (graded !== undefined) {
      setPhase('feedback');
      setState({ canCheck: true, isCorrect: graded });
    } else {
      setPhase('answering');
      setState({ canCheck: false, isCorrect: false });
    }
  }, [queue, results]);

  /** The previous card, as it was: answered questions stay answered and score once. */
  const goBack = useCallback(() => {
    if (index <= 0) return;
    Haptics.selectionAsync().catch(() => {});
    goToBeat(index - 1);
  }, [index, goToBeat]);

  const goNext = useCallback(() => {
    if (index >= total - 1) {
      playSound('lessonComplete').catch(() => {});
      setFinished(true);
      return;
    }
    setMaxIndexReached(prev => Math.max(prev, index + 1));
    goToBeat(index + 1);
  }, [index, total, goToBeat]);

  const continueLesson = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    goNext();
  }, [goNext]);

  const onAction = useCallback(() => {
    if (isInfo) {
      continueLesson();
      return;
    }
    if (phase === 'answering') {
      if (!state.canCheck || !exercise) return;
      const outcome = lessonOutcome(exercise.kind, state, attempts[exercise.id] ?? 0);
      if (outcome.kind === 'retry') {
        // Not revealed: the card resets for a second try.
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setAttempts(a => ({ ...a, [exercise.id]: (a[exercise.id] ?? 0) + 1 }));
        setRetryNote(outcome.note ?? outcome.title);
        setState({ canCheck: false, isCorrect: false });
        return;
      }
      setRetryNote(null);
      const learnedIt = outcome.kind !== 'missed';
      setResults(r => ({ ...r, [exercise.id]: learnedIt }));
      setOutcomes(o => ({ ...o, [exercise.id]: outcome }));
      if (index >= maxIndexReached) {
        setGradedCount(c => c + 1);
        if (learnedIt) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          playSound('correct').catch(() => {});
          const xp = creditXp(xpPerCorrect, outcome.credit);
          setCorrectCount(c => c + outcome.credit);
          setAnswerXp(x => x + xp);
          if (outcome.kind === 'right') {
            const nextCombo = combo + 1;
            setCombo(nextCombo);
            setBestCombo(previous => Math.max(previous, nextCombo));
          } else {
            setCombo(0);
          }
          if (xp > 0) firePop(`+${xp} XP`);
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
          playSound('wrong').catch(() => {});
          setCombo(0);
          setMissed(m => (exercise ? [...m, exercise] : m));
          if (livesEnabled) {
            const nextHearts = Math.max(0, hearts - 1);
            setHearts(nextHearts);
            if (nextHearts === 0) setShowHeartsPrompt(true);
          }
        }
      }
      setPhase('feedback');
      return;
    }
    continueLesson();
  }, [isInfo, phase, state, continueLesson, exercise, xpPerCorrect, firePop, combo, hearts, livesEnabled, index, maxIndexReached, attempts]);

  const retryMissed = useCallback(() => {
    setShowHeartsPrompt(false);
    setHearts(lesson.lives ?? MAX_HEARTS);
    if (!missed.length) return;
    const retryItems = missed.map((e, i) => ({ ...e, id: `${e.id}-retry${i}` } as Exercise));
    setMissed([]);
    setQueue(q => {
      const next = [...q];
      next.splice(index + 1, 0, ...retryItems);
      return next;
    });
  }, [missed, index]);

  const exitLesson = useCallback(() => {
    if (!finished) trackEvent('lesson_exit', { stackId: stackId || lesson.id || null, beatIndex: index });
    onExit();
  }, [finished, stackId, lesson.id, index, onExit]);

  const handleExitPress = useCallback(() => {
    if (!confirmExit || finished) {
      exitLesson();
      return;
    }
    setShowExitPrompt(true);
  }, [confirmExit, finished, exitLesson]);

  /** One shared rule for what the footer says, so the right answer is never printed twice. */
  const feedback = exercise ? feedbackCopy(exercise, state.isCorrect, state.selectedIndex) : null;
  const lessonSlides = useMemo(() => readingSlides(lesson.exercises), [lesson.exercises]);
  const review = exercise ? exercise.review ?? reviewCardFor(lessonSlides, exercise) : undefined;

  if ((finished || !exercise) && skipSummary) {
    return <SkipSummary onReady={() => onFinish({
      correct: correctCount,
      total: gradedCount,
      xp: answerXp,
      timeSpentSeconds: Math.round((Date.now() - startedAt.current) / 1000),
      missed: missed.filter(e => !/-retry\d+$/.test(e.id)),
    })} />;
  }

  if (finished || !exercise) {
    const timeSpentSeconds = Math.round((Date.now() - startedAt.current) / 1000);
    return (
      <LessonComplete
        correct={correctCount}
        total={gradedCount}
        baseXp={answerXp}
        toReview={missed.filter(e => !/-retry\d+$/.test(e.id)).length}
        bestCombo={bestCombo}
        heartsLeft={livesEnabled ? hearts : undefined}
        timeSpentSeconds={timeSpentSeconds}
        streakDays={streakDays}
        doneLabel={doneLabel}
        marketId={marketId}
        lessonTitle={lesson.title}
        takeaway={lessonTakeaway(lesson.exercises)}
        leoQuestions={leoMessages.filter(m => m.role === 'user').length}
        review={isReview}
        doneToday={doneToday}
        onDone={xp =>
          onFinish({
            correct: correctCount,
            total: gradedCount,
            xp,
            // Measured at the tap: a value frozen when this screen opened kept a refused
            // "too fast" save refused on every later tap, and this screen has no other way out.
            timeSpentSeconds: Math.round((Date.now() - startedAt.current) / 1000),
            // First-time misses only; the "retry what I missed" copies are not new misses.
            missed: missed.filter(e => !/-retry\d+$/.test(e.id)),
          })
        }
      />
    );
  }

  const buttonVariant = combined && !combinedFits ? 'disabled' : phase === 'feedback' || isInfo || state.canCheck ? 'primary' : 'disabled';

  const buttonLabel = isInfo ? 'Continue' : phase === 'answering' ? 'Check' : 'Continue';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <LessonHeader
        progress={progress}
        onExit={handleExitPress}
        onAskLeo={() => { markLeoHintSeen(); openLeo(); }}
        onMore={renderExtraActions ? () => setShowActions(value => !value) : undefined}
        menuOpen={showActions}
      />
      {showLeoHint && <LeoHintBubble top={insets.top + 50} onPress={() => { markLeoHintSeen(); openLeo(); }} />}

      {!!pop && (
        <Animated.View
          // Not the bare exercise id: the feedback footer below is a sibling keyed by it, and
          // duplicate sibling keys left stale "+XP" pops stuck on screen for the rest of the lesson.
          key={`xp-pop-${exercise.id}`}
          pointerEvents="none"
          style={[
            styles.pop,
            {
              opacity: popAnim.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
              transform: [
                { translateY: popAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -46] }) },
              ],
            },
          ]}
        >
          <Text style={styles.popText}>{pop}</Text>
        </Animated.View>
      )}

      <ScrollView
        ref={scrollRef}
        onScroll={revealCorrect.onScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
        onLayout={event => setCardSpace(Math.max(0, event.nativeEvent.layout.height - 48))}
        contentContainerStyle={[styles.content, exercise.kind === 'coldOpen' && styles.coverContent]}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={exercise.kind !== 'sortSignal'}
      >
        {exercise.kind !== 'coldOpen' && <View style={styles.upperSpace} />}
        <Animated.View
          onLayout={event => { if (combined) setMeasuredCard({ id: exercise.id, height: event.nativeEvent.layout.height }); }}
          style={[styles.beat, exercise.kind === 'coldOpen' && styles.fullBleed, { opacity: combined && !combinedFits ? 0 : enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]} >
          <RevealCorrectProvider value={revealCorrect.reveal}>
            {exercise.kind === 'sayIt'
              ? <SayIt key={exercise.id} exercise={exercise} marketId={marketId} stackId={stackId || lesson.id} onDone={continueLesson} />
              : <React.Fragment key={`${exercise.id}#${attempts[exercise.id] ?? 0}`}>{renderExercise(exercise, phase, handleChange)}</React.Fragment>}
          </RevealCorrectProvider>
        </Animated.View>
        {exercise.kind !== 'coldOpen' && <View style={styles.lowerSpace} />}
      </ScrollView>


      {phase === 'feedback' && !isInfo && (
        <FeedbackFooter
          key={exercise.id}
          isCorrect={outcomes[exercise.id] ? outcomes[exercise.id].kind !== 'missed' : state.isCorrect}
          title={outcomes[exercise.id]?.title}
          note={outcomes[exercise.id]?.note}
          tone={outcomes[exercise.id]?.kind === 'missed' ? 'neutral' : undefined}
          explanation={feedback?.insight}
          correctAnswer={feedback?.answer}
          whyWrong={feedback?.whyWrong}
          review={review}
        />
      )}

      {exercise.kind === 'sayIt' ? (
        <View style={{ height: insets.bottom + tokens.space.lg }} />
      ) : (
        <View style={[styles.footer, { paddingBottom: insets.bottom + (index > 0 ? tokens.space.xs : tokens.space.lg) }]}>
          {retryNote && phase === 'answering' && (
            <View style={styles.retryNote} accessibilityLiveRegion="polite">
              <Text style={styles.retryTitle}>Not yet</Text>
              <Text style={styles.retryText}>{retryNote}</Text>
            </View>
          )}
          <PrimaryButton label={buttonLabel} onPress={onAction} variant={buttonVariant} />
          {index > 0 && (
            <TouchableOpacity
              onPress={goBack}
              style={styles.backLink}
              hitSlop={{ top: 6, bottom: 6, left: 24, right: 24 }}
              accessibilityRole="button"
              accessibilityLabel="Back to the previous card"
            >
              <Text style={styles.backLinkText}>Back</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <Modal visible={showActions} transparent animationType="fade" onRequestClose={() => setShowActions(false)}>
        <View style={styles.menuLayer}>
          <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={() => setShowActions(false)} accessibilityRole="button" accessibilityLabel="Dismiss lesson actions" />
          <View style={[styles.actionsMenu, { marginTop: insets.top + 64 }]}>
            {renderExtraActions?.(actionIndex, () => setShowActions(false), exercise)}
          </View>
        </View>
      </Modal>

      {/* Leave confirmation — loss aversion */}
      <Modal visible={showExitPrompt} transparent animationType="fade" onRequestClose={() => setShowExitPrompt(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Leave now?</Text>
            <Text style={styles.sheetBody}>
              You'll lose your progress in this lesson{!doneToday && typeof streakDays === 'number' && streakDays > 0
                ? ` and put your ${streakDays}-day streak at risk`
                : ''}.
            </Text>
            <PrimaryButton label="Keep learning" onPress={() => setShowExitPrompt(false)} />
            <TouchableOpacity onPress={() => { setShowExitPrompt(false); exitLesson(); }} style={styles.ghost}>
              <Text style={styles.ghostText}>Leave anyway</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Out of hearts — offer a retry instead of ending the lesson */}
      <Modal visible={livesEnabled && showHeartsPrompt} transparent animationType="fade" onRequestClose={() => setShowHeartsPrompt(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Out of hearts</Text>
            <Text style={styles.sheetBody}>
              No problem — nothing is locked. Redo the questions you missed to lock the ideas in.
            </Text>
            <PrimaryButton label="Retry what I missed" onPress={retryMissed} />
            <TouchableOpacity
              onPress={() => { setShowHeartsPrompt(false); setHearts(lesson.lives ?? MAX_HEARTS); }}
              style={styles.ghost}
            >
              <Text style={styles.ghostText}>Keep going</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* Ask Leo — mid-lesson questions */}
      <AskLeoOverlay
        visible={showAskLeo}
        onClose={() => { setShowAskLeo(false); setLeoAutoAsk(null); }}
        lessonContext={`Lesson: ${lesson.title}\nWorld: ${world.worldName}\nCurrent beat: ${exerciseContext(exercise)}`}
        contextLabel={exerciseContext(exercise).split('\n')[0] || lesson.title}
        accentColor={world.colors[0]}
        messages={leoMessages}
        onMessagesChange={setLeoMessages}
        autoAsk={leoAutoAsk}
        onSaveAnswer={onSaveLeoAnswer ? text => onSaveLeoAnswer(text, actionIndex, exercise) : undefined}
      />
    </View>
  );
}

function renderExercise(
  exercise: Exercise,
  phase: 'answering' | 'feedback',
  onChange: (s: ExerciseState) => void,
) {
  switch (exercise.kind) {
    case 'info':
      return <InfoCard exercise={exercise} phase={phase} onChange={onChange} />;
    case 'multipleChoice':
      return <MultipleChoice exercise={exercise} phase={phase} onChange={onChange} />;
    case 'wordBank':
      return <WordBank exercise={exercise} phase={phase} onChange={onChange} />;
    case 'coldOpen':
      return <ColdOpen exercise={exercise} phase={phase} onChange={onChange} />;
    case 'microInsight':
      return <MicroInsight exercise={exercise} phase={phase} onChange={onChange} />;
    case 'sortSignal':
      return <SortSignal exercise={exercise} phase={phase} onChange={onChange} />;
    case 'buildChain':
      return <BuildChain exercise={exercise} phase={phase} onChange={onChange} />;
    case 'faceOff':
      return <FaceOff exercise={exercise} phase={phase} onChange={onChange} />;
    case 'speedRound':
      return <SpeedRound exercise={exercise} phase={phase} onChange={onChange} />;
    case 'numberSense':
      return <NumberSense exercise={exercise} phase={phase} onChange={onChange} />;
    case 'spotFake':
      return <SpotTheFake exercise={exercise} phase={phase} onChange={onChange} />;
    case 'mapMarket':
      return <MapMarket exercise={exercise} phase={phase} onChange={onChange} />;
    case 'chartRead':
      return <ChartRead exercise={exercise} phase={phase} onChange={onChange} />;
    case 'theCall':
      return <TheCall exercise={exercise} phase={phase} onChange={onChange} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  beat: { width: '100%', alignSelf: 'stretch', flexShrink: 0 },
  upperSpace: { flexGrow: 0.42, flexBasis: 0 },
  lowerSpace: { flexGrow: 0.58, flexBasis: 0 },
  fullBleed: { flexGrow: 1 },
  coverContent: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, gap: 0 },
  menuLayer: { flex: 1 },
  actionsMenu: { alignSelf: 'flex-end', marginRight: tokens.space.lg, minWidth: 176, maxWidth: '90%', padding: tokens.space.sm, backgroundColor: tokens.color.card, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.sm },
  scroll: { flex: 1, width: '100%' },
  content: {
    width: '100%',
    alignItems: 'stretch',
    paddingHorizontal: tokens.space.lg,
    paddingTop: 24,
    paddingBottom: 24,
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  pop: {
    position: 'absolute',
    top: 64,
    alignSelf: 'center',
    zIndex: 30,
  },
  popText: {
    fontSize: tokens.font.body,
    fontWeight: '900',
    color: tokens.color.correctDark,
  },
  retryNote: {
    marginBottom: tokens.space.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: tokens.color.accentSoft,
  },
  retryTitle: { fontSize: 15, fontWeight: '800', color: tokens.color.accentDark },
  retryText: { fontSize: 14, lineHeight: 19, color: tokens.color.text, marginTop: 2 },
  footer: {
    paddingHorizontal: tokens.space.lg,
    paddingTop: tokens.space.md,
    gap: tokens.space.md,
    backgroundColor: tokens.color.bg,
  },
  // Small, plain and quiet under the main button: going back is there, never in the way.
  backLink: { alignSelf: 'center', marginTop: -tokens.space.xs, paddingVertical: 6, paddingHorizontal: 12 },
  backLinkText: { fontSize: 13, fontWeight: '500', color: tokens.color.text, textDecorationLine: 'underline' },
  backdrop: {
    flex: 1,
    backgroundColor: tokens.color.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: tokens.color.card,
    borderTopLeftRadius: tokens.radius.xl,
    borderTopRightRadius: tokens.radius.xl,
    padding: tokens.space.xl,
    paddingBottom: tokens.space.xxl,
    gap: tokens.space.md,
  },
  sheetTitle: { fontSize: tokens.font.prompt, fontWeight: '800', color: tokens.color.text },
  sheetBody: { fontSize: tokens.font.body, lineHeight: 24, color: tokens.color.textSecondary },
  ghost: { alignItems: 'center', paddingVertical: tokens.space.md },
  ghostText: { fontSize: tokens.font.body, fontWeight: '700', color: tokens.color.textMuted },
});

/** Hands the result back once, after the lesson's last answer, instead of the summary screen. */
function SkipSummary({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    onReady();
  }, [onReady]);
  return <View style={{ flex: 1 }} />;
}

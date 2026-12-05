import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  AccessibilityInfo,
  Easing,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../hooks/useAuth';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { COLORS, SHADOWS, TYPE } from '../../lib/constants';
import { isDark } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { goalContentTag } from '../../lib/goals';
import { getMarketById, getMarketName } from '../../lib/markets';
import { dayPromise, seasonThemes, syllabusDay, TOTAL_DAYS } from '../../lib/syllabus';
import { latestAccessibleSection, resolveCourseSections, SectionAccess, todaysCredit } from '../../lib/courseSections';
import { triggerHaptic } from '../../lib/haptics';
import { playSound } from '../../lib/sounds';
import { StreakBadge } from '../ui/StreakBadge';
import { StreakGoalSheet } from '../home/StreakGoalSheet';
import { useStreakGoal } from '../../lib/streakGoal';
import { DoubleXPTag } from '../shop/DoubleXPTag';
import { XPBadge } from '../ui/XPBadge';
import { SwitchIndustryModal } from '../ui/SwitchIndustryModal';
import { LeoCharacter } from '../mascot/LeoCharacter';
import { LeoAnimated } from '../mascot/LeoAnimated';
import { useHomeLeo } from '../mascot/useLeoAnimations';
import { leoDoneKey, leoMorningKey } from '../mascot/leoAnimationRules';
import { HomeSkeleton } from '../home/HomeSkeleton';
import { lessonDayLabel, realLessonTitle } from '../../lib/lessonIdentity';
import { lessonPriority } from '../../lib/handwritten';
import { caseRingSegments, DAILY_CASES, nextHomeStep } from '../../lib/homeSteps';
import { LESSON_MINUTES } from '../../lib/lessonLength';

function MovingLessonTitle({ title, long, active }: { title: string; long: boolean; active: boolean }) {
  const sweep = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (reduceMotion || !active) {
      sweep.setValue(0);
      return;
    }
    sweep.setValue(0);
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: 1, duration: 1150, useNativeDriver: false }),
      Animated.delay(1850),
      Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: false }),
    ]));
    animation.start();
    return () => { animation.stop(); sweep.setValue(0); };
  }, [active, reduceMotion, sweep, title]);

  if (!active || reduceMotion) {
    return <Text style={[styles.weekTitle, long && styles.weekTitleLong]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.78}>{title}</Text>;
  }

  const letters = [...title].length;

  return (
    <Text style={[styles.weekTitle, long && styles.weekTitleLong]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.78} accessible accessibilityLabel={title}>
      {[...title].map((letter, index) => {
        const progress = (index + 1) / (letters + 1);
        const width = Math.min(0.095, 2.5 / (letters + 1));
        const range = [0, progress - width, progress, progress + width, 1];
        // Dark mode: letters flash white with a violet halo.
        // Light mode: a halo on a white page looks muddy, so letters turn violet instead.
        const peak = isDark ? COLORS.textOnAccent : COLORS.accent;
        return <Animated.Text key={index} accessible={false} style={isDark ? {
          color: sweep.interpolate({ inputRange: range, outputRange: [COLORS.textPrimary, COLORS.textPrimary, peak, COLORS.textPrimary, COLORS.textPrimary] }),
          textShadowColor: sweep.interpolate({ inputRange: range, outputRange: [COLORS.bg0, COLORS.bg0, COLORS.accent, COLORS.bg0, COLORS.bg0] }),
          textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6,
        } : {
          color: sweep.interpolate({ inputRange: range, outputRange: [COLORS.textPrimary, COLORS.textPrimary, peak, COLORS.textPrimary, COLORS.textPrimary] }),
        }}>{letter}</Animated.Text>;
      })}
    </Text>
  );
}

const MARKET_ILLUSTRATIONS: Record<string, any> = {
  aerospace: require('../../assets/illustrations/aerospace.png'),
  ai: require('../../assets/illustrations/ai.png'),
  biotech: require('../../assets/illustrations/biotech.png'),
  cleanenergy: require('../../assets/illustrations/cleanenergy.png'),
  fintech: require('../../assets/illustrations/fintech.png'),
  ev: require('../../assets/illustrations/ev.png'),
  cybersecurity: require('../../assets/illustrations/cybersecurity.png'),
  robotics: require('../../assets/illustrations/robotics.png'),
  spacetech: require('../../assets/illustrations/spacetech.png'),
  healthtech: require('../../assets/illustrations/healthtech.png'),
  web3: require('../../assets/illustrations/web3.png'),
  agtech: require('../../assets/illustrations/agtech.png'),
  logistics: require('../../assets/illustrations/logistics.png'),
  climatetech: require('../../assets/illustrations/climatetech.png'),
  neuroscience: require('../../assets/illustrations/neuroscience.png'),
};

interface CourseLesson {
  day: number;
  title: string;
  description: string;
  stackId?: string;
  completed: boolean;
  authored: boolean;
}

interface CourseJourneyProps {
  marketId: string;
  currentDay: number;
  learningGoal: string;
  completedStackIds: string[];
  streak: number;
  totalXp: number;
  level: number;
  lessonCompletedToday: boolean;
  isFocused: boolean;
  leoCallOpen?: boolean;
  leoCelebrationPending?: boolean;
  onLeoCelebrated?: () => void;
  completedTodayStackId?: string | null;
  arenaCompletedToday?: boolean;
  /** Deep Cases solved today, 0 to DAILY_CASES. */
  casesCompletedToday?: number;
  notesCompletedToday?: boolean;
  intelReadToday: number;
  intelTarget: number;
  rescueAvailable?: boolean;
  streakCountdown?: string | null;
  safeTop: number;
  onOpenLesson: (stackId: string, day?: number) => void;
  onAskLeo: (day?: number) => void;
  /** Small card shown under today's lesson section (the learner's dossier progress). */
  belowToday?: React.ReactNode;
  /** Opens the XP sheet (XP to spend, XP earned, milestones, the Shop). */
  onXPPress?: () => void;
}


type ModuleKind = 'lesson' | 'arena' | 'case' | 'intel' | 'notes';

/** On iPad the course reads as one centred column instead of stretching edge to edge. */
export const HOME_COLUMN_MAX = 680;
/** The ring and its five activities keep their largest-phone layout (430 pt minus margins), so the activities stay on the ring. */
export const ACTIVITY_CLUSTER_MAX = 394;

const MODULES: Array<{
  kind: ModuleKind;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  position: object;
}> = [
  { kind: 'lesson', label: 'Daily Lesson', icon: 'book-open', position: { top: 6, left: '50%', marginLeft: -42 } },
  { kind: 'arena', label: 'Daily Arena', icon: 'target', position: { top: 92, right: 8 } },
  { kind: 'case', label: 'Deep Case', icon: 'help-circle', position: { bottom: 6, right: 44 } },
  { kind: 'intel', label: 'Intel', icon: 'radio', position: { bottom: 6, left: 44 } },
  { kind: 'notes', label: 'Notes', icon: 'edit-3', position: { top: 92, left: 8 } },
];

function SectionHeader({
  section,
  title,
  onPress,
}: {
  section: SectionAccess;
  title: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.sectionHeader, !section.unlocked && styles.sectionHeaderLocked]}
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={`Preview Section ${section.index + 1}, ${title}. ${section.completedCount} of 30 lessons complete`}
    >
      <View style={styles.sectionHeaderCopy}>
        <Text style={[styles.sectionEyebrow, !section.unlocked && styles.lockedText]}>SECTION {section.index + 1}</Text>
        <Text style={[styles.sectionTitle, !section.unlocked && styles.lockedText]} numberOfLines={2}>{title}</Text>
        <Text style={[styles.sectionProgress, !section.unlocked && styles.lockedText]}>{section.unlocked ? `${section.completedCount} / 30 lessons` : `Unlocks after Section ${section.index}`}</Text>
        {section.unlocked && <View style={styles.sectionTrack}>
          <View style={[styles.sectionFill, { width: `${(section.completedCount / 30) * 100}%` }]} />
        </View>}
      </View>
      <View style={styles.headerArrow}>
        <Feather name="chevron-right" size={26} color={section.unlocked ? COLORS.textOnAccent : COLORS.courseMutedText} />
      </View>
    </TouchableOpacity>
  );
}

/** How far a coin sits above its darker underside: a slight 3D edge, pressed flat on tap. */
export const COIN_LIP = 5;
/** One slow breath of the ring around the coin to tap next: out, then back, at a steady pace. */
export const RING_BREATH_MS = 1600;

/** The Deep Case ring: one arc per daily case, each turning bright once that case is solved. */
export const CASE_RING = { size: 112, stroke: 5, gap: 12 } as const;

function CaseSegments({ done }: { done: number }) {
  const radius = (CASE_RING.size - CASE_RING.stroke) / 2;
  const centre = CASE_RING.size / 2;
  return (
    <Svg width={CASE_RING.size} height={CASE_RING.size}>
      {caseRingSegments(radius, CASE_RING.stroke, CASE_RING.gap, done).map((segment, index) => (
        <Circle
          key={index}
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={segment.done ? COLORS.accent : COLORS.courseCoinRing}
          strokeWidth={CASE_RING.stroke}
          strokeLinecap="round"
          strokeDasharray={segment.dashArray}
          strokeDashoffset={segment.dashOffset}
          rotation={-90}
          origin={`${centre}, ${centre}`}
        />
      ))}
    </Svg>
  );
}

function Coin({ label, icon, position, locked, completed, onPress, emphasis = false, recommended = false, ringMotion = false, reveal, muted = false, segmentsDone, progressLabel }: {
  label: string; icon: keyof typeof Feather.glyphMap; position: object;
  locked: boolean; completed: boolean; onPress: () => void;
  emphasis?: boolean; recommended?: boolean; ringMotion?: boolean; reveal?: Animated.Value; muted?: boolean;
  /** Set on the Deep Case coin: its ring splits into DAILY_CASES arcs, this many bright. */
  segmentsDone?: number;
  progressLabel?: string;
}) {
  const segmented = segmentsDone !== undefined;
  // The ring swells a touch and fades a little, then settles back, on a loop.
  // Opacity and scale on a plain view only (never an icon), on the native driver.
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    breath.setValue(0);
    if (!recommended || !ringMotion) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: RING_BREATH_MS, easing: ease, useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0, duration: RING_BREATH_MS, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [recommended, ringMotion, breath]);
  const fill = reveal ? reveal.interpolate({ inputRange: [0, 1], outputRange: [COLORS.courseMutedFill, COLORS.accent] }) : muted || locked ? COLORS.courseMutedFill : COLORS.accent;
  const lip = reveal ? reveal.interpolate({ inputRange: [0, 1], outputRange: [COLORS.courseMutedLip, COLORS.courseCoinLip] }) : muted || locked ? COLORS.courseMutedLip : COLORS.courseCoinLip;
  // Icons are not animatable views: crossfade two static icons instead of
  // animating the icon colour (that path crashes release builds).
  const iconName = locked ? 'lock' : completed ? 'check' : icon;
  const iconColor = reveal ? COLORS.courseMutedText : muted || locked ? COLORS.courseMutedText : COLORS.textOnAccent;
  const labelColor = reveal ? reveal.interpolate({ inputRange: [0, 1], outputRange: [COLORS.courseMutedText, COLORS.accent] }) : muted || locked ? COLORS.courseMutedText : COLORS.accent;
  return (
    <View style={[styles.coinPosition, position]}>
      <View style={styles.coinSlot}>
        {(recommended || segmented) && <Animated.View pointerEvents="none" style={[styles.recommendRing, segmented && styles.segmentRing, {
          opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] }),
          transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }],
        }]}>
          {segmented ? <CaseSegments done={segmentsDone ?? 0} /> : null}
        </Animated.View>}
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}${locked ? ', locked' : completed ? ', complete' : progressLabel ? `, ${progressLabel}` : ''}`} style={styles.coinTouch}>
          {({ pressed }) => (
            <View style={[styles.coinBody, emphasis && styles.coinBodyEmphasis]}>
              <Animated.View style={[styles.coinLip, { backgroundColor: lip }]} />
              <Animated.View style={[styles.coinFace, { backgroundColor: fill }, pressed && styles.coinFacePressed]}>
                <Feather name={iconName} size={29} color={iconColor} />
                {reveal && <Animated.View pointerEvents="none" style={[styles.coinIconOverlay, { opacity: reveal }]}>
                  <Feather name={iconName} size={29} color={COLORS.textOnAccent} />
                </Animated.View>}
              </Animated.View>
            </View>
          )}
        </Pressable>
      </View>
      <Animated.Text style={[styles.coinLabel, { color: labelColor }]} numberOfLines={1}>{label}</Animated.Text>
    </View>
  );
}

function SectionCluster({
  section,
  lesson,
  title,
  weekTitle,
  marketName,
  activeSection,
  lessonCompletedToday,
  arenaCompletedToday,
  casesCompletedToday,
  notesCompletedToday,
  intelDone,
  isFocused,
  onModule,
  onLeo,
  onHeader,
  activityReveal,
  reduceMotion,
  calendarDay,
  leoCallOpen,
  doneKey,
  morningKey,
  leoCelebrationPending,
  onLeoCelebrated,
}: {
  section: SectionAccess;
  lesson?: CourseLesson;
  title: string;
  weekTitle: string;
  marketName: string;
  activeSection: boolean;
  lessonCompletedToday: boolean;
  arenaCompletedToday: boolean;
  casesCompletedToday: number;
  notesCompletedToday: boolean;
  intelDone: boolean;
  isFocused: boolean;
  onModule: (kind: ModuleKind) => void;
  onLeo: () => void;
  onHeader: () => void;
  activityReveal: Animated.Value[];
  reduceMotion: boolean;
  calendarDay: number;
  leoCallOpen: boolean;
  doneKey: string;
  morningKey: string;
  leoCelebrationPending: boolean;
  onLeoCelebrated: () => void;
}) {
  const leoDone = (activeSection ? lessonCompletedToday : Boolean(lesson?.completed));
  const leo = useHomeLeo({ done: leoDone, active: activeSection && section.unlocked,
    focused: isFocused, callOpen: leoCallOpen, doneKey, morningKey, celebrate: leoCelebrationPending,
    onCelebrated: onLeoCelebrated, onLeo });
  if (!section.unlocked) {
    return <View style={styles.sectionBlock}><SectionHeader section={section} title={title} onPress={onHeader} /></View>;
  }

   const lessonDone = activeSection ? lessonCompletedToday || Boolean(lesson?.completed) : Boolean(lesson?.completed);
   const moduleComplete = (kind: ModuleKind) => {
    if (!activeSection) return kind === 'lesson' && Boolean(lesson?.completed);
    if (kind === 'lesson') return lessonCompletedToday || Boolean(lesson?.completed);
    if (kind === 'arena') return arenaCompletedToday;
    if (kind === 'case') return casesCompletedToday >= DAILY_CASES;
    if (kind === 'intel') return intelDone;
    if (kind === 'notes') return notesCompletedToday;
    return false;
  };
  // Each solved Deep Case fills its share of the case's fifth of the orbit.
  const coreCompleted = MODULES
    .filter(module => module.kind !== 'case' && moduleComplete(module.kind)).length
    + (activeSection ? Math.min(casesCompletedToday, DAILY_CASES) / DAILY_CASES : 0);
  // The ring moves along the day: today's lesson, then the Daily Arena, then the Deep Cases.
  const nextStep = activeSection ? nextHomeStep({ lessonDone, arenaDone: arenaCompletedToday, casesDone: casesCompletedToday }) : null;
  const caseRingShown = activeSection && casesCompletedToday < DAILY_CASES && (nextStep === 'case' || casesCompletedToday > 0);
  const orbitRadius = 132.5;
  const orbitCircumference = 2 * Math.PI * orbitRadius;
  const orbitOffset = orbitCircumference * (1 - coreCompleted / MODULES.length);
  const longTitle = weekTitle.length > 35;

  return (
    <View style={styles.sectionBlock}>
      <SectionHeader section={section} title={title} onPress={onHeader} />
      <View style={styles.weekHeading}>
        <View style={styles.weekHeadingCopy}>
          <Text style={styles.weekEyebrow}>{lessonDayLabel(section.displayDay, calendarDay, lessonDone)}</Text>
          {!section.unlocked ? <Text style={[styles.weekTitle, styles.lockedText]}>{weekTitle}</Text> : <MovingLessonTitle title={weekTitle} long={longTitle} active={isFocused && activeSection && section.unlocked && !lessonCompletedToday && !lesson?.completed} />}
          <Text style={styles.lessonMeta}>{marketName} · {LESSON_MINUTES} min</Text>
        </View>
        {!section.unlocked ? (
          <View style={styles.lockPill}>
            <Feather name="lock" size={12} color={COLORS.textMuted} />
            <Text style={styles.lockPillText}>Unlocks after Section {section.index}</Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.cluster, !section.unlocked && styles.clusterLocked]}>
        {/* A 284 pt canvas (centre 142), a little wider than the ring so the glow is never clipped; the ring's centre stays where it was. */}
        <Svg width={284} height={284} style={styles.orbitSvg} pointerEvents="none">
          <Circle cx={142} cy={142} r={orbitRadius} fill="none" stroke={COLORS.accentMedium} strokeWidth={5} />
          {/* A soft glow under the progress arc. */}
          <Circle
            cx={142}
            cy={142}
            r={orbitRadius}
            fill="none"
            stroke={COLORS.accent}
            strokeOpacity={0.25}
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${orbitCircumference} ${orbitCircumference}`}
            strokeDashoffset={orbitOffset}
            rotation={-90}
            origin="142, 142"
          />
          <Circle
            cx={142}
            cy={142}
            r={orbitRadius}
            fill="none"
            stroke={COLORS.accent}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${orbitCircumference} ${orbitCircumference}`}
            strokeDashoffset={orbitOffset}
            rotation={-90}
            origin="142, 142"
          />
        </Svg>
        {MODULES.map((module, index) => (
          <View key={`marker-${module.kind}`} style={[styles.orbitMarker, styles[`orbitMarker${index}` as keyof typeof styles] as object, moduleComplete(module.kind) && styles.orbitMarkerComplete]} />
        ))}
        {MODULES.map(module => {
          // Notes is persistent and remains usable; the daily modules obey section access.
          const locked = !section.unlocked && module.kind !== 'notes';
          return (
            <Coin
              key={module.kind}
              label={activeSection && module.kind === 'lesson' && !lessonDone ? 'Start here' : module.label}
              icon={module.icon}
              position={module.position}
              locked={locked}
              completed={module.kind === 'lesson' ? lessonDone : moduleComplete(module.kind)}
              emphasis={nextStep === module.kind}
              recommended={nextStep === module.kind}
              ringMotion={isFocused && !reduceMotion}
              segmentsDone={module.kind === 'case' && caseRingShown ? casesCompletedToday : undefined}
              progressLabel={module.kind === 'case' && activeSection ? `${casesCompletedToday} of ${DAILY_CASES} cases solved today` : undefined}
              muted={activeSection && module.kind !== 'lesson' && !lessonDone && !moduleComplete(module.kind)}
              reveal={activeSection && module.kind !== 'lesson' && !moduleComplete(module.kind) && !(lessonDone && !lessonCompletedToday) ? activityReveal[['notes', 'arena', 'intel', 'case'].indexOf(module.kind)] : undefined}
              onPress={() => onModule(module.kind)}
            />
          );
        })}
        <TouchableOpacity
          style={styles.leoCenter}
          onPress={leo.onTap}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={`Ask Leo about ${title}`}
        >
          <View style={styles.leoVisual} pointerEvents="none">
            {activeSection ? <LeoAnimated size={144} clip={leo.clip} fallback={leo.clip === 'leo-doze' ? 'idle' : leoDone ? 'reading' : 'sleeping'}
              paused={!isFocused || leoCallOpen} onEnd={leo.onEnd} /> :
              <LeoCharacter size="course" animation={(activeSection ? lessonCompletedToday : Boolean(lesson?.completed)) ? 'reading' : 'sleeping'} still />}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function CurriculumPreview({
  visible,
  section,
  title,
  lessons,
  currentDay,
  onClose,
  onOpenLesson,
}: {
  visible: boolean;
  section: SectionAccess | null;
  title: string;
  lessons: CourseLesson[];
  currentDay: number;
  onClose: () => void;
  onOpenLesson: (lesson: CourseLesson) => void;
}) {
  if (!section) return null;
  const sectionLessons = lessons.filter(item => item.day >= section.startDay && item.day <= section.endDay);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.previewScreen}>
        <View style={styles.previewHeader}>
          <View style={styles.previewHeadingCopy}>
            <Text style={styles.previewEyebrow}>SECTION {section.index + 1} · 30 DAYS</Text>
            <Text style={styles.previewTitle} numberOfLines={2}>{title}</Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose} accessibilityLabel="Close curriculum">
            <Feather name="x" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.previewList} showsVerticalScrollIndicator={false}>
          {!section.unlocked ? (
            <View style={styles.previewNotice}>
              <Feather name="eye" size={18} color={COLORS.courseHeader} />
              <Text style={styles.previewNoticeText}>Preview the curriculum now. Lessons open after the previous section’s 30 lessons are complete.</Text>
            </View>
          ) : null}
          {sectionLessons.map(item => {
            const calendarLocked = item.day > currentDay;
            const locked = !section.unlocked || calendarLocked || !item.stackId;
            return (
              <TouchableOpacity
                key={item.day}
                style={[styles.lessonRow, locked && styles.lessonRowLocked]}
                disabled={locked}
                onPress={() => onOpenLesson(item)}
                accessibilityRole="button"
                accessibilityLabel={`Day ${item.day}, ${item.title}${locked ? ', locked' : item.completed ? ', complete' : ''}`}
                accessibilityState={{ disabled: locked }}
              >
                <View style={[styles.dayCircle, item.completed && styles.dayCircleComplete]}>
                  {item.completed ? (
                    <Feather name="check" size={15} color={COLORS.textOnAccent} />
                  ) : (
                    <Text style={[styles.dayNumber, locked && styles.lockedText]}>{item.day}</Text>
                  )}
                </View>
                <View style={styles.lessonCopy}>
                  <Text
                    style={[styles.lessonTitle, item.title.length > 35 && styles.lessonTitleLong, locked && styles.lockedText]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >{item.title}</Text>
                  <Text style={styles.lessonDescription} numberOfLines={2}>{item.description}</Text>
                </View>
                <Feather name={locked ? 'lock' : 'chevron-right'} size={17} color={locked ? COLORS.textMuted : COLORS.courseHeader} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function CourseJourney({
  marketId,
  currentDay,
  learningGoal,
  completedStackIds,
  streak,
  totalXp,
  level,
  lessonCompletedToday: lessonCreditedToday,
  completedTodayStackId,
  isFocused,
  leoCallOpen = false,
  leoCelebrationPending = false,
  onLeoCelebrated = () => {},
  arenaCompletedToday = false,
  casesCompletedToday = 0,
  notesCompletedToday = false,
  intelReadToday,
  intelTarget,
  rescueAvailable = false,
  streakCountdown = null,
  safeTop,
  onOpenLesson,
  onAskLeo,
  belowToday,
  onXPPress,
}: CourseJourneyProps) {
  const { user } = useAuth();
  // The streak goal from onboarding: on the badge (3/14), in the sheet the badge opens,
  // and celebrated once when the streak reaches it.
  const streakGoal = useStreakGoal(user?.id);
  const [goalSheet, setGoalSheet] = useState<null | 'edit' | 'reached'>(null);
  const goalReached = !!streakGoal.goal && streak >= streakGoal.goal.days;
  useEffect(() => {
    if (!goalReached || streakGoal.goal?.celebratedAt) return;
    const t = setTimeout(() => setGoalSheet(current => current ?? 'reached'), 1200);
    return () => clearTimeout(t);
  }, [goalReached, streakGoal.goal?.celebratedAt]);
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  // Today's lesson only counts on the course while it sits on the current clock:
  // switching industry restarts the clock, and a lesson finished earlier that day
  // must not keep Home pointing at a day the learner cannot open.
  const { done: lessonCompletedToday } = todaysCredit(lessons, lessonCreditedToday, completedTodayStackId, currentDay);
  const [loading, setLoading] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const activityReveal = useRef(Array.from({ length: 4 }, () => new Animated.Value(lessonCompletedToday ? 1 : 0))).current;
  const seenReveals = useRef(new Set<string>()).current;
  const now = new Date();
  const localDay = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const revealKey = `@marketlingo/home-reveal/${user?.id ?? 'guest'}/${marketId}/${localDay}`;
  const doneKey = leoDoneKey(user?.id, marketId, localDay);
  const morningKey = leoMorningKey(user?.id, marketId, localDay);
  const previousDone = useRef(lessonCompletedToday);
  const [localCelebration, setLocalCelebration] = useState(false);
  useEffect(() => {
    if (!previousDone.current && lessonCompletedToday) setLocalCelebration(true);
    if (!lessonCompletedToday) setLocalCelebration(false);
    previousDone.current = lessonCompletedToday;
  }, [lessonCompletedToday]);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    if (!lessonCompletedToday) {
      activityReveal.forEach(value => value.setValue(0));
      return;
    }
    if (!isFocused || loading) return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    const reveal = async () => {
      const seen = seenReveals.has(revealKey) || await AsyncStorage.getItem(revealKey).catch(() => null) === 'seen';
      if (!active) return;
      if (seen || reduceMotion) {
        activityReveal.forEach(value => value.setValue(1));
      } else {
        activityReveal.forEach(value => value.setValue(0));
        animation = Animated.stagger(80, activityReveal.map(value => Animated.timing(value, { toValue: 1, duration: 250, useNativeDriver: false })));
        triggerHaptic('light').catch(() => {});
        animation.start();
      }
      seenReveals.add(revealKey);
      void AsyncStorage.setItem(revealKey, 'seen').catch(() => {});
    };
    void reveal();
    return () => {
      active = false;
      animation?.stop();
      // A focus change must not strand the reveal half-grey.
      activityReveal.forEach(value => value.setValue(1));
    };
  }, [lessonCompletedToday, isFocused, loading, revealKey, reduceMotion, activityReveal, seenReveals]);
  const listRef = useRef<FlatList<SectionAccess>>(null);
  const initialPositioned = useRef(false);
  const loadedMarket = useRef<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const [previewSection, setPreviewSection] = useState<SectionAccess | null>(null);
  const [showIndustryDetails, setShowIndustryDetails] = useState(false);
  const [showSwitchIndustry, setShowSwitchIndustry] = useState(false);
  const switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (switchTimer.current) clearTimeout(switchTimer.current); }, []);
  const themes = useMemo(() => seasonThemes(marketId), [marketId]);
  const marketName = getMarketName(marketId);
  const marketDescription = getMarketById(marketId)?.description;
  const marketIllustration = MARKET_ILLUSTRATIONS[marketId] || MARKET_ILLUSTRATIONS.aerospace;

  const openIndustryDetails = () => {
    triggerHaptic('selection');
    setShowIndustryDetails(true);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      // Keep the list mounted during progress refreshes; otherwise iOS loses
      // the scroll responder while returning from the dossier or practice.
      if (loadedMarket.current !== marketId) setLoading(true);
      setLoadError(false);
      const { data, error } = await supabase
        .from('stacks')
        .select('id, title, tags, created_at, authored_lesson, slides(count)')
        .eq('market_id', marketId)
        .contains('tags', ['MICRO_LESSON'])
        .not('published_at', 'is', null)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        setLoadError(true);
        if (loadedMarket.current !== marketId) setLessons([]);
        setLoading(false);
        return;
      }
      const goalTag = goalContentTag(learningGoal);
      const byDay = new Map<number, { id: string; title: string; rank: number }>();
      const completedByDay = new Map<number, boolean>();
      const completed = new Set(completedStackIds);
      (data || []).forEach((stack: any) => {
        const tags = Array.isArray(stack.tags) ? stack.tags : [];
        const tag = tags.find((value: string) => /^day-\d+$/.test(value));
        const day = tag ? Number(tag.slice(4)) : NaN;
        if (!Number.isFinite(day) || day < 1 || day > TOTAL_DAYS) return;
        if (completed.has(stack.id)) completedByDay.set(day, true);
        // Legacy stacks without slides cannot open; never surface them as a day's lesson.
        if (!(stack.slides?.[0]?.count > 0) && !stack.authored_lesson) return;
        const rank = lessonPriority(tags, goalTag, day);
        const existing = byDay.get(day);
        if (!existing || stack.id === completedTodayStackId || (existing.id !== completedTodayStackId && rank > existing.rank)) byDay.set(day, { id: stack.id, title: realLessonTitle(stack), rank });
      });
      setLessons(Array.from({ length: TOTAL_DAYS }, (_, index) => {
        const day = index + 1;
        const lesson = byDay.get(day);
        const plan = syllabusDay(marketId, day);
        return {
          day,
          title: lesson?.title || dayPromise(marketId, day),
          description: plan.isConsolidation ? `${plan.facet.promise} Review one idea from the week.` : plan.facet.promise,
          stackId: lesson?.id,
          completed: completedByDay.get(day) || false,
          authored: Boolean(lesson?.title),
        };
      }));
      loadedMarket.current = marketId;
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [marketId, learningGoal, completedStackIds, completedTodayStackId, loadKey]);

  const completedDays = useMemo(() => new Set(lessons.filter(item => item.completed).map(item => item.day)), [lessons]);
  const sections = useMemo(() => resolveCourseSections(currentDay, completedDays), [currentDay, completedDays]);
  const focusedSectionIndex = useMemo(() => {
    const credited = lessonCompletedToday ? lessons.find(lesson => lesson.stackId === completedTodayStackId) : undefined;
    if (credited) return Math.floor((credited.day - 1) / 30);
    const nextUnfinished = sections.find(section => section.unlocked && section.displayDay <= currentDay && !completedDays.has(section.displayDay));
    if (nextUnfinished) return nextUnfinished.index;
    const calendarSection = Math.min(sections.length - 1, Math.floor((Math.max(1, currentDay) - 1) / 30));
    return sections[calendarSection]?.unlocked ? calendarSection : latestAccessibleSection(sections);
  }, [currentDay, sections, lessons, completedDays, lessonCompletedToday, completedTodayStackId]);

  useEffect(() => {
    if (loading || sections.length === 0 || initialPositioned.current) return;
    const timer = setTimeout(() => {
      if (focusedSectionIndex > 0) {
        listRef.current?.scrollToIndex({ index: focusedSectionIndex, animated: false, viewPosition: 0 });
      }
      initialPositioned.current = true;
    }, 120);
    return () => clearTimeout(timer);
  }, [focusedSectionIndex, loading, sections.length]);

  useEffect(() => { initialPositioned.current = false; }, [marketId]);
  useEffect(() => {
    if (!isFocused) {
      setPreviewSection(null);
      setShowIndustryDetails(false);
      setShowSwitchIndustry(false);
    }
  }, [isFocused]);

  const lockedMessage = (section: SectionAccess) => {
    triggerHaptic('warning');
    Alert.alert('Section locked', `Complete all 30 lessons in Section ${section.index} to unlock this section. Your course clock and unfinished work will not reset.`);
  };

  const handleModule = (section: SectionAccess, lesson: CourseLesson | undefined, kind: ModuleKind) => {
    if (kind === 'notes') {
      triggerHaptic('selection');
      playSound('tap').catch(() => {});
      router.push('/notes');
      return;
    }
    if (!section.unlocked) {
      lockedMessage(section);
      return;
    }
    triggerHaptic('light');
    playSound('tap').catch(() => {});
    if (kind === 'lesson') {
      // A finished lesson can always be reopened, even after the course clock restarted.
      if (lesson?.stackId && (lesson.day <= currentDay || lesson.completed)) onOpenLesson(lesson.stackId, lesson.day);
      else Alert.alert('Lesson unavailable', 'This lesson is not ready yet. Your progress is safe.');
    } else if (kind === 'arena') {
      router.push({ pathname: '/arena', params: { day: String(section.displayDay) } });
    } else if (kind === 'case') {
      router.push({ pathname: '/deep-case', params: { day: String(section.displayDay) } });
    } else if (kind === 'intel') {
      router.push('/(tabs)/roadmap');
    }
  };

  if (loading) {
    return <HomeSkeleton />;
  }

  if (loadError && loadedMarket.current !== marketId) {
    return (
      <View style={styles.loading}>
        <Feather name="wifi-off" size={28} color={COLORS.textMuted} />
        <Text style={styles.emptyTitle}>Your course could not load</Text>
        <Text style={styles.loadingText}>Your progress is safe. Reconnect and try again.</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => setLoadKey(key => key + 1)}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: safeTop }]}>
      {loadError && (
        <TouchableOpacity style={styles.retryButton} onPress={() => setLoadKey(key => key + 1)} accessibilityRole="button">
          <Text style={styles.retryText}>Couldn't refresh · Try again</Text>
        </TouchableOpacity>
      )}
      <FlatList
        ref={listRef}
        data={sections}
        keyExtractor={item => String(item.index)}
        showsVerticalScrollIndicator={false}
        initialNumToRender={3}
        scrollEnabled
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        onScrollToIndexFailed={({ index }) => listRef.current?.scrollToOffset({ offset: Math.max(0, index * 540), animated: false })}
        ListHeaderComponent={(
           <View style={[styles.topHeader, { paddingTop: 10 }]}>
            <TouchableOpacity
              style={styles.industryBadge}
              onPress={openIndustryDetails}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={`Current industry: ${marketName}. Open industry details`}
            >
              <Image source={marketIllustration} style={styles.industryImage} resizeMode="contain" />
            </TouchableOpacity>
            <View style={styles.badges}>
              <TouchableOpacity
                onPress={() => (rescueAvailable ? router.push('/streak-rescue') : setGoalSheet('edit'))}
                accessibilityLabel={rescueAvailable
                  ? `Streak rescue, ${streakCountdown || 'available now'}`
                  : streakGoal.goal ? `${streak} of ${streakGoal.goal.days}-day streak goal. Open your streak goal` : `${streak}-day streak. Set a streak goal`}
              >
                <StreakBadge count={streak} goal={goalReached ? null : streakGoal.goal?.days} />
              </TouchableOpacity>
              {streakCountdown ? <Text style={styles.streakCountdown} accessibilityLabel={`${streakCountdown} left to study today`}>{streakCountdown}</Text> : null}
              <DoubleXPTag />
              <TouchableOpacity disabled={!onXPPress} onPress={onXPPress} accessibilityRole="button" accessibilityLabel={`${totalXp.toLocaleString()} XP to spend. Open your XP`}>
                <XPBadge xp={totalXp} level={level} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        renderItem={({ item: section }) => {
          const activeSection = section.index === focusedSectionIndex;
          const creditedLesson = activeSection && lessonCompletedToday ? lessons.find(entry => entry.stackId === completedTodayStackId) : undefined;
          const lesson = creditedLesson || lessons.find(entry => entry.day === section.displayDay);
          const displayedLesson = lesson;
          const sectionLead = lessons.find(entry => entry.day === section.startDay);
          const weekTitle = section.unlocked
            ? (displayedLesson?.stackId ? displayedLesson.title : 'Lesson not available yet')
            : themes[section.index] || sectionLead?.title || dayPromise(marketId, section.startDay);
          return (
            <View style={styles.column}>
            <SectionCluster
              section={creditedLesson ? { ...section, displayDay: creditedLesson.day } : section}
              lesson={lesson}
              title={themes[section.index] || `Section ${section.index + 1}`}
              weekTitle={weekTitle}
              marketName={marketName}
              activeSection={activeSection}
               lessonCompletedToday={lessonCompletedToday}
               isFocused={isFocused}
               leoCallOpen={leoCallOpen}
               doneKey={doneKey}
               morningKey={morningKey}
               leoCelebrationPending={leoCelebrationPending || localCelebration}
               onLeoCelebrated={() => { setLocalCelebration(false); onLeoCelebrated(); }}
               activityReveal={activityReveal}
               reduceMotion={reduceMotion}
               calendarDay={currentDay}
              arenaCompletedToday={arenaCompletedToday}
              casesCompletedToday={casesCompletedToday}
              notesCompletedToday={notesCompletedToday}
              intelDone={intelReadToday >= intelTarget}
              onHeader={() => setPreviewSection(section)}
              onLeo={() => onAskLeo(section.displayDay)}
              onModule={kind => handleModule(section, lesson, kind)}
            />
             {activeSection && lessonCompletedToday ? <View style={styles.completionNotice} accessibilityRole="text">
               <Feather name="check-circle" size={16} color={COLORS.accent} />
               <Text style={styles.completionNoticeText}>Today's done. Your streak is safe.</Text>
             </View> : null}
             {activeSection ? belowToday : null}
            </View>
          );
        }}
      />
      <CurriculumPreview
        visible={Boolean(previewSection)}
        section={previewSection}
        title={previewSection ? themes[previewSection.index] || `Section ${previewSection.index + 1}` : ''}
        lessons={lessons}
        currentDay={currentDay}
        onClose={() => setPreviewSection(null)}
        onOpenLesson={lesson => {
          setPreviewSection(null);
          if (lesson.stackId) onOpenLesson(lesson.stackId, lesson.day);
        }}
      />
      <Modal
        visible={showIndustryDetails}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowIndustryDetails(false)}
      >
        <View style={styles.industryModal}>
          <TouchableOpacity
            style={styles.industryBackdrop}
            onPress={() => setShowIndustryDetails(false)}
            accessibilityLabel="Close industry details"
          />
          <View style={styles.industrySheet} accessibilityViewIsModal>
            <View style={styles.industryHandle} />
            <View style={styles.industrySheetHeading}>
              <View style={styles.industryArtwork}>
                <Image source={marketIllustration} style={styles.industryArtworkImage} resizeMode="contain" />
              </View>
              <TouchableOpacity
                style={styles.industryClose}
                onPress={() => setShowIndustryDetails(false)}
                accessibilityLabel="Close industry details"
              >
                <Feather name="x" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.industryEyebrow}>YOUR INDUSTRY</Text>
            <Text style={styles.industryTitle}>{marketName}</Text>
            {marketDescription ? <Text style={styles.industryDescription}>{marketDescription}</Text> : null}
            <View style={styles.industryDivider} />
            <View style={styles.industryProgressRow}>
              <View style={styles.industryProgressIcon}>
                <Feather name="book-open" size={18} color={COLORS.accent} />
              </View>
              <View style={styles.industryProgressCopy}>
                <Text style={styles.industryProgressTitle}>Your course</Text>
                <Text style={styles.industryProgressDetail}>
                  {lessons.filter(item => item.completed).length} of {TOTAL_DAYS} lessons complete · {themes[focusedSectionIndex] || 'Foundations'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.industryAction}
              onPress={() => {
                setShowIndustryDetails(false);
                setPreviewSection(sections[focusedSectionIndex] || null);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Explore ${marketName} course`}
            >
              <Text style={styles.industryActionText}>Explore course</Text>
              <Feather name="arrow-right" size={18} color={COLORS.textOnAccent} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.industrySecondaryAction}
              onPress={() => {
                setShowIndustryDetails(false);
                router.push('/(tabs)/roadmap');
              }}
              accessibilityRole="button"
              accessibilityLabel={`Read ${marketName} industry intel`}
            >
              <Feather name="radio" size={18} color={COLORS.accent} />
              <Text style={styles.industrySecondaryText}>Read industry intel</Text>
              <Feather name="arrow-up-right" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.industrySecondaryAction}
              onPress={() => {
                triggerHaptic('selection');
                setShowIndustryDetails(false);
                // iOS cannot present a second modal while the sheet is still closing.
                if (switchTimer.current) clearTimeout(switchTimer.current);
                switchTimer.current = setTimeout(() => setShowSwitchIndustry(true), 350);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Switch industry from ${marketName}`}
            >
              <Feather name="repeat" size={18} color={COLORS.accent} />
              <Text style={styles.industrySecondaryText}>Switch industry</Text>
              <Feather name="chevron-right" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <StreakGoalSheet
        visible={goalSheet !== null}
        reached={goalSheet === 'reached'}
        streak={streak}
        goal={streakGoal.goal}
        onSave={days => { void streakGoal.save(days); setGoalSheet(null); }}
        onClose={() => {
          if (goalSheet === 'reached') void streakGoal.celebrate();
          setGoalSheet(null);
        }}
      />
      <SwitchIndustryModal
        visible={showSwitchIndustry}
        userId={user?.id}
        marketId={marketId}
        marketName={marketName}
        onClose={() => setShowSwitchIndustry(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  completionNotice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 20, marginBottom: 12, paddingVertical: 10 },
  completionNoticeText: { ...TYPE.caption, color: COLORS.textPrimary, flexShrink: 1 },
  container: { flex: 1, backgroundColor: COLORS.bg0 },
  listContent: { paddingBottom: 110 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: COLORS.bg0, paddingHorizontal: 28 },
  loadingCoin: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.accentSoft, borderWidth: 8, borderColor: COLORS.accentMedium },
  loadingText: { ...TYPE.bodyBold, color: COLORS.textSecondary, textAlign: 'center' },
  emptyTitle: { ...TYPE.h2, color: COLORS.textPrimary },
  retryButton: { minHeight: 48, minWidth: 140, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.courseHeader },
  retryText: { ...TYPE.bodyBold, color: COLORS.textOnAccent },
  topHeader: { paddingHorizontal: 20, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: HOME_COLUMN_MAX, alignSelf: 'center' },
  industryBadge: {
    width: 58, height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.bg2, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm,
  },
  industryImage: { width: 48, height: 48 },
  industryModal: { flex: 1, justifyContent: 'flex-end' },
  industryBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.imageScrim },
  industrySheet: { width: '100%', maxWidth: HOME_COLUMN_MAX, alignSelf: 'center', backgroundColor: COLORS.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 36, ...SHADOWS.md },
  industryHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: 22 },
  industrySheetHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 },
  industryArtwork: { width: 78, height: 78, borderRadius: 18, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  industryArtworkImage: { width: 68, height: 68 },
  industryClose: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.bg1, alignItems: 'center', justifyContent: 'center' },
  industryEyebrow: { ...TYPE.overline, color: COLORS.accent },
  industryTitle: { ...TYPE.h1, color: COLORS.textPrimary, marginTop: 4 },
  industryDescription: { ...TYPE.body, color: COLORS.textSecondary, marginTop: 7 },
  industryDivider: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.border, marginVertical: 22 },
  industryProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 },
  industryProgressIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.accentSoft, alignItems: 'center', justifyContent: 'center' },
  industryProgressCopy: { flex: 1 },
  industryProgressTitle: { ...TYPE.bodyBold, color: COLORS.textPrimary },
  industryProgressDetail: { ...TYPE.caption, color: COLORS.textSecondary, marginTop: 3 },
  industryAction: { minHeight: 52, borderRadius: 12, backgroundColor: COLORS.courseHeader, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  industryActionText: { ...TYPE.bodyBold, color: COLORS.textOnAccent },
  industrySecondaryAction: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, marginTop: 6 },
  industrySecondaryText: { ...TYPE.bodyBold, color: COLORS.textPrimary, flex: 1 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streakCountdown: { ...TYPE.caption, color: COLORS.error, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sectionBlock: { paddingHorizontal: 18, marginBottom: 26 },
  sectionHeader: { minHeight: 98, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.courseHeader, shadowColor: COLORS.courseHeaderDeep, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.24, shadowRadius: 14, elevation: 7 },
  sectionHeaderLocked: { backgroundColor: COLORS.courseMutedFill, shadowOpacity: 0, elevation: 0 },
  sectionHeaderCopy: { flex: 1, minWidth: 0, paddingRight: 14 },
  sectionEyebrow: { ...TYPE.overline, color: 'rgba(255,255,255,0.75)' },
  sectionTitle: { fontSize: 20, lineHeight: 24, fontWeight: '800', color: COLORS.textOnAccent, marginTop: 4 },
  sectionProgress: { ...TYPE.caption, color: 'rgba(255,255,255,0.82)', marginTop: 6 },
  sectionTrack: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: 5, overflow: 'hidden' },
  sectionFill: { height: 5, borderRadius: 3, backgroundColor: COLORS.textOnAccent },
  headerArrow: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(34,28,164,0.32)', alignItems: 'center', justifyContent: 'center' },
  weekHeading: { minHeight: 112, paddingHorizontal: 7, paddingTop: 20, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  weekHeadingCopy: { flex: 1, minWidth: 0 },
  weekEyebrow: { ...TYPE.overline, color: COLORS.courseHeader },
  weekTitle: { fontSize: 28, lineHeight: 33, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4, maxWidth: 300 },
  weekTitleLong: { fontSize: 18, lineHeight: 23 },
  lessonMeta: { ...TYPE.caption, color: COLORS.textMuted, marginTop: 5 },
  lockPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: COLORS.lockedSurface },
  lockPillText: { ...TYPE.caption, color: COLORS.textMuted, maxWidth: 110 },
  cluster: { height: 374, position: 'relative', marginTop: 6, width: '100%', maxWidth: ACTIVITY_CLUSTER_MAX, alignSelf: 'center' },
  column: { width: '100%', maxWidth: HOME_COLUMN_MAX, alignSelf: 'center' },
  clusterLocked: { opacity: 0.66 },
  orbitSvg: { position: 'absolute', width: 284, height: 284, left: '50%', marginLeft: -142, top: 34 },
  orbitMarker: { position: 'absolute', width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.bg2, borderWidth: 2, borderColor: COLORS.accent, zIndex: 1 },
  orbitMarkerComplete: { backgroundColor: COLORS.accentFill },
  orbitMarker0: { top: 38, left: '50%', marginLeft: -4 },
  orbitMarker1: { top: 116, right: 30 },
  orbitMarker2: { top: 287, right: 78 },
  orbitMarker3: { top: 287, left: 78 },
  orbitMarker4: { top: 116, left: 30 },
  coinPosition: { position: 'absolute', width: 94, alignItems: 'center', zIndex: 3 },
  coinGlowWide: {
    position: 'absolute', top: -7, width: 98, height: 98, borderRadius: 49,
    backgroundColor: COLORS.accentSoft, shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.34, shadowRadius: 22, elevation: 7,
  },
  coinGlowNear: {
    position: 'absolute', top: -1, width: 86, height: 86, borderRadius: 43,
    backgroundColor: COLORS.accentMedium, shadowColor: COLORS.courseCoinHighlight, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.52, shadowRadius: 11, elevation: 8,
  },
  coinShadow: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: COLORS.courseCoin,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.courseCoinHighlight,
    shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.46, shadowRadius: 18, elevation: 10,
  },
  coinSlot: { width: 94, height: 94, alignItems: 'center', justifyContent: 'center' },
  coinTouch: { width: 94, height: 94, alignItems: 'center', justifyContent: 'center' },
  // Slight 3D, Duolingo-style: a darker underside COIN_LIP below the face; pressing sets the face down on it.
  coinBody: { width: 84, height: 84 + COIN_LIP },
  coinBodyEmphasis: { transform: [{ scale: 1.12 }] },
  coinLip: { position: 'absolute', top: COIN_LIP, left: 0, width: 84, height: 84, borderRadius: 42 },
  coinIconOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  // A thin lighter rim along the top edge reads as light catching the coin.
  coinFace: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderTopWidth: 2, borderTopColor: 'rgba(255, 255, 255, 0.22)' },
  coinFacePressed: { transform: [{ translateY: COIN_LIP - 1 }] },
  // A soft ring around the coin to tap next: the lesson, then the Daily Arena, then the Deep Cases.
  recommendRing: { position: 'absolute', top: -8, width: 112, height: 112, borderRadius: 56, borderWidth: 4, borderColor: COLORS.courseCoinRing },
  // The Deep Case ring draws its own arcs, so the plain border steps aside.
  segmentRing: { borderWidth: 0, alignItems: 'center', justifyContent: 'center' },
  coinLocked: { backgroundColor: COLORS.lockedSurface, borderColor: COLORS.border, shadowColor: COLORS.cardShadow, shadowOpacity: 0.1, elevation: 3 },
  coinFaceLocked: { backgroundColor: COLORS.lockedSurface, borderColor: COLORS.border },
  coinLabel: { ...TYPE.caption, color: COLORS.textPrimary, marginTop: 7, textAlign: 'center' },
  lockedText: { color: COLORS.textMuted },
  leoCenter: { position: 'absolute', width: 166, height: 166, left: '50%', marginLeft: -83, top: 107, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  leoVisual: { width: 144, height: 144, backfaceVisibility: 'hidden', overflow: 'visible' },
  previewScreen: { flex: 1, backgroundColor: COLORS.bg0 },
  previewHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  previewHeadingCopy: { flex: 1, minWidth: 0 },
  previewEyebrow: { ...TYPE.overline, color: COLORS.courseHeader },
  previewTitle: { ...TYPE.h1, color: COLORS.textPrimary, marginTop: 4 },
  closeButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.bg1, alignItems: 'center', justifyContent: 'center' },
  previewList: { padding: 18, paddingBottom: 60 },
  previewNotice: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12, backgroundColor: COLORS.accentSoft, marginBottom: 12 },
  previewNoticeText: { ...TYPE.caption, color: COLORS.textSecondary, flex: 1, lineHeight: 18 },
  lessonRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  lessonRowLocked: { opacity: 0.58 },
  dayCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bg1, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  dayCircleComplete: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  dayNumber: { ...TYPE.caption, color: COLORS.textPrimary },
  lessonCopy: { flex: 1, minWidth: 0 },
  lessonTitle: { ...TYPE.bodyBold, color: COLORS.textPrimary },
  lessonTitleLong: { fontSize: 14, lineHeight: 19 },
  lessonDescription: { ...TYPE.caption, color: COLORS.textMuted, marginTop: 3 },
});

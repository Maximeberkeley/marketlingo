import React, { useMemo, useCallback, useRef } from "react";
import { ActivityIndicator, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LessonScreen } from "../../lesson-kit/screens/LessonScreen";
import { tokens } from "../../lesson-kit/theme/tokens";
import { buildBeats, filterForGoal, lessonForGoal } from "../../lesson-kit/sequencer/buildBeats";
import { useIndustryContent } from "../../hooks/useIndustryContent";
import { parseSlideIntoCards } from "./ConceptCard";
import { DeepDiveProvider } from "../../lesson-kit/components/DeepDiveContext";
import { useDeliverable } from "../../hooks/useDeliverable";
import { sectionForLesson } from "../../lib/deliverables";
import { sayItContext } from "../../lib/sayItStarter";
import { getMarketName } from "../../lib/markets";
import { useAuth } from "../../hooks/useAuth";
import { fileMisses, withLessonSource } from "../../lib/reviewLedger";
import { readingSlides } from "../../lesson-kit/components/feedbackCopy";
function stripUndefined(value) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== void 0 && v !== null && v !== ""));
}
const PRIOR_RE = /^[^.!?]*\b(yesterday|last time|previous lesson|in our orientation)\b[^.!?]*[.!?]\s*/i;
function firstDayText(title, body) {
  return {
    title: String(title || "").replace(/^recap:\s*/i, "Foundation: ").replace(/yesterday's\s+/i, "The "),
    body: String(body || "").replace(PRIOR_RE, "")
  };
}
function isAuthoredLesson(value) {
  const v = value;
  return !!v && typeof v === "object" && Array.isArray(v.exercises) && v.exercises.length > 0;
}
function buildLesson(stackTitle, slides, marketId, metadata, industry, isFirstDay = false) {
  const enriched = slides.map((raw, slideIdx) => {
    const slide = isFirstDay ? { ...raw, ...firstDayText(raw.title, raw.body) } : raw;
    const cards = parseSlideIntoCards(slide.title, slide.body, slide.sources || [], slideIdx, marketId);
    const keyTerms = cards.flatMap((c) => c.keyTerms || []);
    return {
      slideNumber: slide.slideNumber,
      title: slide.title,
      body: slide.body,
      sources: slide.sources,
      keyTerms
    };
  });
  return buildBeats(stackTitle, enriched, metadata, industry);
}
function LessonKitReader({
  stackTitle,
  slides,
  onClose,
  onComplete,
  onSaveInsight,
  onAddNote,
  marketId,
  isReview = false,
  streakDays,
  doneToday = false,
  dayNumber,
  metadata,
  stackId,
  learningGoal,
  authoredLesson: rawAuthoredLesson
}) {
  const { user } = useAuth();
  const authoredLesson = useMemo(() => isAuthoredLesson(rawAuthoredLesson) ? lessonForGoal(rawAuthoredLesson, learningGoal) : rawAuthoredLesson, [rawAuthoredLesson, learningGoal]);
  const { trainer, drills, stats } = useIndustryContent(marketId, dayNumber);
  const dossier = useDeliverable(marketId, learningGoal);
  const matchedSection = useRef(void 0);
  if (!dossier.loading && !matchedSection.current) {
    matchedSection.current = sectionForLesson(
      dossier.template,
      new Set(dossier.learnerEntries.map((entry) => entry.sectionKey)),
      [{ title: stackTitle, body: metadata?.key_takeaway ?? "" }, ...slides]
    ).key;
  }
  const defaultSectionKey = matchedSection.current;
  const { lesson: baseLesson, slideNumbers: baseSlideNumbers } = useMemo(
    () => isAuthoredLesson(authoredLesson) ? { lesson: { ...authoredLesson, id: authoredLesson.id || stackTitle, title: authoredLesson.title || stackTitle }, slideNumbers: authoredLesson.exercises.map(() => slides[0]?.slideNumber ?? 1) } : buildLesson(stackTitle, slides, marketId, metadata, {
      marketId,
      trainer,
      drills,
      stats,
      learningGoal
    }, dayNumber === 1),
    [stackTitle, slides, marketId, metadata, trainer, drills, stats, dayNumber, learningGoal, authoredLesson]
  );
  const { lesson, slideNumbers } = useMemo(() => {
    const sayIt = (id = "beat-say-it") => ({
      kind: "sayIt",
      id,
      takeaway: filterForGoal(metadata?.key_takeaway?.trim() || "", learningGoal) || void 0,
      dayNumber,
      learningGoal,
      sectionKey: defaultSectionKey,
      context: sayItContext([...slides, ...readingSlides(baseLesson.exercises)], marketId ? getMarketName(marketId) : void 0)
    });
    if (isAuthoredLesson(authoredLesson)) {
      return {
        lesson: {
          ...baseLesson,
          exercises: baseLesson.exercises.map((ex) => ex.kind === "sayIt" ? { ...sayIt(ex.id || "beat-say-it"), ...stripUndefined(ex) } : ex)
        },
        slideNumbers: baseSlideNumbers
      };
    }
    const last = baseSlideNumbers[baseSlideNumbers.length - 1] ?? slides[0]?.slideNumber ?? 1;
    return {
      lesson: { ...baseLesson, exercises: [...baseLesson.exercises, sayIt()] },
      slideNumbers: [...baseSlideNumbers, last]
    };
  }, [baseLesson, baseSlideNumbers, authoredLesson, metadata, dayNumber, learningGoal, slides, defaultSectionKey, marketId]);
  const extraActions = useCallback(
    (exerciseIndex, dismiss, exercise) => {
      const slideNumber = (exercise?.kind === "microInsight" ? exercise.sourceSlideNumber : void 0) ?? slideNumbers[exerciseIndex] ?? 1;
      return /* @__PURE__ */ React.createElement(View, { style: styles.actions }, /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.action, onPress: () => {
        dismiss();
        onAddNote(slideNumber);
      } }, /* @__PURE__ */ React.createElement(Feather, { name: "edit-3", size: 16, color: tokens.color.textSecondary }), /* @__PURE__ */ React.createElement(Text, { style: styles.actionText }, "Note")), /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.action, onPress: () => {
        dismiss();
        onSaveInsight(slideNumber);
      } }, /* @__PURE__ */ React.createElement(Feather, { name: "bookmark", size: 16, color: tokens.color.textSecondary }), /* @__PURE__ */ React.createElement(Text, { style: styles.actionText }, "Save")));
    },
    [slideNumbers, onAddNote, onSaveInsight]
  );
  if (!defaultSectionKey) return /* @__PURE__ */ React.createElement(View, { style: styles.opening }, /* @__PURE__ */ React.createElement(ActivityIndicator, { color: tokens.color.accent }));
  return /* @__PURE__ */ React.createElement(DeepDiveProvider, { stackId, learningGoal, marketId }, /* @__PURE__ */ React.createElement(
    LessonScreen,
    {
      lesson,
      marketId,
      stackId,
      onExit: onClose,
      onFinish: ({ timeSpentSeconds, correct, total, xp, missed }) => {
        void fileMisses(user?.id, marketId, withLessonSource(missed, { day: dayNumber, title: baseLesson.title || stackTitle }));
        return onComplete(
          isReview,
          timeSpentSeconds,
          total > 0 ? Math.round(correct / total * 100) : 100,
          xp
        );
      },
      renderExtraActions: extraActions,
      onSaveLeoAnswer: (text, exerciseIndex, exercise) => onAddNote((exercise?.kind === "microInsight" ? exercise.sourceSlideNumber : void 0) ?? slideNumbers[exerciseIndex] ?? 1, `Leo explained: ${text}`),
      streakDays,
      confirmExit: !isReview,
      isReview,
      doneToday
    }
  ));
}
const styles = StyleSheet.create({
  opening: { flex: 1, alignItems: "center", justifyContent: "center" },
  actions: { gap: tokens.space.xs },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: tokens.space.md,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.card
  },
  actionText: { fontSize: tokens.font.caption + 1, fontWeight: "700", color: tokens.color.textSecondary }
});
export {
  LessonKitReader,
  buildLesson
};

import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { log } from "./logger";
import { localDateString } from "./dayMath";
import { goalContentTag } from "./goals";
import { lessonPriority } from "./handwritten";
import { realLessonTitle } from "./lessonIdentity";
import { lessonForGoal } from "../lesson-kit/sequencer/buildBeats";
import { buildLesson } from "../components/slides/LessonKitReader";
import { getMarketName } from "./markets";
const PENDING_KEY = "@marketlingo/onboarding_lesson";
function isAuthored(value) {
  const v = value;
  return !!v && typeof v === "object" && Array.isArray(v.exercises) && v.exercises.length > 0;
}
async function fetchFirstLesson(marketId, goal) {
  try {
    const { data, error } = await supabase.from("stacks").select("id, title, tags, authored_lesson, metadata, slides (id, slide_number, title, body, sources)").eq("market_id", marketId).contains("tags", ["day-1"]).not("published_at", "is", null);
    if (error || !Array.isArray(data)) return null;
    const goalTag = goalContentTag(goal);
    const slidesOf = (row) => (Array.isArray(row.slides) ? row.slides : []).sort((a, b) => a.slide_number - b.slide_number).map((sl) => ({
      slideNumber: sl.slide_number,
      title: sl.title,
      body: sl.body,
      sources: Array.isArray(sl.sources) ? sl.sources.map((src) => typeof src === "string" ? { label: "Source", url: src } : src).filter(Boolean) : []
    }));
    const best = data.filter((row) => isAuthored(row.authored_lesson) || slidesOf(row).length > 0).sort((a, b) => lessonPriority(b.tags, goalTag, 1) - lessonPriority(a.tags, goalTag, 1))[0];
    if (!best) return null;
    const title = realLessonTitle(best);
    const base = isAuthored(best.authored_lesson) ? lessonForGoal(best.authored_lesson, goal) : buildLesson(
      best.title || title,
      slidesOf(best),
      marketId,
      best.metadata ?? void 0,
      { marketId, marketName: getMarketName(marketId), learningGoal: goal },
      true
    ).lesson;
    const exercises = base.exercises.filter((ex) => ex.kind !== "sayIt");
    if (exercises.length === 0) return null;
    return { stackId: best.id, title, lesson: { ...base, id: best.id, title: base.title || title, exercises } };
  } catch (error) {
    log.warn("[OnboardingLesson] Could not load Day 1:", error);
    return null;
  }
}
async function savePendingLessonCredit(credit) {
  try {
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify({ ...credit, date: localDateString() }));
  } catch (error) {
    log.warn("[OnboardingLesson] Could not keep the lesson for crediting:", error);
  }
}
async function takePendingLessonCredit(marketId) {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const credit = JSON.parse(raw);
    if (credit.marketId !== marketId) return null;
    await AsyncStorage.removeItem(PENDING_KEY);
    return credit.date === localDateString() ? credit : null;
  } catch {
    return null;
  }
}
export {
  fetchFirstLesson,
  savePendingLessonCredit,
  takePendingLessonCredit
};

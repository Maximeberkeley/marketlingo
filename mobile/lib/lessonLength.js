const LESSON_MINUTES = 5;
function lessonMinutes(durationMinutes) {
  return typeof durationMinutes === "number" && durationMinutes > 0 ? Math.round(durationMinutes) : LESSON_MINUTES;
}
export {
  LESSON_MINUTES,
  lessonMinutes
};

const GOAL_ART = {
  join_industry: { art: require("../assets/onboarding/goal-join_industry.png"), color: "#22C55E" },
  invest: { art: require("../assets/onboarding/goal-invest.png"), color: "#8B5CF6" },
  build_startup: { art: require("../assets/onboarding/goal-build_startup.png"), color: "#F97316" },
  curiosity: { art: require("../assets/onboarding/goal-curiosity.png"), color: "#8B5CF6" }
};
function goalArt(goal) {
  return goal && goal in GOAL_ART ? GOAL_ART[goal] : null;
}
export {
  GOAL_ART,
  goalArt
};

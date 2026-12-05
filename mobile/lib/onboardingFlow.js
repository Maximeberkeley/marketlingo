function onboardingBackStep(order, step, skipped) {
  const i = order.indexOf(step);
  if (i <= 0) return null;
  const ready = "ready";
  if (skipped && step === "signup" && order.includes(ready)) return ready;
  return order[i - 1] === "lesson" ? ready : order[i - 1];
}
function routeForAccountWithoutIndustry(guestIndustry, guestLevel) {
  return guestIndustry && guestLevel ? "/onboarding/familiarity?resume=1" : "/onboarding";
}
export {
  onboardingBackStep,
  routeForAccountWithoutIndustry
};

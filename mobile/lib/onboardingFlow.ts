/**
 * Small decisions of the first-open flow (app/onboarding/index), kept here so they can be tested.
 */

/**
 * The screen the Back arrow returns to, or null on the first screen. Back never re-enters the
 * lesson (it returns to the "Your first lesson is ready" card instead), and a learner who skipped
 * the lesson goes from sign-up straight back to that card: the reward, streak and streak-goal
 * screens in between were never shown to them and would claim a lesson they did not finish.
 */
export function onboardingBackStep<S extends string>(order: readonly S[], step: S, skipped: boolean): S | null {
  const i = order.indexOf(step);
  if (i <= 0) return null;
  const ready = 'ready' as S;
  if (skipped && step === ('signup' as S) && order.includes(ready)) return ready;
  return order[i - 1] === ('lesson' as S) ? ready : order[i - 1];
}

/**
 * Where a signed-in learner whose account has no industry yet goes on launch. When this device
 * still holds the answers given as a guest (industry and level, the end of the three questions),
 * they are attached to the account (familiarity?resume=1), as straight after sign-up; this covers
 * signing in after confirming the email, and an app closed before the attach finished. Otherwise
 * the first-open flow starts.
 */
export function routeForAccountWithoutIndustry(guestIndustry: string | null, guestLevel: string | null): string {
  return guestIndustry && guestLevel ? '/onboarding/familiarity?resume=1' : '/onboarding';
}

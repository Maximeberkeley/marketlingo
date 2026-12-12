import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { onboardingBackStep, routeForAccountWithoutIndustry } from '../mobile/lib/onboardingFlow';

const read = (p: string) => readFileSync(p, 'utf8');
const ORDER = ['welcome', 'industry', 'goal', 'level', 'payoff', 'widget', 'ready', 'lesson', 'complete', 'streak', 'commit', 'signup'] as const;

describe('first-open Back arrow', () => {
  it('walks back one screen at a time and never re-enters the lesson', () => {
    expect(onboardingBackStep(ORDER, 'welcome', false)).toBeNull();
    expect(onboardingBackStep(ORDER, 'goal', false)).toBe('industry');
    expect(onboardingBackStep(ORDER, 'complete', false)).toBe('ready');
    expect(onboardingBackStep(ORDER, 'signup', false)).toBe('commit');
  });

  it('takes a learner who skipped the lesson from sign-up back to the lesson card, not to a reward they never earned', () => {
    expect(onboardingBackStep(ORDER, 'signup', true)).toBe('ready');
    expect(onboardingBackStep(ORDER, 'commit', true)).toBe('streak');
  });

  it('uses the shared rule in the onboarding screen and clears the skip when the lesson starts again', () => {
    const src = read('mobile/app/onboarding/index.tsx');
    expect(src).toContain('onboardingBackStep(ORDER, step, skipped)');
    expect(src).toMatch(/const startLesson = \(\) => \{\s*setSkipped\(false\);/);
    expect(read('mobile/app/onboarding/index.js')).toContain('onboardingBackStep(ORDER, step, skipped)');
  });
});

describe('guest answers reach the account', () => {
  it('attaches answers kept on this device when a signed-in account has no industry yet', () => {
    expect(routeForAccountWithoutIndustry('fintech', 'beginner')).toBe('/onboarding/familiarity?resume=1');
    expect(routeForAccountWithoutIndustry('fintech', null)).toBe('/onboarding');
    expect(routeForAccountWithoutIndustry(null, null)).toBe('/onboarding');
    const index = read('mobile/app/index.tsx');
    expect(index).toContain('safeReplace(routeForAccountWithoutIndustry(guestIndustry, guestLevel));');
    expect(read('mobile/app/index.js')).toContain('routeForAccountWithoutIndustry(guestIndustry, guestLevel)');
  });

  it('claims the offline first-lesson reward from the on-device status, since a new account is never marked completed before the claim', () => {
    const src = read('mobile/app/onboarding/familiarity.tsx');
    expect(src).toContain("profile.demo_onboarding_status === 'completed' || localDemo === 'completed'");
    expect(src).toContain('const localDemo = await storage.getDemoStatus()');
    expect(src).not.toContain('from the demo lesson');
    expect(read('mobile/app/onboarding/familiarity.js')).toContain('localDemo === "completed"');
  });
});

describe('sign-in screen', () => {
  it('has a visible Back and no developer note', () => {
    const src = read('mobile/app/auth.tsx');
    expect(src).toContain('accessibilityLabel="Back"');
    expect(src).toContain("router.canGoBack() ? router.back() : router.replace('/onboarding' as any)");
    expect(src).not.toContain('Social sign-in has been removed');
    const js = read('mobile/app/auth.js');
    expect(js).not.toContain('Social sign-in has been removed');
    expect(js).toMatch(/^import React/);
  });
});

describe('returning learner copy', () => {
  it('welcomes a learner back to their industry by name', () => {
    const src = read('mobile/app/daily-leo.tsx');
    expect(src).not.toContain('Welcome back to your market');
    expect(src).toContain('`Welcome back to ${getMarketName(data.market)}`');
  });
});

describe('first lesson on a small phone', () => {
  it('shows a smaller Leo above the guess on short screens', () => {
    const src = read('mobile/components/demo/FirstLessonPlayer.tsx');
    expect(src).toContain('export const SHORT_SCREEN = 740;');
    expect(src).toContain('height < SHORT_SCREEN && styles.heroLeoShort');
    expect(read('mobile/components/demo/FirstLessonPlayer.js')).toContain('heroLeoShort');
  });
});

describe('app tour names the tabs the app has', () => {
  it('calls the first tab Course and matches the 30-second offer', () => {
    const src = read('mobile/components/onboarding/FeatureTour.tsx');
    expect(src).not.toContain('Home is today’s mission');
    expect(src).toContain('Course is today’s mission');
    expect(src).toContain("'MARKETLINGO IN 30 SECONDS'");
    expect(read('mobile/components/home/TourOffer.tsx')).toContain('About 30 seconds.');
    expect(read('mobile/components/onboarding/FeatureTour.js')).toContain('Course is today\\u2019s mission');
  });
});

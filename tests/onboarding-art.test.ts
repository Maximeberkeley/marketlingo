import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
const read = (f: string) => readFileSync(f, 'utf8');

describe('onboarding uses the app’s own drawings', () => {
  it('asks for reminders on one simple screen with the bell', () => {
    const src = read('mobile/components/onboarding/NotificationOnboarding.tsx');
    expect(existsSync('mobile/assets/onboarding/bell.png')).toBe(true);
    expect(src).toContain("require('../../assets/onboarding/bell.png')");
    expect(src).not.toMatch(/Stay on Track|Allow Notifications|setStep/);
    expect(src).toContain('Turn on reminders');
    expect(src).toContain('requestPermissionsAsync');
  });
  it('shows the tab icons, the map, the notepad and the goal in the tour, not line icons', () => {
    const src = read('mobile/components/onboarding/FeatureTour.tsx');
    expect(existsSync('mobile/assets/onboarding/map.png')).toBe(true);
    for (const art of ["assets/tabs/course-active.png", "assets/onboarding/map.png", "assets/tabs/practice-active.png", 'PROFILE_ART.interviewBrief', "assets/tabs/you-active.png", 'goalArt(goal)']) expect(src).toContain(art);
    expect(src).not.toContain('<Feather name={page.icon}');
  });
});

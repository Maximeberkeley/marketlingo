import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
const read = (f: string) => readFileSync(f, 'utf8');

describe('badges unlock quietly', () => {
  it('shows no achievement pop-up on Home', () => {
    expect(existsSync('mobile/components/achievements/AchievementPopup.tsx')).toBe(false);
    for (const f of ['mobile/app/(tabs)/home.tsx', 'mobile/app/(tabs)/home.js']) expect(read(f)).not.toMatch(/AchievementPopup|achievementPopup/);
  });
  it('sends no badge push from the phone, and the server refuses one from older versions', () => {
    for (const f of ['mobile/hooks/useAchievements.ts', 'mobile/hooks/useAchievements.js']) expect(read(f)).not.toContain('send-milestone-notification');
    expect(read('supabase/functions/send-milestone-notification/index.ts')).toContain("if (payload.milestoneType === 'achievement') {");
  });
  it('still awards the badge and its XP', () => {
    const hook = read('mobile/hooks/useAchievements.ts');
    expect(hook).toContain("source_type: 'achievement'");
    expect(hook).toContain("from('user_achievements')");
  });
});

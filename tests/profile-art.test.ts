import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

describe('the You tab uses the drawn icons', () => {
  it('bundles every picture it names', () => {
    const art = readFileSync('mobile/lib/profileArt.ts', 'utf8');
    const files = [...art.matchAll(/require\('\.\.\/(assets\/profile\/[^']+)'\)/g)].map(m => m[1]);
    expect(files).toHaveLength(6);
    for (const f of files) expect(existsSync(`mobile/${f}`)).toBe(true);
  });

  it('puts them on the interview, learning and settings rows and the interview card', () => {
    const profile = readFileSync('mobile/app/(tabs)/profile.tsx', 'utf8');
    for (const k of ['interviewBrief', 'level', 'industry', 'achievements', 'settings']) expect(profile).toContain(`art={PROFILE_ART.${k}}`);
    expect(profile).toContain('source={PROFILE_ART.settings}');
    expect(readFileSync('mobile/components/interview/InterviewTargetForm.tsx', 'utf8')).toContain('source={PROFILE_ART.interviewTarget}');
  });
});

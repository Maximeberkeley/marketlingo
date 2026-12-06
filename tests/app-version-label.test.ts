import { describe, it, expect, vi, beforeEach } from 'vitest';

const constants: any = {};
vi.mock('../mobile/node_modules/expo-constants', () => ({ default: constants }));
vi.mock('../mobile/node_modules/react-native', () => ({ Platform: { OS: 'ios' } }));

describe('the version label', () => {
  beforeEach(() => { for (const k of Object.keys(constants)) delete constants[k]; });

  it('names the installed binary, not the build an over-the-air update was made from', async () => {
    Object.assign(constants, { nativeAppVersion: '1.2.4', nativeBuildVersion: '175', expoConfig: { version: '1.2.4', ios: { buildNumber: '177' } } });
    const { appVersionLabel } = await import('../mobile/lib/appVersion');
    expect(appVersionLabel()).toBe('1.2.4 (175)');
  });

  it('falls back to the app config where there is no binary', async () => {
    Object.assign(constants, { expoConfig: { version: '1.2.4', ios: { buildNumber: '177' } } });
    const { appVersionLabel } = await import('../mobile/lib/appVersion');
    expect(appVersionLabel()).toBe('1.2.4 (177)');
  });
});

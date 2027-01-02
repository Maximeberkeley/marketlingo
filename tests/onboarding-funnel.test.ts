import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const read = (p: string) => readFileSync(path.resolve(__dirname, '..', p), 'utf8');

const store = new Map<string, string>();
const inserted: unknown[][] = [];
const rpcCalls: { fn: string; args: unknown }[] = [];
let session: { user: { id: string } } | null = null;
let failInsert = false;
let uuidCount = 0;

// Mocked where the phone app resolves it (mobile/node_modules), so lib/funnel gets this copy.
vi.mock('../mobile/node_modules/@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
  },
}));
vi.mock('../mobile/lib/funnelDevice', () => ({
  platformOS: () => 'ios',
  newInstallId: () => `00000000-0000-4000-8000-00000000000${++uuidCount}`,
  onAppLeaves: () => {},
}));
vi.mock('../mobile/lib/appVersion', () => ({ appVersionLabel: () => '1.2.4 (179)' }));
vi.mock('../mobile/lib/logger', () => ({ log: { debug() {}, warn() {}, error() {} } }));
vi.mock('../mobile/lib/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session } }) },
    from: (table: string) => ({
      insert: async (rows: unknown[]) => {
        if (table !== 'funnel_events') throw new Error(`unexpected table ${table}`);
        if (failInsert) return { error: { message: 'offline' } };
        inserted.push(rows);
        return { error: null };
      },
    }),
    rpc: async (fn: string, args: unknown) => { rpcCalls.push({ fn, args }); return { error: null }; },
  },
}));

import {
  CLAIMED_KEY, INSTALL_KEY, __resetFunnelForTests, claimFunnelInstall, flushFunnel, getInstallId, trackFirstOpen, trackFunnel,
} from '../mobile/lib/funnel';

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(() => {
  store.clear();
  inserted.length = 0;
  rpcCalls.length = 0;
  session = null;
  failInsert = false;
  uuidCount = 0;
  __resetFunnelForTests();
});

// Since 1.2.4 the first lesson comes before sign-up, and analytics_events only takes signed-in users:
// a download that tried the app and left was invisible. The funnel counts those steps by install.
describe('the first-open funnel on the phone', () => {
  it('sends events before any account exists, under one install id kept on the phone', async () => {
    trackFunnel('onboarding_step', 'industry', { index: 1 });
    trackFunnel('onboarding_answer', 'industry', { value: 'aerospace' });
    await settle();
    await flushFunnel();
    expect(inserted).toHaveLength(1);
    const rows = inserted[0] as Record<string, unknown>[];
    expect(rows.map(r => r.event)).toEqual(['onboarding_step', 'onboarding_answer']);
    expect(new Set(rows.map(r => r.install_id)).size).toBe(1);
    expect(rows[0]).toMatchObject({ user_id: null, step: 'industry', platform: 'ios', app_version: '1.2.4 (179)' });
    expect(store.get(INSTALL_KEY)).toBe(rows[0].install_id);
  });

  it('keeps the same install id after a restart of the app', async () => {
    const first = await getInstallId();
    __resetFunnelForTests();
    expect(await getInstallId()).toBe(first);
  });

  it('puts rows back in the queue when sending fails, and sends them on the next try', async () => {
    failInsert = true;
    trackFunnel('first_lesson_started', 'ready', { kind: 'playful' });
    await settle();
    await flushFunnel();
    expect(inserted).toHaveLength(0);
    failInsert = false;
    await flushFunnel();
    expect((inserted[0] as Record<string, unknown>[])[0].event).toBe('first_lesson_started');
  });

  it('counts the first open once per install', async () => {
    await trackFirstOpen();
    await trackFirstOpen();
    await settle();
    await flushFunnel();
    const events = inserted.flat().map(r => (r as { event: string }).event);
    expect(events.filter(e => e === 'first_open')).toHaveLength(1);
  });

  it('writes the account id once signed in, and claims the earlier rows once per account', async () => {
    trackFunnel('onboarding_step', 'signup');
    await settle();
    session = { user: { id: 'user-1' } };
    trackFunnel('account_created', 'auth');
    await settle();
    await claimFunnelInstall('user-1');
    await claimFunnelInstall('user-1');
    const rows = inserted.flat() as Record<string, unknown>[];
    expect(rows.find(r => r.event === 'account_created')?.user_id).toBe('user-1');
    expect(rows.find(r => r.event === 'onboarding_step')?.user_id).toBeNull();
    expect(rpcCalls).toEqual([{ fn: 'funnel_claim_install', args: { p_install_id: store.get(INSTALL_KEY) } }]);
    expect(store.get(CLAIMED_KEY)).toBe('user-1');
  });
});

describe('the onboarding and sign-up screens report each step', () => {
  const onboarding = read('mobile/app/onboarding/index.tsx');
  const auth = read('mobile/app/auth.tsx');

  it('reports every screen reached, each answer, and how the first lesson ended', () => {
    expect(onboarding).toContain("trackFunnel('onboarding_step', step,");
    for (const s of ['industry', 'goal', 'level', 'commit']) expect(onboarding).toContain(`if (step === '${s}' && `);
    expect(onboarding).toContain("trackFunnel('first_lesson_started'");
    expect(onboarding.match(/trackFunnel\('first_lesson_completed'/g)).toHaveLength(3);
    expect(onboarding).toContain("trackFunnel('first_lesson_skipped'");
    expect(onboarding).not.toContain("setSkipped(true); go('signup'); }}");
  });

  it('reports the sign-up screen and the account it made', () => {
    expect(auth).toContain("trackFunnel('signup_opened', 'auth')");
    expect(auth).toContain("trackFunnel('account_created', 'auth'");
    expect(read('mobile/app/index.tsx')).toContain('trackFirstOpen(');
    expect(read('mobile/hooks/useAuth.tsx')).toContain('claimFunnelInstall(nextUser.id)');
  });

  it('keeps the JavaScript twins in step', () => {
    expect(read('mobile/lib/funnel.js')).toContain('funnel_claim_install');
    expect(read('mobile/app/onboarding/index.js')).toContain('first_lesson_skipped');
    expect(read('mobile/app/auth.js')).toContain('account_created');
    expect(read('mobile/app/index.js')).toContain('trackFirstOpen(');
    expect(read('mobile/hooks/useAuth.js')).toContain('claimFunnelInstall(nextUser.id)');
  });
});

describe('the funnel table on the server', () => {
  const sql = read('drizzle/migrations/0083_onboarding_funnel_schema.sql');

  it('lets phones add rows, anonymous or their own, and never read them', () => {
    expect(sql).toContain('GRANT INSERT ON public.funnel_events TO anon, authenticated;');
    expect(sql).toContain('WITH CHECK (user_id IS NULL OR user_id = auth.uid())');
    expect(sql).not.toMatch(/GRANT SELECT ON public\.funnel_events TO (anon|authenticated)/);
    expect(sql).toContain('REVOKE ALL ON public.funnel_onboarding_weekly FROM PUBLIC, anon, authenticated;');
  });

  it('claims only unclaimed rows, for the signed-in account', () => {
    expect(sql).toContain('SECURITY DEFINER');
    expect(sql).toContain('AND user_id IS NULL');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.funnel_claim_install(uuid) TO authenticated;');
  });

  it('is a schema-only file that is safe to run twice, journaled after 0082', () => {
    expect(sql).not.toMatch(/^\s*(INSERT|DELETE)\b/im);
    expect(sql).not.toMatch(/\bDO\s+\$\$/);
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.funnel_events');
    expect(sql).toContain('DROP POLICY IF EXISTS');
    const entries = JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries as { tag: string; when: number }[];
    expect(entries.at(-1)).toMatchObject({ tag: '0083_onboarding_funnel_schema', when: 1797000000083 });
  });
});

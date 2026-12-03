import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { ART_READY_IDS } from '../mobile/lib/shopArtIds';
import { BUNDLES, COSMETICS, PERKS } from '../mobile/lib/shopCatalog';

const read = (p: string) => readFileSync(p, 'utf8');
const schema = read('drizzle/migrations/0075a_shop_launch_safety_schema.sql');
const data = read('drizzle/migrations/0075b_shop_launch_safety_data.sql');
const full = read('drizzle/migrations/0075_shop_launch_safety.sql');

describe('shop launch safety (0075)', () => {
  it('refuses to sell an undrawn or hidden cosmetic', () => {
    for (const sql of [schema, full]) {
      expect(sql).toContain("IF v_item.kind = 'cosmetic' AND (NOT v_item.art_ready OR v_item.hidden) THEN");
    }
  });

  it('sells a set only when every piece is live, drawn and not hidden', () => {
    for (const sql of [schema, full]) {
      expect(sql).toContain("WHERE p.id IS NULL OR p.kind <> 'cosmetic' OR p.status <> 'live' OR NOT p.art_ready OR p.hidden");
    }
  });

  it('still refuses perks: they are waitlist-only', () => {
    expect(schema).toContain("IF v_item.kind NOT IN ('cosmetic', 'freeze', 'bundle') THEN RETURN jsonb_build_object('ok', false, 'error', 'coming_soon'); END IF;");
  });

  it('marks exactly the drawn items as art_ready, matching the phone', () => {
    const list = data.match(/ARRAY\[(.*?)\]::text\[\]/)?.[1] ?? '';
    const ids = list.split(',').map(s => s.trim().replace(/'/g, '')).filter(Boolean);
    expect(new Set(ids)).toEqual(new Set(ART_READY_IDS));
  });

  it('agrees with the phone on which sets can be sold', () => {
    const drawn = new Set(ART_READY_IDS);
    const sellable = BUNDLES.filter(b => b.items.every(id => drawn.has(id))).map(b => b.id).sort();
    expect(sellable).toEqual(['bundle-angel', 'bundle-christmas']);
    // Every piece of a sellable set is a cosmetic the catalog knows.
    for (const id of BUNDLES.flatMap(b => b.items)) expect(COSMETICS.some(c => c.id === id)).toBe(true);
  });

  it('keeps waitlist requests readable by the team only, with email only when the learner agreed', () => {
    expect(schema).toContain('CREATE OR REPLACE VIEW admin.perk_requests AS');
    expect(schema).toContain('CASE WHEN w.consent_email THEN u.email END AS email');
    expect(schema).toContain('REVOKE ALL ON SCHEMA admin FROM anon, authenticated;');
    expect(schema).toContain('REVOKE ALL ON admin.perk_requests FROM anon, authenticated;');
    expect(schema).toContain('GRANT SELECT ON admin.perk_requests TO service_role;');
    expect(schema).toContain('REVOKE ALL ON admin.perk_waitlist_totals FROM anon, authenticated;');
  });

  it('tells the app whether the learner agreed to be emailed, after the older columns', () => {
    expect(schema).toContain('RETURNS TABLE(item_id text, waitlist integer, joined boolean, email_ok boolean)');
    expect(PERKS.length).toBe(5);
  });

  it('is split schema-then-data for Lovable and journaled after 0074', () => {
    expect(data.replace(/--.*$/gm, '').trim()).toMatch(/^UPDATE public\.shop_items SET art_ready/);
    // Outside function bodies, the schema half writes no rows and has no DO blocks.
    const outside = schema.replace(/\$\$[\s\S]*?\$\$/g, '');
    expect(outside).not.toMatch(/^\s*(INSERT|UPDATE|DELETE)\b/m);
    expect(outside).not.toMatch(/^\s*DO\s/m);
    const journal = read('drizzle/migrations/meta/_journal.json');
    expect(journal).toContain('"tag": "0075_shop_launch_safety"');
    expect(journal).toContain('"when": 1794500000075');
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { BUNDLES, bundlePriceFor } from '../mobile/lib/shopCatalog';

const aero = BUNDLES.find(b => b.id === 'bundle-aero')!;
const owning = (...ids: string[]) => (id: string) => ids.includes(id);
const read = (f: string) => readFileSync(f, 'utf8');

describe('a set costs only the pieces it adds', () => {
  it('matches what the server charges (checked against Postgres: 1575, 1200, 600)', () => {
    expect(bundlePriceFor(aero, owning())).toEqual({ price: 1575, was: 2100, ownedCount: 0 });
    expect(bundlePriceFor(aero, owning('aviators'))).toEqual({ price: 1200, was: 1600, ownedCount: 1 });
    expect(bundlePriceFor(aero, owning('captain-hat', 'aviators'))).toEqual({ price: 600, was: 800, ownedCount: 2 });
  });

  it('never costs more than the missing pieces bought one by one', () => {
    for (const b of BUNDLES) for (let mask = 0; mask < 1 << b.items.length; mask++) {
      const owned = b.items.filter((_, i) => mask & (1 << i));
      const q = bundlePriceFor(b, owning(...owned));
      if (owned.length < b.items.length) expect(q.price).toBeLessThanOrEqual(q.was);
    }
  });

  it('is charged on the server and refunds earlier double payments once', () => {
    const schema = read('drizzle/migrations/0079a_shop_set_completion_schema.sql');
    expect(schema).toContain("v_price := CASE WHEN v_item.kind = 'bundle' THEN public.shop_set_price_for(v_user, p_item_id) ELSE v_item.price END;");
    expect(schema).not.toMatch(/\b(INSERT INTO|UPDATE public|DELETE FROM)\b(?![^$]*\$\$)/);
    expect(schema).not.toMatch(/^\s*DO\s/m);
    const data = read('drizzle/migrations/0079b_shop_set_refunds_data.sql');
    expect(data).toContain('ON CONFLICT (user_id, idem_key) DO NOTHING');
    expect(data).not.toMatch(/CREATE |ALTER |DROP |^\s*DO\s/m);
    const entries = JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries;
    expect(entries.filter((e: any) => e.tag.startsWith('0079')).map((e: any) => [e.tag, e.when])).toEqual([
      ['0079a_shop_set_completion_schema', 1796500000079],
      ['0079b_shop_set_refunds_data', 1796500000080],
    ]);
  });

  it('shows the same price on the shop, the featured card and the set screen', () => {
    expect(read('mobile/app/(tabs)/shop.tsx').match(/bundlePriceFor\(/g)!.length).toBe(2);
    expect(read('mobile/app/shop-item.tsx')).toContain('bundlePriceFor(bundle, shop.owns)');
  });
});

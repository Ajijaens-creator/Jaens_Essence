import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, BUNDLES, bundleValue } from '../../src/data/catalog.js';
import { TIERS, partnerPrice, findTier } from '../../src/data/partners.js';
import { MONTHLY_PLAN_MILLIONS, REVENUE_TARGET_2027, COST_ASSUMPTIONS } from '../../src/data/plan.js';
import { PORTALS } from '../../src/data/portals.js';
import { dataset, DATASET_NAMES } from '../../src/data/demo.js';
import { money, moneyShort } from '../../src/data/format.js';

test('catalog matches the NB baseline: 9 SKUs with planned prices', () => {
  assert.equal(PRODUCTS.length, 9);
  const byName = Object.fromEntries(PRODUCTS.map((p) => [p.name, p.price]));
  assert.deepEqual(byName, {
    'Body Lotion': 160000, 'Body Scrub': 140000, 'Body Mist': 145000, 'Body Wash': 145000, Shampoo: 160000, Conditioner: 160000,
    'Complete Ritual': 799000, 'Shower Ritual': 399000, 'Skin & Scent Ritual': 349000,
  });
  assert.equal(new Set(PRODUCTS.map((p) => p.sku)).size, 9, 'SKUs are unique');
});

test('bundles are cheaper than buying items separately', () => {
  for (const b of BUNDLES) assert.ok(bundleValue(b).saving > 0, b.name);
  assert.equal(bundleValue(BUNDLES[0]).separate, 910000);
});

test('partner tiers match the NB baseline', () => {
  const t = Object.fromEntries(TIERS.map((x) => [x.name, [x.minPurchase, x.rate]]));
  assert.deepEqual(t, {
    'Distributor Utama': [50e6, 0.4], 'Distributor Berkembang': [30e6, 0.35], 'Agen 1': [10e6, 0.3], 'Agen 2': [5e6, 0.25], 'Reseller Stok': [2e6, 0.2], Dropship: [0, 0.15],
  });
  assert.ok(findTier('reseller-stok').proposed);
});

test('partner price: discount tiers reduce price, dropship earns commission without discount', () => {
  assert.deepEqual(partnerPrice(160000, findTier('dist-utama')), { price: 96000, earn: 64000 });
  assert.deepEqual(partnerPrice(160000, findTier('dropship')), { price: 160000, earn: 24000 });
});

test('2027 plan sums to the Rp2 miliar target; cost assumptions total 25%', () => {
  assert.equal(MONTHLY_PLAN_MILLIONS.reduce((a, b) => a + b, 0) * 1e6, REVENUE_TARGET_2027);
  assert.equal(Math.round(COST_ASSUMPTIONS.reduce((s, c) => s + c.pct, 0) * 100), 25);
});

test('six portals, each with an Overview first and unique module ids', () => {
  assert.deepEqual(PORTALS.map((p) => p.name), ['Management', 'Operations', 'Distributor', 'Agent & Seller', 'Dropship Seller', 'Commerce']);
  for (const p of PORTALS) {
    assert.match(p.modules[0].kind, /overview$/i); // Batch 2 uses opsOverview for Operations
    assert.equal(new Set(p.modules.map((m) => m.id)).size, p.modules.length, p.name);
    for (const m of p.modules) if (m.kind === 'records') assert.ok(DATASET_NAMES.includes(m.dataset), `${p.id}/${m.id}`);
  }
});

test('demo datasets are deterministic and well-formed', () => {
  for (const name of DATASET_NAMES) {
    const a = dataset(name, { seed: 'x' });
    const b = dataset(name, { seed: 'x' });
    assert.deepEqual(a, b, name);
    assert.ok(a.rows.length > 0, name);
    for (const row of a.rows) for (const c of a.columns) assert.ok(c.key in row, `${name}.${c.key}`);
  }
});

test('money formatting uses Indonesian conventions', () => {
  assert.equal(money(160000), 'Rp160.000');
  assert.equal(moneyShort(2e9), 'Rp2 M');
  assert.equal(moneyShort(240e6), 'Rp240 jt');
});

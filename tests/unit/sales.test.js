import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, findTier } from '../../src/data/partners.js';
import { PRODUCTS } from '../../src/data/catalog.js';
import {
  unitPriceFor, draftOrder, revenueView, simulateMargin, sanitizeQty, qualifyingTier, nextTierProgress,
  sellableBySku, stockShortfalls, componentDemand, reorderSuggestion, resolveAttribution, commissionStatus,
  walletSummary, timelineFor, targetPace, benefitLabel,
} from '../../src/modules/sales/logic.js';
import { salesRespond } from '../../src/modules/sales/ai.js';
import { respond } from '../../src/app/ai-mock.js';
import { findPortal } from '../../src/data/portals.js';
import { readFileSync } from 'node:fs';

const LOT = 'YLS-LOT-100'; const CMP = 'YLS-RIT-CMP'; const SKN = 'YLS-RIT-SKN';

test('nine sale SKUs and six tiers match NB-JE-OS-B3-001', () => {
  assert.equal(PRODUCTS.length, 9);
  assert.deepEqual(PRODUCTS.map((p) => p.price), [160000, 140000, 145000, 145000, 160000, 160000, 799000, 399000, 349000]);
  assert.deepEqual(TIERS.map((t) => [t.minPurchase, Math.round(t.rate * 100), t.kind]), [
    [50e6, 40, 'discount'], [30e6, 35, 'discount'], [10e6, 30, 'discount'], [5e6, 25, 'discount'], [2e6, 20, 'discount'], [0, 15, 'commission']]);
  assert.equal(benefitLabel(findTier('dropship')), '15% commission');
  assert.equal(benefitLabel(findTier('agen-2')), '25% wholesale discount');
});

test('dropship 15% is a commission, never a wholesale discount', () => {
  assert.equal(unitPriceFor(160000, findTier('dropship')), 160000);
  const d = draftOrder([{ sku: LOT, qty: 2 }], findTier('dropship'));
  assert.equal(d.channel, 'dropship');
  assert.equal(d.total, 320000);
  assert.equal(d.wholesaleDiscount, 0);
  assert.equal(d.commissionAccrued, 48000);
  assert.deepEqual(revenueView(d), { gmv: 320000, net: 272000, commissionLiability: 48000 });
});

test('wholesale draft: tier price, no commission, no promo stacking', () => {
  const d = draftOrder([{ sku: CMP, qty: 10 }, { sku: LOT, qty: 5 }], findTier('dist-utama'), { promoRate: 0.1 });
  assert.equal(d.retailTotal, 8_790_000);
  assert.equal(d.total, 5_274_000);
  assert.equal(d.wholesaleDiscount, 3_516_000);
  assert.equal(d.promoAmount, 0);
  assert.equal(d.commissionAccrued, 0);
  assert.equal(revenueView(d).gmv, 8_790_000);
});

test('retail draft applies promo (capped at 50%) and ignores unknown SKUs', () => {
  const d = draftOrder([{ sku: LOT, qty: 1 }, { sku: 'NOPE', qty: 3 }], null, { promoRate: 0.1 });
  assert.equal(d.items.length, 1);
  assert.equal(d.total, 144000);
  assert.equal(draftOrder([{ sku: LOT, qty: 1 }], null, { promoRate: 0.9 }).total, 80000);
});

test('quantity sanitising', () => {
  assert.deepEqual(['x', -4, 2.7, 5000].map(sanitizeQty), [1, 1, 2, 999]);
});

test('tier qualification: single or cumulative purchases in 30 days, upgrades are forward-only', () => {
  assert.equal(qualifyingTier([2_500_000]).id, 'reseller-stok');
  assert.equal(qualifyingTier([4_000_000, 3_000_000]).id, 'agen-2');
  assert.equal(qualifyingTier([50_000_000]).id, 'dist-utama');
  assert.equal(qualifyingTier([1_000_000]), null);
  const p = nextTierProgress('agen-1', 13_400_000);
  assert.equal(p.next.id, 'dist-berkembang');
  assert.equal(p.remaining, 16_600_000);
  assert.equal(nextTierProgress('dist-utama', 60e6).next, null);
});

test('margin simulator separates resale margin from commission', () => {
  const m = simulateMargin({ retail: 160000, tier: findTier('agen-2'), resalePrice: 160000, qty: 10 });
  assert.deepEqual([m.unitCost, m.total, Math.round(m.marginRate * 100), m.aboveRetail], [120000, 400000, 25, false]);
  assert.equal(simulateMargin({ retail: 160000, tier: findTier('agen-2'), resalePrice: 170000, qty: 1 }).aboveRetail, true);
  const c = simulateMargin({ retail: 349000, tier: findTier('dropship'), qty: 2 });
  assert.equal(c.kind, 'commission');
  assert.equal(c.total, 104700);
});

test('bundles draw on component stock (Batch 2 BOM), not their own inventory', () => {
  const avail = { 'YLS-LOT-100': 10, 'YLS-SCR-100': 3, 'YLS-MST-030': 8, 'YLS-WSH-250': 9, 'YLS-SHP-250': 9, 'YLS-CND-250': 9 };
  const s = sellableBySku(avail);
  assert.equal(s[SKN], 3);
  assert.equal(s[CMP], 3);
  assert.equal(s['YLS-RIT-SHW'], 9);
  assert.deepEqual(componentDemand([{ sku: SKN, qty: 2 }, { sku: LOT, qty: 1 }]), { 'YLS-LOT-100': 3, 'YLS-SCR-100': 2, 'YLS-MST-030': 2 });
  assert.deepEqual(stockShortfalls([{ sku: SKN, qty: 4 }], avail), [{ sku: 'YLS-SCR-100', need: 4, have: 3 }]);
});

test('reorder suggestion covers 30 days in packs of 6', () => {
  assert.deepEqual(reorderSuggestion({ onHand: 8, dailySales: 0.6 }), { target: 18, qty: 12, daysOfCover: 13 });
  assert.equal(reorderSuggestion({ onHand: 100, dailySales: 1 }).qty, 0);
});

test('exactly one attribution source; none for wholesale buyers', () => {
  const both = resolveAttribution({ referralCode: 'dewi15', linkRef: 'RINA15' });
  assert.deepEqual([both.source, both.via], ['DEWI15', 'code']);
  assert.equal(resolveAttribution({ linkRef: 'RINA15' }).via, 'link');
  assert.equal(resolveAttribution({}).source, null);
  assert.equal(resolveAttribution({ referralCode: 'DEWI15', buyerTierId: 'agen-1' }).source, null);
  assert.equal(resolveAttribution({ referralCode: 'DEWI15', buyerTierId: 'dropship' }).source, 'DEWI15');
});

test('commission earned vs paid', () => {
  const e = [
    { state: 'shipped', commission: 100 }, { state: 'delivered', returnWindowClosed: true, commission: 200 },
    { state: 'delivered', returnWindowClosed: true, paidOut: true, commission: 300 }, { state: 'returned', commission: 400 },
    { state: 'delivered', returnWindowClosed: false, commission: 50 },
  ];
  assert.deepEqual(e.map(commissionStatus), ['pending', 'eligible', 'paid', 'void', 'pending']);
  assert.deepEqual(walletSummary(e), { pending: 150, eligible: 200, paid: 300, void: 400, earned: 650 });
});

test('order timeline and target pace', () => {
  assert.deepEqual(timelineFor('paid').map((s) => s.status).slice(0, 5), ['done', 'done', 'done', 'current', 'todo']);
  assert.equal(timelineFor('cancelled').at(-1).state, 'cancelled');
  const p = targetPace({ achieved: 45, target: 90, dayOfQuarter: 45 });
  assert.equal(p.onTrack, true);
  assert.equal(p.projected, 90);
});

test('every sales portal module points at a registered view kind', () => {
  // Views touch the DOM, so read the registries as text instead of importing them in Node.
  const src = readFileSync(new URL('../../src/views/registry.js', import.meta.url), 'utf8') + readFileSync(new URL('../../src/modules/sales/views/index.js', import.meta.url), 'utf8');
  for (const id of ['commerce', 'distributor', 'agent', 'dropship']) {
    for (const m of findPortal(id).modules) assert.ok(src.includes(`'${m.kind}'`) || new RegExp(`\\b${m.kind}\\b`).test(src.match(/VIEWS = \{[^}]*\}/)[0]), `${id}/${m.id} → ${m.kind}`);
  }
});

test('sales copilot is contextual, scripted and never executes', () => {
  assert.equal(salesRespond('reorder', { portal: findPortal('management') }), null);
  const r = respond('Recommend my reorder', { portal: findPortal('agent') });
  assert.equal(r.intent, 'reorder');
  assert.match(r.approval.note, /No PO is created/);
  assert.match(respond('Explain my commission balance', { portal: findPortal('dropship') }).text, /Earned is not the same as paid/);
  assert.equal(respond('Which link performs best?', { portal: findPortal('dropship') }).intent, 'referral');
  // Batch 1 intents still answer on the same portals
  assert.equal(respond('request payout', { portal: findPortal('dropship') }).intent, 'payment');
  assert.match(respond('product price', { portal: findPortal('dropship') }).text, /commission Rp24\.000/);
});

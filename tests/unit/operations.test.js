import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SINGLES, BUNDLES } from '../../src/data/catalog.js';
import { OPS_SINGLES, OPS_BUNDLES, OPS_PRODUCTS, LOTS, ORDERS, PURCHASE_ORDERS, RECEIPTS, WAREHOUSES, itemName } from '../../src/data/operations.js';
import {
  bundleCost, unitHpp, margin, simulatePrice, priceForMargin, bundleBuildable, stockBySku, availableMap, expiryBand, fefo,
  reorderSuggestions, poTotal, explodeOrder, receiptVariance, receiptState, stockStatus, shippingSubsidyBudget, productHpp,
} from '../../src/data/operations-calc.js';

test('operations data extends the Batch 1 catalog: same SKU ids, names and prices, no second catalog', () => {
  assert.equal(OPS_SINGLES.length, 6);
  assert.equal(OPS_BUNDLES.length, 3);
  assert.deepEqual(OPS_SINGLES.map((p) => p.sku), SINGLES.map((p) => p.sku));
  assert.deepEqual(OPS_BUNDLES.map((p) => p.sku), BUNDLES.map((p) => p.sku));
  for (const p of OPS_PRODUCTS) assert.equal(p.retail, (SINGLES.concat(BUNDLES)).find((x) => x.sku === p.sku).price);
  assert.equal(new Set(OPS_PRODUCTS.map((p) => p.sku)).size, 9);
});

test('single SKU HPP adds exactly one Rp3.000 individual box', () => {
  assert.equal(unitHpp(OPS_SINGLES[0]), 28500);
  assert.equal(productHpp(OPS_SINGLES[5]), 40250);
});

test('bundle HPP matches NB-JE-OS-B2-001 with the gift box added exactly once', () => {
  const byId = Object.fromEntries(OPS_BUNDLES.map((b) => [b.sku, bundleCost(b).total]));
  assert.equal(byId['YLS-RIT-CMP'], 234250);
  assert.equal(byId['YLS-RIT-SHW'], 128250);
  assert.equal(byId['YLS-RIT-SKN'], 106000);
});

test('bundle cost references each component once and sums consistently', () => {
  for (const b of OPS_BUNDLES) {
    const c = bundleCost(b);
    assert.equal(c.lines.length, b.components.length);
    assert.equal(c.components + c.giftBox, c.total);
    assert.ok(c.ratio > 0 && c.ratio < 1);
  }
  assert.throws(() => bundleCost({ bom: { NOPE: 1 }, giftBox: 0, retail: 1 }), /Unknown component/);
  // zero-quantity rows from the builder are ignored
  assert.equal(bundleCost({ bom: { 'YLS-LOT-100': 0, 'YLS-MST-030': 2 }, giftBox: 15000, retail: 300000 }).total, 2 * 29000 + 15000);
});

test('margin, price simulator and price-for-margin', () => {
  assert.deepEqual(margin(100, 40), { gross: 60, ratio: 0.6 });
  assert.equal(margin(0, 10).ratio, 0);
  const s = simulatePrice({ retail: 100000, hpp: 30000, discountPct: 10, channelPct: 20 });
  assert.equal(Math.round(s.price), 72000);
  assert.equal(Math.round(s.gross), 42000);
  assert.equal(Math.round(priceForMargin(30000, 0.75)), 120000);
  assert.equal(priceForMargin(1, 1), Infinity);
});

test('bundle buildable is limited by the scarcest component', () => {
  const shw = OPS_BUNDLES.find((b) => b.sku === 'YLS-RIT-SHW');
  assert.equal(bundleBuildable(shw, { 'YLS-WSH-250': 5, 'YLS-SHP-250': 9, 'YLS-CND-250': 7 }), 5);
  assert.equal(bundleBuildable(shw, {}), 0);
  assert.equal(bundleBuildable(shw, availableMap()), 42); // conditioner 52 − 10 reserved
});

test('stock aggregation, warehouse filter and status', () => {
  const all = stockBySku(LOTS);
  assert.equal(all['YLS-LOT-100'].onHand, 184);
  assert.equal(all['YLS-LOT-100'].available, 170);
  assert.equal(stockBySku(LOTS, 'WH-UBD')['YLS-LOT-100'].onHand, 160);
  assert.ok(LOTS.every((l) => WAREHOUSES.some((w) => w.id === l.wh)));
  assert.equal(stockStatus(0, 10), 'out');
  assert.equal(stockStatus(10, 10), 'low');
  assert.equal(stockStatus(11, 10), 'ok');
});

test('expiry bands and FEFO order', () => {
  assert.equal(expiryBand('2026-12-01'), 'expired');
  assert.equal(expiryBand('2027-01-15'), 'critical');
  assert.equal(expiryBand('2027-05-01'), 'warning');
  assert.equal(expiryBand('2028-06-30'), 'ok');
  assert.equal(fefo(LOTS)[0].expiry, '2027-01-15');
});

test('reorder suggestions only for low/out SKUs, rounded to 10 units', () => {
  const r = reorderSuggestions();
  assert.ok(r.length > 0);
  for (const x of r) { assert.notEqual(x.status, 'ok'); assert.equal(x.qty % 10, 0); assert.ok(x.qty > 0); }
  assert.ok(r.some((x) => x.sku === 'YLS-WSH-250'));
});

test('PO totals, receiving variance and receipt state', () => {
  assert.equal(poTotal(PURCHASE_ORDERS[0]), 200 * 30500 + 200 * 32250);
  const v = receiptVariance(RECEIPTS[0]);
  assert.equal(v[1].variance, -32);
  assert.equal(receiptState(RECEIPTS[0]), 'short');
  assert.equal(receiptState(RECEIPTS[1]), 'matched');
  assert.equal(receiptState({ lines: [{ ordered: 1, received: 2 }] }), 'over');
});

test('order explosion: bundles become component picks plus one gift box each', () => {
  const ex = explodeOrder(ORDERS.find((o) => o.id === 'ORD-DEMO-003'));
  assert.equal(ex.picks['YLS-WSH-250'], 7);
  assert.equal(ex.giftBoxes['PKG-GFT-M'], 1);
  assert.equal(ex.units, 9);
  const cmp = explodeOrder({ items: [{ sku: 'YLS-RIT-CMP', qty: 2 }] });
  assert.equal(Object.keys(cmp.picks).length, 6);
  assert.equal(cmp.giftBoxes['PKG-GFT-L'], 2);
});

test('shipping subsidy and item names', () => {
  assert.equal(shippingSubsidyBudget(10_000_000, 0.04), 400000);
  assert.equal(shippingSubsidyBudget(-5, 0.04), 0);
  assert.equal(itemName('PKG-GFT-L'), 'Gift box — large (Complete Ritual)');
  assert.equal(itemName('YLS-MST-030'), 'Body Mist');
});

/**
 * ESSENCE Batch 2 — pure, deterministic operations maths (no I/O, no side effects).
 * Pricing, HPP and stock rules live here so the UI and the AI mock explain the same numbers.
 * Unit-tested in tests/unit/operations.test.js.
 */
import { DEMO_TODAY, INDIVIDUAL_BOX_COST, LOTS, OPS_BUNDLES, OPS_SINGLES, findOpsProduct } from './operations.js';

/** Total HPP for a single SKU = base HPP + one individual box. */
export const unitHpp = (product, boxCost = INDIVIDUAL_BOX_COST) => product.baseHpp + boxCost;

export function margin(price, hpp) {
  const gross = price - hpp;
  return { gross, ratio: price > 0 ? gross / price : 0 };
}

/**
 * Bundle HPP = Σ qty × (component base HPP + individual box) + ONE gift box.
 * Components are referenced by SKU, never copied, so stock and HPP are not double counted.
 */
export function bundleCost(bundle, { boxCost = INDIVIDUAL_BOX_COST, find = findOpsProduct } = {}) {
  const lines = Object.entries(bundle.bom).filter(([, qty]) => qty > 0).map(([sku, qty]) => {
    const p = find(sku);
    if (!p || p.baseHpp == null) throw new Error(`Unknown component SKU ${sku}`);
    return { sku, name: p.name, qty, baseHpp: p.baseHpp * qty, box: boxCost * qty, total: (p.baseHpp + boxCost) * qty, retail: p.retail * qty };
  });
  const components = lines.reduce((a, l) => a + l.total, 0);
  const total = components + (bundle.giftBox ?? 0);
  const retailSum = lines.reduce((a, l) => a + l.retail, 0);
  return { lines, components, giftBox: bundle.giftBox ?? 0, total, retailSum, savings: retailSum - bundle.retail, ...margin(bundle.retail, total) };
}

/** HPP for any sellable SKU (single or bundle). */
export const productHpp = (p) => (p.bom ? bundleCost(p).total : unitHpp(p));

/** Price simulator: promotional discount, then channel/partner discount. */
export function simulatePrice({ retail, hpp, discountPct = 0, channelPct = 0 }) {
  const price = retail * (1 - discountPct / 100) * (1 - channelPct / 100);
  return { price, ...margin(price, hpp) };
}

/** Retail price needed to reach a target gross margin ratio on a given HPP. */
export const priceForMargin = (hpp, targetRatio) => (targetRatio >= 1 ? Infinity : hpp / (1 - targetRatio));

export const available = (lot) => lot.onHand - lot.reserved;

/** Aggregate stock per SKU, optionally for one warehouse ('ALL' = every warehouse). */
export function stockBySku(lots = LOTS, wh = 'ALL') {
  const out = {};
  for (const l of lots) {
    if (wh !== 'ALL' && l.wh !== wh) continue;
    const s = (out[l.sku] ||= { onHand: 0, reserved: 0, available: 0, lots: [] });
    s.onHand += l.onHand;
    s.reserved += l.reserved;
    s.available += available(l);
    s.lots.push(l);
  }
  return out;
}

export const availableMap = (lots = LOTS, wh = 'ALL') =>
  Object.fromEntries(Object.entries(stockBySku(lots, wh)).map(([k, v]) => [k, v.available]));

/** How many complete bundles can be assembled from available component stock. */
export function bundleBuildable(bundle, availableBySku) {
  const parts = Object.entries(bundle.bom).filter(([, q]) => q > 0);
  if (!parts.length) return 0;
  return Math.min(...parts.map(([sku, qty]) => Math.floor((availableBySku[sku] || 0) / qty)));
}

export function daysUntil(dateStr, today = DEMO_TODAY) {
  return Math.round((Date.parse(dateStr) - Date.parse(today)) / 86400000);
}

/** Expiry band for FEFO chips: expired, ≤90 days critical, ≤180 days warning. */
export function expiryBand(dateStr, today = DEMO_TODAY) {
  const d = daysUntil(dateStr, today);
  if (d < 0) return 'expired';
  if (d <= 90) return 'critical';
  if (d <= 180) return 'warning';
  return 'ok';
}

/** First-Expiry-First-Out ordering of lots. */
export const fefo = (lots) => [...lots].sort((a, b) => a.expiry.localeCompare(b.expiry) || a.lot.localeCompare(b.lot));

export function stockStatus(availableQty, reorderPoint) {
  if (availableQty <= 0) return 'out';
  if (availableQty <= reorderPoint) return 'low';
  return 'ok';
}

/**
 * Deterministic reorder rule (the AI only explains it):
 * target = 2 × reorder point; suggest max(0, target − available), rounded up to 10 units.
 */
export function reorderSuggestions(products = OPS_SINGLES, lots = LOTS) {
  const s = stockBySku(lots);
  return products.map((p) => {
    const avail = s[p.sku]?.available ?? 0;
    const qty = Math.ceil(Math.max(0, p.reorderPoint * 2 - avail) / 10) * 10;
    return { sku: p.sku, name: p.name, available: avail, reorderPoint: p.reorderPoint, qty, cost: qty * p.baseHpp, status: stockStatus(avail, p.reorderPoint) };
  }).filter((r) => r.status !== 'ok');
}

export const poTotal = (po) => po.lines.reduce((a, l) => a + l.qty * l.unitCost, 0);

/** Receiving variance per line: received − ordered (negative = short shipment). */
export const receiptVariance = (rcv) => rcv.lines.map((l) => ({ ...l, variance: l.received - l.ordered }));

/** Summarise a receipt: fully matched, short (partial) or over-delivered. */
export function receiptState(rcv) {
  const v = receiptVariance(rcv);
  if (v.some((l) => l.variance > 0)) return 'over';
  if (v.some((l) => l.variance < 0)) return 'short';
  return 'matched';
}

/** Picking list: explodes bundles into component SKUs plus one gift box per bundle. */
export function explodeOrder(order, bundles = OPS_BUNDLES) {
  const picks = {};
  const giftBoxes = {};
  for (const it of order.items) {
    const b = bundles.find((x) => x.sku === it.sku);
    if (b) {
      giftBoxes[b.giftBoxSku] = (giftBoxes[b.giftBoxSku] || 0) + it.qty;
      for (const [sku, q] of Object.entries(b.bom)) picks[sku] = (picks[sku] || 0) + q * it.qty;
    } else {
      picks[it.sku] = (picks[it.sku] || 0) + it.qty;
    }
  }
  return { picks, giftBoxes, units: Object.values(picks).reduce((a, b) => a + b, 0) };
}

export const shippingSubsidyBudget = (netSales, rate) => Math.max(0, netSales) * rate;

/** Stock opname variance: counted − system, per line. */
export const opnameVariance = (system, counted) => counted - system;

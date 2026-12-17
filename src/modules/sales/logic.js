/**
 * ESSENCE Batch 3 (F06–F09) — pure sales & partner logic. DEMO ONLY.
 *
 * Single sources: SKUs come from data/catalog.js and partner tiers from data/partners.js (Batch 1);
 * BOM and stock come from data/operations.js + operations-calc.js (Batch 2). Nothing here saves an order, moves stock, takes a payment or settles a commission.
 *
 * Wholesale discount (stock-holding tiers) and dropship commission are different things and
 * are never combined on the same transaction (NB-JE-OS-B3-001).
 */
import { findProduct } from '../../data/catalog.js';
import { OPS_SINGLES, OPS_BUNDLES } from '../../data/operations.js';
import { bundleBuildable, explodeOrder } from '../../data/operations-calc.js';
import { TIERS, findTier } from '../../data/partners.js';

export const QUALIFICATION_WINDOW_DAYS = 30;
export const MAX_QTY = 999;
export const MAX_RETAIL_PROMO = 0.5;

export const isCommissionTier = (tier) => tier?.kind === 'commission';
export const stockTiers = () => TIERS.filter((t) => t.kind === 'discount');
export const tiersForPortal = (portalId) => TIERS.filter((t) => t.portal === portalId);

export function benefitLabel(tier) {
  const p = `${Math.round(tier.rate * 100)}%`;
  return isCommissionTier(tier) ? `${p} commission` : `${p} wholesale discount`;
}

export function sanitizeQty(q) {
  const n = Math.floor(Number(q));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_QTY);
}

/** Unit price the buyer pays. Dropship sells at retail (it earns commission, not a discount). */
export function unitPriceFor(retail, tier) {
  if (!tier || isCommissionTier(tier)) return retail;
  return Math.round(retail * (1 - tier.rate));
}

/**
 * Draft order summary for any channel. Never persisted.
 * @param {{sku:string, qty:number}[]} lines
 * @param {object|null} tier  null = Jaens-owned retail channel
 * @param {{promoRate?: number}} opts promo applies to retail only (no stacking with partner pricing)
 */
export function draftOrder(lines, tier = null, { promoRate = 0 } = {}) {
  const items = lines
    .map((l) => ({ l, p: findProduct(l.sku) }))
    .filter(({ p }) => p)
    .map(({ l, p }) => {
      const qty = sanitizeQty(l.qty);
      const unit = unitPriceFor(p.price, tier);
      return { sku: p.sku, name: p.name, type: p.type, qty, retailUnit: p.price, unit, retailTotal: p.price * qty, lineTotal: unit * qty };
    });
  const retailTotal = items.reduce((a, i) => a + i.retailTotal, 0);
  const subtotal = items.reduce((a, i) => a + i.lineTotal, 0);
  const commission = isCommissionTier(tier);
  const wholesale = !!tier && !commission;
  const promo = tier ? 0 : Math.max(0, Math.min(MAX_RETAIL_PROMO, Number(promoRate) || 0));
  const promoAmount = Math.round(subtotal * promo);
  return {
    channel: !tier ? 'retail' : commission ? 'dropship' : 'wholesale',
    tierId: tier?.id ?? null,
    items,
    units: items.reduce((a, i) => a + i.qty, 0),
    retailTotal,
    subtotal,
    wholesaleDiscount: wholesale ? retailTotal - subtotal : 0,
    promoRate: promo,
    promoAmount,
    total: subtotal - promoAmount,
    commissionAccrued: commission ? Math.round(retailTotal * tier.rate) : 0,
  };
}

/**
 * Jaens net revenue vs. retail GMV for a draft. For retail, Jaens keeps the full payable.
 * For wholesale, Jaens books the discounted invoice. For dropship, the customer pays retail
 * to Jaens and a commission liability accrues (shipping, fees and COGS excluded).
 */
export function revenueView(draft) {
  const gmv = draft.channel === 'wholesale' ? draft.retailTotal : draft.total;
  const net = draft.channel === 'dropship' ? draft.total - draft.commissionAccrued : draft.total;
  return { gmv, net, commissionLiability: draft.commissionAccrued };
}

/** Partner resale margin when a stock-holding partner sells at `resalePrice`. */
export function simulateMargin({ retail, tier, resalePrice, qty }) {
  const q = sanitizeQty(qty);
  if (isCommissionTier(tier)) {
    const per = Math.round(retail * tier.rate);
    return { kind: 'commission', perUnit: per, total: per * q, capital: 0, marginRate: tier.rate };
  }
  const cost = unitPriceFor(retail, tier);
  const sell = Number(resalePrice) > 0 ? Math.round(Number(resalePrice)) : retail;
  const per = sell - cost;
  return { kind: 'margin', unitCost: cost, sellPrice: sell, perUnit: per, total: per * q, capital: cost * q, marginRate: sell ? per / sell : 0, aboveRetail: sell > retail };
}

/**
 * Highest stock-holding tier reached by a single purchase or by the cumulative total within
 * the 30-day window. Upgrades apply to future orders only (no retroactive pricing).
 */
export function qualifyingTier(purchasesInWindow) {
  const list = purchasesInWindow.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const total = list.reduce((a, b) => a + b, 0);
  return [...stockTiers()].sort((a, b) => b.minPurchase - a.minPurchase).find((t) => total >= t.minPurchase) ?? null;
}

/** Progress from the current tier toward the next stock-holding tier. */
export function nextTierProgress(currentTierId, cumulative) {
  const asc = [...stockTiers()].sort((a, b) => a.minPurchase - b.minPurchase);
  const idx = asc.findIndex((t) => t.id === currentTierId);
  const next = asc[idx + 1];
  if (!next) return { next: null, remaining: 0, ratio: 1 };
  return { next, remaining: Math.max(0, next.minPurchase - cumulative), ratio: Math.min(1, cumulative / next.minPurchase) };
}

/* ---------------- Stock (bundles draw from component stock via the Batch 2 BOM) ---------------- */

/**
 * Sellable quantity per SKU from available component stock. Singles use their own stock; a bundle
 * holds no stock and is limited by its BOM (Batch 2 `bundleBuildable`), so inventory is never duplicated.
 * @param {Record<string, number>} availableBySingle e.g. Batch 2 `availableMap(LOTS, 'WH-UBD')`
 */
export function sellableBySku(availableBySingle) {
  const out = {};
  for (const p of OPS_SINGLES) out[p.sku] = availableBySingle[p.sku] ?? 0;
  for (const b of OPS_BUNDLES) out[b.sku] = bundleBuildable(b, availableBySingle);
  return out;
}

/** Component units a draft would need (bundles exploded with the Batch 2 BOM). Read-only preview. */
export function componentDemand(lines) {
  const items = lines.filter((l) => findProduct(l.sku)).map((l) => ({ sku: l.sku, qty: sanitizeQty(l.qty) }));
  return explodeOrder({ items }).picks;
}

export function stockShortfalls(lines, availableBySingle) {
  return Object.entries(componentDemand(lines))
    .filter(([sku, n]) => n > (availableBySingle[sku] ?? 0))
    .map(([sku, n]) => ({ sku, need: n, have: availableBySingle[sku] ?? 0 }));
}

/** Recommended reorder for a partner: cover `days` of average daily sales, rounded up to packs of 6. */
export function reorderSuggestion({ onHand, dailySales, days = 30, pack = 6 }) {
  const target = Math.ceil(dailySales * days);
  const gap = Math.max(0, target - onHand);
  return { target, qty: gap ? Math.ceil(gap / pack) * pack : 0, daysOfCover: dailySales ? Math.floor(onHand / dailySales) : Infinity };
}

/* ---------------- Orders, attribution and commission ---------------- */

export const ORDER_FLOW = ['draft', 'submitted', 'confirmed', 'paid', 'allocated', 'packed', 'shipped', 'delivered'];
export const ORDER_EXITS = ['returned', 'refunded', 'cancelled'];
export const STATE_LABEL = {
  draft: 'Draft', submitted: 'Submitted', confirmed: 'Confirmed', paid: 'Paid', allocated: 'Stock allocated', packed: 'Packed',
  shipped: 'Shipped', delivered: 'Delivered', returned: 'Returned', refunded: 'Refunded', cancelled: 'Cancelled',
};

export function timelineFor(state) {
  if (ORDER_EXITS.includes(state)) return [...ORDER_FLOW.map((s) => ({ state: s, status: 'skipped' })), { state, status: 'current' }];
  const at = ORDER_FLOW.indexOf(state);
  return ORDER_FLOW.map((s, i) => ({ state: s, status: i < at ? 'done' : i === at ? 'current' : 'todo' }));
}

/**
 * Exactly one attribution source per order (proposed priority: referral code > link click).
 * A stock-holding partner's own wholesale purchase never earns referral commission (no stacking).
 */
export function resolveAttribution({ referralCode = '', linkRef = '', buyerTierId = null } = {}) {
  const buyer = buyerTierId ? findTier(buyerTierId) : null;
  if (buyer && !isCommissionTier(buyer)) return { source: null, via: null, reason: 'Wholesale purchase by a stock partner: no referral commission (no stacking).' };
  const code = String(referralCode).trim().toUpperCase();
  if (code) return { source: code, via: 'code', reason: 'Referral code entered at order capture. Any link click is ignored.' };
  if (linkRef) return { source: String(linkRef), via: 'link', reason: 'Referral link click within the attribution window.' };
  return { source: null, via: null, reason: 'No eligible referral source: no commission.' };
}

/** Commission lifecycle: accrues on an order, becomes eligible after delivery + return window, paid only after approval. */
export function commissionStatus(o) {
  if (ORDER_EXITS.includes(o.state)) return 'void';
  if (o.paidOut) return 'paid';
  if (o.state === 'delivered' && o.returnWindowClosed) return 'eligible';
  return 'pending';
}

export function walletSummary(entries) {
  const sum = (s) => entries.filter((e) => commissionStatus(e) === s).reduce((a, e) => a + e.commission, 0);
  const pending = sum('pending'); const eligible = sum('eligible'); const paid = sum('paid');
  return { pending, eligible, paid, void: sum('void'), earned: pending + eligible + paid };
}

/** Quarterly target pace: compares progress with time elapsed. */
export function targetPace({ achieved, target, dayOfQuarter, daysInQuarter = 90 }) {
  const ratio = target ? achieved / target : 0;
  const expected = dayOfQuarter / daysInQuarter;
  const projected = dayOfQuarter ? Math.round((achieved / dayOfQuarter) * daysInQuarter) : 0;
  return { ratio, expected, projected, onTrack: ratio >= expected, gap: Math.max(0, target - achieved) };
}

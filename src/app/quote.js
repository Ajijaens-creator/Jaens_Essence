/**
 * Draft price preview for role demo forms. Pure and deterministic; nothing is saved.
 * Rule from NB: one attribution path per order, and partner discount, dropship commission and
 * retail promotions are never stacked.
 */
import { findProduct } from '../data/catalog.js';
import { findTier, partnerPrice } from '../data/partners.js';

export const DEMO_PROMO = { code: 'DEMO10', rate: 0.1 };

export function sanitizeQty(q) {
  const n = Math.floor(Number(q));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 999) : null;
}

/**
 * @param {{ tierId?: string|null, sku: string, qty: number|string, promo?: string }} input
 */
export function quote({ tierId = null, sku, qty, promo = '' }) {
  const product = findProduct(sku);
  const q = sanitizeQty(qty);
  if (!product || !q) return null;
  const tier = tierId ? findTier(tierId) : null;
  const code = String(promo).trim().toUpperCase();
  const warnings = [];
  const retailTotal = product.price * q;
  let unit = product.price; let discount = 0; let promoAmount = 0; let commission = 0; let attribution;

  if (tier && tier.kind === 'discount') {
    unit = partnerPrice(product.price, tier).price;
    discount = retailTotal - unit * q;
    attribution = 'Partner wholesale order — no referral commission';
    if (code) warnings.push('Promo code ignored: your partner discount already applies (no stacking).');
  } else if (tier && tier.kind === 'commission') {
    commission = partnerPrice(product.price, tier).earn * q;
    attribution = 'Referral: your own link (single attribution path)';
    if (code) warnings.push('Promo code ignored: dropship commission is never combined with a promotion.');
  } else {
    attribution = 'Direct sale — no partner attribution';
    if (code === DEMO_PROMO.code) promoAmount = Math.round(retailTotal * DEMO_PROMO.rate);
    else if (code) warnings.push(`Unknown promo code. This demo only knows ${DEMO_PROMO.code}.`);
  }
  const payable = unit * q - promoAmount;
  return { product, qty: q, unit, retailTotal, discount, promoAmount, commission, payable, attribution, warnings, tier };
}

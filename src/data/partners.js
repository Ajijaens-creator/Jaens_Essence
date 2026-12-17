/**
 * Partner structure (NB-JE-OS-B1-001). Minimum initial purchase may be cumulative within 30 days;
 * tier evaluation is quarterly. Wholesale discount and dropship commission never stack on one transaction.
 */
export const TIERS = [
  { id: 'dist-utama', name: 'Distributor Utama', minPurchase: 50_000_000, rate: 0.4, kind: 'discount', portal: 'distributor' },
  { id: 'dist-berkembang', name: 'Distributor Berkembang', minPurchase: 30_000_000, rate: 0.35, kind: 'discount', portal: 'distributor' },
  { id: 'agen-1', name: 'Agen 1', minPurchase: 10_000_000, rate: 0.3, kind: 'discount', portal: 'agent' },
  { id: 'agen-2', name: 'Agen 2', minPurchase: 5_000_000, rate: 0.25, kind: 'discount', portal: 'agent' },
  { id: 'reseller-stok', name: 'Reseller Stok', minPurchase: 2_000_000, rate: 0.2, kind: 'discount', portal: 'agent', proposed: true },
  { id: 'dropship', name: 'Dropship', minPurchase: 0, rate: 0.15, kind: 'commission', portal: 'dropship' },
];

export const PARTNER_RULES = [
  'Initial purchase can be cumulative within 30 days.',
  'Tier evaluation is quarterly.',
  'Wholesale discounts and dropship commissions are never stacked on the same transaction.',
  'Reseller Stok tier is a proposal pending Owner approval.',
];

export const findTier = (id) => TIERS.find((t) => t.id === id);

/** Partner unit price for a discount tier, or the commission earned for the dropship tier. */
export function partnerPrice(retail, tier) {
  if (tier.kind === 'commission') return { price: retail, earn: Math.round(retail * tier.rate) };
  const price = Math.round(retail * (1 - tier.rate));
  return { price, earn: retail - price };
}

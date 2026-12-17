/**
 * Your Love Scent — demo SKU catalog (NB-JE-OS-B1-001).
 * Prices are planning inputs in IDR, NOT an approved external launch price list.
 */
export const SINGLES = [
  { sku: 'YLS-LOT-100', name: 'Body Lotion', size: '100 ml', type: 'single', price: 160000 },
  { sku: 'YLS-SCR-100', name: 'Body Scrub', size: '100 g', type: 'single', price: 140000 },
  { sku: 'YLS-MST-030', name: 'Body Mist', size: '30 ml', type: 'single', price: 145000 },
  { sku: 'YLS-WSH-250', name: 'Body Wash', size: '250 ml', type: 'single', price: 145000 },
  { sku: 'YLS-SHP-250', name: 'Shampoo', size: '250 ml', type: 'single', price: 160000 },
  { sku: 'YLS-CND-250', name: 'Conditioner', size: '250 ml', type: 'single', price: 160000 },
];

/**
 * Bundle composition is an ASSUMPTION for the demo (NB only states the item count).
 * Complete Ritual = all six singles; the two 3-item rituals are a plausible split.
 */
export const BUNDLES = [
  { sku: 'YLS-RIT-CMP', name: 'Complete Ritual', size: '6 products', type: 'bundle', price: 799000,
    components: ['YLS-LOT-100', 'YLS-SCR-100', 'YLS-MST-030', 'YLS-WSH-250', 'YLS-SHP-250', 'YLS-CND-250'] },
  { sku: 'YLS-RIT-SHW', name: 'Shower Ritual', size: '3 products', type: 'bundle', price: 399000,
    components: ['YLS-WSH-250', 'YLS-SHP-250', 'YLS-CND-250'] },
  { sku: 'YLS-RIT-SKN', name: 'Skin & Scent Ritual', size: '3 products', type: 'bundle', price: 349000,
    components: ['YLS-LOT-100', 'YLS-SCR-100', 'YLS-MST-030'] },
];

export const PRODUCTS = [...SINGLES, ...BUNDLES];

export const findProduct = (sku) => PRODUCTS.find((p) => p.sku === sku);

/** Sum of single-item retail prices for a bundle, and the saving vs. buying separately. */
export function bundleValue(bundle) {
  const separate = bundle.components.reduce((sum, sku) => sum + (findProduct(sku)?.price ?? 0), 0);
  return { separate, saving: separate - bundle.price, savingPct: separate ? (separate - bundle.price) / separate : 0 };
}

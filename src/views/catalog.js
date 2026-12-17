import { PRODUCTS } from '../data/catalog.js';
import { findTier, partnerPrice } from '../data/partners.js';
import { money, pct } from '../data/format.js';
import { demoBanner, metricCard, pageFooter } from '../ui/components.js';
import { filterableTable } from '../ui/datatable.js';
import { pageHead } from './shared.js';

export function catalog({ portal, module }) {
  const tier = module.price === 'retail' ? null : findTier(module.price);
  const columns = [
    { key: 'name', label: 'Product' }, { key: 'sku', label: 'SKU' }, { key: 'size', label: 'Size' },
    { key: 'retail', label: 'Retail (plan)', num: true },
    ...(tier ? [{ key: 'yours', label: tier.kind === 'commission' ? 'You sell at' : `Your price (−${pct(tier.rate)})`, num: true }, { key: 'earn', label: tier.kind === 'commission' ? `Commission (${pct(tier.rate)})` : 'Margin / unit', num: true }] : []),
    { key: 'status', label: 'Type' },
  ];
  const rows = PRODUCTS.map((p) => {
    const pp = tier ? partnerPrice(p.price, tier) : null;
    return { name: p.name, sku: p.sku, size: p.size, retail: money(p.price), yours: pp ? money(pp.price) : '', earn: pp ? money(pp.earn) : '', status: { label: p.type === 'bundle' ? 'Ritual bundle' : 'Single', tone: p.type === 'bundle' ? 'gold' : 'neutral' } };
  });
  const dt = filterableTable({ columns, rows, caption: `${module.name} — Your Love Scent (demo prices)` });
  const avg = Math.round(PRODUCTS.reduce((s, p) => s + p.price, 0) / PRODUCTS.length);
  return {
    html: `${pageHead({ portal, module, newLabel: tier ? 'Add to order' : 'New SKU', description: tier ? `Your Love Scent catalog priced for the ${tier.name} tier. Prices are planning inputs, not an approved external launch price list.` : 'Product master for the Your Love Scent line: 6 singles and 3 ritual bundles. Prices are planning inputs, not an approved launch price list.' })}
      ${demoBanner(tier?.kind === 'commission' ? 'Commission is earned per completed order and is never stacked with a wholesale discount.' : undefined)}
      <section class="section grid grid--4" aria-label="Catalog summary">
        ${metricCard({ label: 'SKUs', value: '9', note: '6 singles · 3 rituals' })}
        ${metricCard({ label: 'Average retail', value: money(avg), note: 'Planning price' })}
        ${metricCard({ label: tier ? 'Your rate' : 'Product line', value: tier ? pct(tier.rate) : 'Your Love Scent', note: tier ? (tier.kind === 'commission' ? 'Commission' : 'Wholesale discount') : 'Initial line' })}
        ${metricCard({ label: 'Price status', value: 'Draft', note: 'Owner approval pending' })}
      </section>
      <section class="section card" aria-labelledby="tbl-title"><div class="card__head"><h2 class="card__title" id="tbl-title">Product catalog</h2></div>${dt.render()}</section>
      ${pageFooter()}`,
    mount: (root) => dt.mount(root),
  };
}

import { BUNDLES, bundleValue, findProduct } from '../data/catalog.js';
import { dataset } from '../data/demo.js';
import { money, pct } from '../data/format.js';
import { esc } from '../ui/dom.js';
import { demoBanner, pageFooter, pill } from '../ui/components.js';
import { filterableTable } from '../ui/datatable.js';
import { pageHead } from './shared.js';

export function bundles({ portal, module }) {
  const bom = dataset('bom');
  const dt = filterableTable({ columns: bom.columns, rows: bom.rows, caption: 'Bill of materials — illustrative' });
  return {
    html: `${pageHead({ portal, module, newLabel: 'New bundle' })}
      ${demoBanner('Bundle composition is an assumption for the demo (the business baseline only states item counts). Please confirm before Batch 2.')}
      <section class="section grid grid--3" aria-label="Ritual bundles">
        ${BUNDLES.map((b) => { const v = bundleValue(b); return `<article class="card">
          <div class="card__head"><div><div class="eyebrow">${esc(b.sku)}</div><h2 class="card__title">${esc(b.name)}</h2></div>${pill(b.size, 'gold')}</div>
          <ul class="list">${b.components.map((sku) => { const p = findProduct(sku); return `<li class="list__row"><span class="list__title">${esc(p.name)}</span><span class="small">${money(p.price)}</span></li>`; }).join('')}</ul>
          <div class="row row--between" style="margin-top:12px"><span class="small">Separately ${money(v.separate)}</span><strong>${money(b.price)}</strong></div>
          <p class="caption" style="margin-top:4px">Customer saves ${money(v.saving)} (${pct(v.savingPct)})</p>
        </article>`; }).join('')}
      </section>
      <section class="section card" aria-labelledby="tbl-title"><div class="card__head"><h2 class="card__title" id="tbl-title">Bill of materials</h2></div>${dt.render()}</section>
      ${pageFooter()}`,
    mount: (root) => dt.mount(root),
  };
}

import { dataset } from '../data/demo.js';
import { demoBanner, metricCard, pageFooter } from '../ui/components.js';
import { filterableTable } from '../ui/datatable.js';
import { pageHead } from './shared.js';

const NEW_LABELS = { orders: 'New order', purchases: 'New purchase order', customers: 'Add customer', campaigns: 'New campaign', referrals: 'New link', payouts: 'Request payout', commissions: 'Request payout', reports: 'New report', stock: 'Adjust stock', shipments: 'Create shipment', payments: 'Record payment', ledger: 'Add account', pos: 'New sale', targets: 'Set target', marketing: 'Connect channel' };

export function records({ portal, module }) {
  const ds = dataset(module.dataset, { ...(module.ctx ?? {}), seed: `${portal.id}/${module.id}` });
  const tones = ds.rows.reduce((acc, r) => { const t = r.status?.tone ?? 'neutral'; acc[t] = (acc[t] ?? 0) + 1; return acc; }, {});
  const dt = filterableTable({ columns: ds.columns, rows: ds.rows, caption: `${ds.title} — demo data` });
  return {
    html: `${pageHead({ portal, module, newLabel: NEW_LABELS[module.dataset] ?? 'New record' })}
      ${demoBanner()}
      <section class="section grid grid--4" aria-label="Summary">
        ${metricCard({ label: 'Total records', value: String(ds.rows.length), note: 'Sample rows' })}
        ${metricCard({ label: 'Healthy / complete', value: String((tones.success ?? 0) + (tones.gold ?? 0)), note: 'By sample status' })}
        ${metricCard({ label: 'Needs attention', value: String(tones.warn ?? 0), note: 'By sample status' })}
        ${metricCard({ label: 'Last sync', value: 'Not connected', note: 'No backend in Batch 1', demo: false })}
      </section>
      <section class="section card" aria-labelledby="tbl-title">
        <div class="card__head"><h2 class="card__title" id="tbl-title">${ds.title}</h2></div>
        ${dt.render()}
      </section>
      ${pageFooter()}`,
    mount: (root) => dt.mount(root),
  };
}

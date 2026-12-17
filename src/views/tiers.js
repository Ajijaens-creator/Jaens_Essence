import { PARTNER_RULES, TIERS } from '../data/partners.js';
import { money, pct } from '../data/format.js';
import { esc } from '../ui/dom.js';
import { demoBanner, metricCard, pageFooter, table } from '../ui/components.js';
import { barChart } from '../ui/chart.js';
import { pageHead } from './shared.js';

export function tiers({ portal, module }) {
  const rows = TIERS.map((t) => ({
    name: t.name, min: t.minPurchase ? money(t.minPurchase) : 'Rp0', rate: pct(t.rate), kind: t.kind === 'commission' ? 'Commission' : 'Wholesale discount',
    portal: { distributor: 'Distributor', agent: 'Agent & Seller', dropship: 'Dropship Seller' }[t.portal],
    status: t.proposed ? { label: 'Proposed', tone: 'warn' } : { label: 'Baseline', tone: 'success' },
  }));
  return `${pageHead({ portal, module, newLabel: 'Invite partner', description: 'Partner structure from the Batch 1 business baseline. Partner performance figures are not connected yet; the tier table is the planning reference.' })}
    ${demoBanner('Tier thresholds and rates are planning inputs awaiting Owner approval. Partner names and performance are not real.')}
    <section class="section grid grid--4" aria-label="Tier summary">
      ${metricCard({ label: 'Tiers', value: String(TIERS.length), note: '1 proposed' })}
      ${metricCard({ label: 'Top discount', value: '40%', note: 'Distributor Utama' })}
      ${metricCard({ label: 'Dropship commission', value: '15%', note: 'No minimum purchase' })}
      ${metricCard({ label: 'Evaluation', value: 'Quarterly', note: 'Cumulative 30-day entry' })}
    </section>
    <div class="section grid grid--split">
      <section class="card" aria-labelledby="tier-tbl">
        <div class="card__head"><h2 class="card__title" id="tier-tbl">Partner tiers</h2></div>
        ${table({ caption: 'Partner tier structure (planning inputs)', columns: [{ key: 'name', label: 'Tier' }, { key: 'portal', label: 'Portal' }, { key: 'min', label: 'Min. initial purchase', num: true }, { key: 'rate', label: 'Rate', num: true }, { key: 'kind', label: 'Type' }, { key: 'status', label: 'Status' }], rows })}
      </section>
      <section class="card" aria-labelledby="rules">
        <div class="card__head"><h2 class="card__title" id="rules">Rules</h2></div>
        ${barChart({ labels: TIERS.map((t) => t.name.replace('Distributor ', 'Dist. ')), values: TIERS.map((t) => Math.round(t.rate * 100)), unit: '%', title: 'Discount or commission rate by tier (%)', height: 200 })}
        <ul class="list" style="margin-top:12px">${PARTNER_RULES.map((r) => `<li class="list__row"><span class="small">${esc(r)}</span></li>`).join('')}</ul>
      </section>
    </div>
    ${pageFooter()}`;
}

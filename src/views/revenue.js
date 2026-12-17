import { COST_ASSUMPTIONS, MONTHLY_PLAN_MILLIONS, MONTHS, REVENUE_TARGET_2027, costOf } from '../data/plan.js';
import { money, moneyShort, pct } from '../data/format.js';
import { demoBanner, demoPill, metricCard, pageFooter, table } from '../ui/components.js';
import { barChart } from '../ui/chart.js';
import { pageHead } from './shared.js';

export function revenue({ portal, module }) {
  const totalPct = COST_ASSUMPTIONS.reduce((s, c) => s + c.pct, 0);
  const quarters = [0, 1, 2, 3].map((q) => MONTHLY_PLAN_MILLIONS.slice(q * 3, q * 3 + 3).reduce((a, b) => a + b, 0));
  const costRows = [
    ...COST_ASSUMPTIONS.map((c) => ({ label: c.label, pct: pct(c.pct), amount: money(costOf(c.pct)), status: { label: 'Assumption', tone: 'warn' } })),
    { label: 'Total planned costs', pct: pct(totalPct), amount: money(costOf(totalPct)), status: { label: 'Sum', tone: 'neutral' } },
  ];
  return `${pageHead({ portal, module, newLabel: 'New scenario', description: '2027 Your Love Scent planning scenario. Figures are assumptions for testing, not verified financial actuals.' })}
    ${demoBanner('This screen shows a planning scenario. No accounting, bank or sales data is connected.')}
    <section class="section grid grid--4" aria-label="Plan summary">
      ${metricCard({ label: 'Net revenue target 2027', value: moneyShort(REVENUE_TARGET_2027), note: 'Testing scenario' })}
      ${metricCard({ label: 'Planned cost ratio', value: pct(totalPct), note: 'Of net revenue' })}
      ${metricCard({ label: 'Strongest quarter', value: `Q4 · Rp${quarters[3]} jt`, note: 'Illustrative phasing' })}
      ${metricCard({ label: 'Actuals', value: 'Not connected', note: 'Arrives in a later batch', demo: false })}
    </section>
    <div class="section grid grid--split">
      <section class="card" aria-labelledby="chart-title">
        <div class="card__head"><div><div class="eyebrow">Illustrative data</div><h2 class="card__title" id="chart-title">Monthly plan (IDR juta)</h2></div>${demoPill('PLANNING SCENARIO')}</div>
        ${barChart({ labels: MONTHS, values: MONTHLY_PLAN_MILLIONS, unit: ' jt', title: '2027 monthly net revenue plan, IDR millions (demo)', highlightLast: true })}
        <div class="legend"><span><i style="background:#bd7586"></i>Monthly plan</span><span><i style="background:#b58a55"></i>Peak month</span></div>
      </section>
      <section class="card" aria-labelledby="cost-title">
        <div class="card__head"><h2 class="card__title" id="cost-title">Cost assumptions</h2></div>
        ${table({ caption: 'Planning cost assumptions as % of net revenue', columns: [{ key: 'label', label: 'Cost line' }, { key: 'pct', label: '% revenue', num: true }, { key: 'amount', label: 'Planned', num: true }, { key: 'status', label: 'Status' }], rows: costRows })}
        <p class="caption" style="margin-top:12px">COGS, marketing and taxes are not yet modelled. Profit cannot be shown until actuals are connected.</p>
      </section>
    </div>
    ${pageFooter()}`;
}

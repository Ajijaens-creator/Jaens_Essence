// F13 Executive Command Center. Every KPI shows period, unit, source and status; scenarios never look like actuals.
import { money, moneyShort } from '../../../data/format.js';
import { hrefFor } from '../../../app/router.js';
import { PRODUCTS } from '../../../data/catalog.js';
import { findOpsProduct } from '../../../data/operations.js';
import { productHpp } from '../../../data/operations-calc.js';
import { TIERS } from '../../../data/partners.js';
import { barChart } from '../../../ui/chart.js';
import { annualTarget, quarterTargets, cumulativeTargets, NET_REVENUE_TARGET_2027_MIO, MONTHS, MIO } from '../logic/finance.js';
import { SCENARIOS, scenarioSeries, splitByMix, freshness, filterAlerts } from '../logic/executive.js';
import { CHANNEL_MIX, ALERTS, SOURCES, DEMO_AS_OF } from '../data/mock.js';
import { CHANNEL_REPORT } from '../../sales/fixtures.js';
import { esc, icon, pill, toast, kpi, head, guardrail, footer, htmlTable, card, select, statusPill, missing, lockedButton, wireLocked, groupedBars, donut } from './ui.js';

const page = (ctx, opts, body, mount) => ({ html: `${head(ctx, opts)}${body}${footer()}`, mount: (root) => { wireLocked(root); mount?.(root); } });
const sevTone = { high: 'warn', medium: 'gold', low: 'neutral' };
const alertList = (list) => `<ul class="list">${list.map((a) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(a.title)}</div><div class="list__meta">${esc(a.body)} · ${esc(a.module)}</div></div>${pill(a.severity, sevTone[a.severity])}</li>`).join('')}</ul>`;

function overview(ctx) {
  const q = quarterTargets();
  const tiles = ctx.module.pages.slice(1).map((pg) => `<a class="tile" href="${hrefFor(ctx.portal.id, ctx.module.id, pg.id)}"><span class="tile__icon">${icon(pg.icon)}</span><strong>${esc(pg.name)}</strong><span class="tile__more">Open →</span></a>`).join('');
  return page(ctx, { description: 'One view of targets, scenarios, alerts and source freshness for the Owner. Scenario and planning figures are never shown as actual results.' }, `
    ${guardrail('No live sources are connected. Every figure is a target, scenario or demo sample, as its badge shows.')}
    <section class="section grid grid--4" aria-label="Executive KPIs">
      ${kpi({ label: 'Net revenue target', value: moneyShort(annualTarget()), period: 'FY2027', unit: 'IDR', source: 'NB-JE-OS-B4-001', status: 'planning' })}
      ${kpi({ label: 'Actual net revenue', value: null, period: 'FY2027 YTD', unit: 'IDR', source: 'Orders not connected', status: 'missing', note: 'Awaiting order + ledger feed' })}
      ${kpi({ label: 'Peak quarter target', value: `${q[3].quarter} · ${moneyShort(q[3].value)}`, period: 'FY2027', unit: 'IDR', source: '2027 phasing', status: 'planning', note: '45.5% of the year' })}
      ${kpi({ label: 'High-severity alerts', value: String(filterAlerts(ALERTS, { severity: 'high' }).length), period: `As of ${DEMO_AS_OF}`, unit: 'alerts', source: 'Rule-based sample alerts', status: 'demo' })}
    </section>
    <div class="section grid grid--split">
      ${card('Target vs conservative scenario (IDR juta)', groupedBars({ labels: q.map((x) => x.quarter), series: [{ name: 'Target (planning)', values: q.map((x) => x.value / MIO) }, { name: 'Conservative (scenario)', values: [0, 1, 2, 3].map((i) => scenarioSeries('conservative').monthly.slice(i * 3, i * 3 + 3).reduce((a, m) => a + m.value, 0) / MIO), dashed: true }], unit: ' jt', title: 'Quarterly net revenue: target vs conservative scenario, IDR millions' }), { eyebrow: 'Scenario', aside: statusPill('scenario') })}
      ${card('Strategic alerts', alertList(filterAlerts(ALERTS).slice(0, 4)), { eyebrow: 'Attention', aside: `<a class="btn btn--ghost btn--sm" href="${hrefFor('management', 'executive', 'alerts')}">All alerts</a>` })}
    </div>
    <section class="section" aria-labelledby="ex-explore"><h2 id="ex-explore" class="card__title" style="margin-bottom:16px">Explore the Command Center</h2><div class="grid grid--4 b4-tiles">${tiles}</div></section>`);
}

function revenue(ctx) {
  const render = (root) => {
    const p = root.querySelector('#rv-p').value;
    const idx = p === 'FY' ? [...Array(12).keys()] : [0, 1, 2].map((i) => (Number(p[1]) - 1) * 3 + i);
    const cum = cumulativeTargets();
    root.querySelector('#rv-chart').innerHTML = barChart({ labels: idx.map((i) => MONTHS[i]), values: idx.map((i) => NET_REVENUE_TARGET_2027_MIO[i]), unit: ' jt', title: `Net revenue target ${p === 'FY' ? 'FY2027' : `${p} 2027`}, IDR millions (planning)` });
    root.querySelector('#rv-body').innerHTML = htmlTable({ caption: 'Monthly target, cumulative target and actuals', columns: [{ label: 'Month' }, { label: 'Target', num: true }, { label: 'Cumulative target', num: true }, { label: 'Actual', num: true }, { label: 'Variance', num: true }],
      rows: idx.map((i) => [MONTHS[i], money(cum[i].monthly), money(cum[i].cumulative), missing('No actuals connected'), missing('Needs actuals')]) });
    root.querySelector('#rv-total').textContent = `Period target: ${money(idx.reduce((s, i) => s + cum[i].monthly, 0))}`;
  };
  return page(ctx, { description: 'Group revenue intelligence against the 2027 net revenue target. Actuals and variance appear once orders and the ledger are connected.' }, `
    <div class="b4-toolbar">${select('rv-p', 'Period', [['FY', 'FY2027'], ['Q1', 'Q1 2027'], ['Q2', 'Q2 2027'], ['Q3', 'Q3 2027'], ['Q4', 'Q4 2027']], 'FY')}${statusPill('planning')}<strong id="rv-total" aria-live="polite"></strong></div>
    <section class="card" aria-label="Target chart"><div id="rv-chart"></div></section><div class="section" id="rv-body"></div>`, (root) => { render(root); root.querySelector('#rv-p').addEventListener('change', () => render(root)); });
}

function sku(ctx) {
  const rows = PRODUCTS.map((p) => {
    const ops = findOpsProduct(p.sku);
    const hpp = ops ? productHpp(ops) : null;
    const unit = hpp == null ? null : p.price - hpp;
    return [esc(p.sku), esc(p.name), esc(p.type), money(p.price), hpp == null ? missing('No HPP') : money(hpp), unit == null ? missing('Needs HPP') : `${money(unit)} <span class="caption">(${Math.round((unit / p.price) * 100)}%)</span>`, missing('Unit sales not forecast'), statusPill(hpp == null ? 'missing' : 'unverified')];
  });
  return page(ctx, { description: 'Per-unit contribution at retail using the Batch 2 HPP/BOM model. HPP is not yet validated, so every margin is UNVERIFIED and no total contribution is shown.' }, `
    ${guardrail('HPP comes from the Batch 2 BOM model and is unverified. Partner discounts, marketplace fees and shipping subsidy are not deducted here, and the unit sales mix is not forecast.')}
    <div class="section">${htmlTable({ caption: 'SKU unit contribution at retail (unverified HPP)', columns: [{ label: 'SKU' }, { label: 'Product' }, { label: 'Type' }, { label: 'Retail price', num: true }, { label: 'HPP (Batch 2)', num: true }, { label: 'Unit contribution', num: true }, { label: 'Total contribution', num: true }, { label: 'Status' }], rows })}</div>`);
}

function channels(ctx) {
  const split = splitByMix(annualTarget(), CHANNEL_MIX);
  return page(ctx, { description: 'Illustrative channel mix applied to the 2027 target, and the partner tier structure. The mix is not an approved forecast.' }, `
    <div class="grid grid--split">
      ${card('Channel mix (scenario)', `${donut(CHANNEL_MIX, 'Illustrative share of 2027 net revenue target by channel')}${htmlTable({ caption: 'Target split by channel (scenario)', columns: [{ label: 'Channel' }, { label: 'Share', num: true }, { label: 'Scenario value', num: true }], rows: split.map((s) => [esc(s.label), `${s.share}%`, money(s.value)]) })}`, { eyebrow: 'Not approved', aside: statusPill('scenario') })}
      ${card('Partner tiers', htmlTable({ caption: 'Partner tiers from the shared partner model', columns: [{ label: 'Tier' }, { label: 'Benefit', num: true }, { label: 'Min. purchase', num: true }, { label: 'Performance' }], rows: TIERS.map((t) => [esc(t.name) + (t.proposed ? ' ' + pill('Proposed', 'gold') : ''), `${Math.round(t.rate * 100)}% ${t.kind === 'commission' ? 'commission' : 'discount'}`, money(t.minPurchase), missing('No partner sales connected')]) }), { eyebrow: 'Shared with Batch 1–3', aside: statusPill('planning') })}
    </div>
    <div class="section">${card('Sample channel activity (Batch 3 demo orders)', htmlTable({ caption: 'Sample GMV by channel, Rp juta. Retail-reference GMV, not Jaens net revenue.', columns: [{ label: 'Channel' }, { label: 'Sample GMV', num: true }, { label: 'Orders', num: true }, { label: 'Net revenue', num: true }], rows: CHANNEL_REPORT.map((c) => [esc(c.channel), `Rp${c.gmv} jt`, String(c.orders), missing('Fees, discounts and returns not reconciled')]) }), { eyebrow: 'Commerce & partner sample data', aside: statusPill('demo') })}</div>`);
}

function scenarios(ctx) {
  const render = (root) => {
    const key = root.querySelector('#sc-k').value;
    const delay = Number(root.querySelector('#sc-d').value);
    root.querySelector('#sc-dv').textContent = `${delay} month${delay === 1 ? '' : 's'}`;
    const s = scenarioSeries(key, { delayMonths: delay });
    const base = scenarioSeries('base');
    const gap = s.total - base.total;
    root.querySelector('#sc-sum').innerHTML = `<div class="b4-buckets"><div class="b4-bucket"><span class="caption">Scenario total</span><strong>${moneyShort(s.total)}</strong></div><div class="b4-bucket"><span class="caption">vs Rp2 M target</span><strong>${gap === 0 ? '±0' : `${gap > 0 ? '+' : '−'}${moneyShort(Math.abs(gap))}`}</strong></div><div class="b4-bucket"><span class="caption">Status</span><strong>${statusPill('scenario')}</strong></div></div>`;
    root.querySelector('#sc-chart').innerHTML = groupedBars({ labels: MONTHS, series: [{ name: 'Target', values: base.monthly.map((m) => m.value / MIO) }, { name: s.label, values: s.monthly.map((m) => Math.round(m.value / MIO)), dashed: true }], unit: ' jt', title: `${s.label} scenario with ${delay}-month launch delay vs target, IDR millions` });
  };
  return page(ctx, { description: 'What-if scenarios on the 2027 target: volume factor and launch delay. Purely arithmetic; not a forecast model.' }, `
    <div class="b4-toolbar">${select('sc-k', 'Scenario', Object.entries(SCENARIOS).map(([k, v]) => [k, `${v.label} (${Math.round(v.factor * 100)}%)`]), 'base')}
      <div class="field b4-field b4-range"><label for="sc-d">Launch delay <output id="sc-dv"></output></label><input type="range" id="sc-d" min="0" max="6" step="1" value="0"></div></div>
    <div id="sc-sum" aria-live="polite"></div><section class="card section" aria-label="Scenario chart"><div id="sc-chart"></div></section>`, (root) => { render(root); root.addEventListener('input', () => render(root)); root.addEventListener('change', () => render(root)); });
}

function alerts(ctx) {
  const render = (root) => { const list = filterAlerts(ALERTS, { severity: root.querySelector('#al-s').value, module: root.querySelector('#al-m').value }); root.querySelector('#al-body').innerHTML = list.length ? card(`${list.length} alert${list.length === 1 ? '' : 's'}`, alertList(list)) : `<div class="empty" role="status">${icon('bell')}<h3>No alerts</h3><p>Nothing matches these filters.</p></div>`; };
  return page(ctx, { description: 'Rule-based strategic alerts across finance, CRM, marketing and planning. AI may explain alerts; it cannot dismiss or act on them.' }, `
    <div class="b4-toolbar">${select('al-s', 'Severity', [['all', 'All'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], 'all')}${select('al-m', 'Module', [['all', 'All modules'], ['finance', 'Finance'], ['crm', 'CRM'], ['marketing', 'Marketing'], ['executive', 'Executive']], 'all')}</div>
    <div id="al-body" aria-live="polite"></div>`, (root) => { render(root); root.addEventListener('change', () => render(root)); });
}

function brief(ctx) {
  const items = [
    { h: 'Plan', t: `2027 net revenue target ${moneyShort(annualTarget())}; Q4 carries ${moneyShort(quarterTargets()[3].value)}.`, src: 'NB-JE-OS-B4-001', conf: 'High (owner input)' },
    { h: 'Biggest gap', t: 'COGS/HPP is not validated, so profitability cannot be assessed.', src: 'Finance alert AL-1', conf: 'High' },
    { h: 'Risk', t: `A 2-month launch delay removes about ${moneyShort(annualTarget() - scenarioSeries('base', { delayMonths: 2 }).total)} from the year in the base scenario, because the plan is back-loaded.`, src: 'Scenario calc', conf: 'Medium (arithmetic only)' },
    { h: 'Suggested next decision', t: 'Confirm BOM costs and the partner channel mix before setting monthly spend.', src: 'AI draft (mock)', conf: 'Low (no live data)' },
  ];
  return page(ctx, { description: 'Mock AI decision brief assembled from planning inputs and alerts. Confidence and sources are shown for every statement; it is a draft for discussion.', actions: `<button type="button" class="btn btn--secondary" id="br-re">${icon('sparkles')}<span>Regenerate (demo)</span></button>${lockedButton('Share with board', 'Sharing and distribution are not available in Batch 4.')}` }, `
    ${guardrail('No AI model is connected. This brief is scripted from local planning data and must not be treated as analysis of actual performance.')}
    <section class="card section" aria-labelledby="br-t"><div class="card__head"><div><div class="eyebrow">ESSENCE AI · draft · ${esc(DEMO_AS_OF)}</div><h2 class="card__title" id="br-t">Executive decision brief</h2></div>${statusPill('scenario')}</div>
      <ol class="b4-brief" id="br-list">${items.map((i) => `<li><strong>${esc(i.h)}.</strong> ${esc(i.t)}<div class="caption">Source: ${esc(i.src)} · Confidence: ${esc(i.conf)}</div></li>`).join('')}</ol></section>
    <div class="section">${card('Review & approval', `<div class="approval"><div class="approval__row"><span>Prepared by</span><strong>ESSENCE AI (mock)</strong></div><div class="approval__row"><span>Reviewed by</span><strong>Pending Owner</strong></div><div class="approval__row"><span>Status</span><strong>Draft, not distributed</strong></div></div>`, { eyebrow: 'Audit preview' })}</div>`, (root) => {
    root.querySelector('#br-re').addEventListener('click', () => { const l = root.querySelector('#br-list'); l.append(l.firstElementChild); toast('Brief re-ordered from the same demo inputs. No model was called.'); });
  });
}

function sources(ctx) {
  return page(ctx, { description: 'Freshness of every source the Command Center will rely on. None is connected in Batch 4.' }, `
    ${htmlTable({ caption: `Source freshness as of ${DEMO_AS_OF}`, columns: [{ label: 'Source' }, { label: 'Last updated' }, { label: 'Freshness' }, { label: 'Used by' }], rows: SOURCES.map((s) => { const f = freshness(s.lastUpdated, DEMO_AS_OF); return [esc(s.label), s.lastUpdated ? esc(s.lastUpdated) : '—', pill(f.label, f.state === 'fresh' ? 'success' : 'neutral'), esc({ ledger: 'Finance, Executive', orders: 'Executive, CRM', crm: 'CRM, Marketing', ads: 'Marketing attribution' }[s.id])]; }) })}
    <p class="caption section">Planned feed: one event model from F03 catalog/BOM, F04 stock and F06–F09 orders, partners and commissions. No duplicated shadow financial truth.</p>`);
}

export const EXECUTIVE_PAGES = { overview, revenue, sku, channels, scenarios, alerts, brief, sources };

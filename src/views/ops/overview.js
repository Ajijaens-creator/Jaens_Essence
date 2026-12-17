/** Operations portal overview (Batch 2): live KPIs from the demo dataset, end-to-end workflow, attention list. */
import { LOTS, OPS_BUNDLES, OPS_SINGLES, ORDERS, PURCHASE_ORDERS, RECEIPTS, RETURNS, WAREHOUSES } from '../../data/operations.js';
import { availableMap, bundleBuildable, expiryBand, poTotal, reorderSuggestions, stockBySku } from '../../data/operations-calc.js';
import { esc } from '../../ui/dom.js';
import { icon, heroArt } from '../../ui/icons.js';
import { askAiButton, demoBanner, metricCard, pill } from '../../ui/components.js';
import { aiPanel, auditCard, sectionCard, workflow } from '../../ui/ops.js';
import { money, opsFooter } from './common.js';

export function opsOverview({ portal }) {
  const stock = stockBySku();
  const units = Object.values(stock).reduce((a, s) => a + s.onHand, 0);
  const reorder = reorderSuggestions();
  const expiring = LOTS.filter((l) => expiryBand(l.expiry) !== 'ok');
  const openPo = PURCHASE_ORDERS.filter((p) => p.status !== 'Draft');
  const toFulfil = ORDERS.filter((o) => o.stage !== 'Ready to ship');
  const avail = availableMap();
  const attention = [
    [`${reorder.length} SKU(s) below reorder point`, reorder.map((r) => r.name).join(', '), '#/operations/inventory', 'warn'],
    [`${expiring.length} lot(s) expire within 180 days`, 'Pick first (FEFO) or plan promotion', '#/operations/inventory', 'warn'],
    ['1 receipt short against its PO', 'RCV-DEMO-001 · Body Wash −32', '#/operations/receiving', 'warn'],
    [`${PURCHASE_ORDERS.filter((p) => p.approval.startsWith('Awaiting')).length} PO awaiting Owner approval`, 'PO-DEMO-003 · gift boxes', '#/operations/purchasing', 'gold'],
    [`${RETURNS.filter((r) => r.status !== 'Approved').length} return awaiting decision`, 'RTN-DEMO-003 · leaking cap', '#/operations/shipping', 'neutral'],
  ];
  const groups = portal.modules.filter((m) => m.group).reduce((acc, m) => { (acc[m.group] ||= []).push(m); return acc; }, {});
  return `
  <section class="hero" aria-labelledby="page-title">
    <div>
      <div class="eyebrow">ESSENCE · Operations center · F03–F05</div>
      <h1 id="page-title" tabindex="-1">Beautiful operations, effortless flow.</h1>
      <p>${esc(portal.tagline)} Products, bundles, stock, purchasing and fulfilment in one workspace, viewed as <strong>${esc(portal.role)}</strong> with sample data.</p>
      <div class="hero__actions">
        <a class="btn btn--primary" href="#/operations/inventory">${icon('warehouse')}<span>Review inventory</span></a>
        ${askAiButton('Summarise today’s fulfilment', 'Ask ESSENCE AI')}
      </div>
    </div>
    ${heroArt}
  </section>
  <div class="section">${demoBanner('Figures are calculated from the Batch 2 demo dataset (NB-JE-OS-B2-001), not real operations.')}</div>
  <section class="section grid grid--4" aria-label="Key figures">
    ${metricCard({ label: 'Sales SKUs', value: String(OPS_SINGLES.length + OPS_BUNDLES.length), note: '6 singles · 3 bundles' })}
    ${metricCard({ label: 'Units on hand', value: units.toLocaleString('id-ID'), note: `${WAREHOUSES.length} locations (illustrative)` })}
    ${metricCard({ label: 'Open purchase orders', value: String(openPo.length), note: money(openPo.reduce((a, p) => a + poTotal(p), 0)) })}
    ${metricCard({ label: 'Orders to fulfil', value: String(toFulfil.length), note: `${RECEIPTS.filter((r) => r.qc.startsWith('Pending')).length} receipt(s) pending QC` })}
  </section>
  ${sectionCard({ id: 'e2e', eyebrow: 'End-to-end', title: 'Operations workflow', body: workflow([
    { label: 'Purchase order', kind: 'human', state: 'done' }, { label: 'Receiving', kind: 'human', state: 'done' }, { label: 'Quality check', kind: 'approval', state: 'current' },
    { label: 'Warehouse & lots', kind: 'system' }, { label: 'Picking (FEFO)', kind: 'ai' }, { label: 'Packing', kind: 'human' }, { label: 'Shipping', kind: 'system' },
  ], 'Operations workflow') })}
  <div class="section grid grid--split">
    <section class="card" aria-labelledby="attn"><div class="card__head"><div><div class="eyebrow">Needs attention</div><h2 class="card__title" id="attn">Operations attention</h2></div>${pill(`${attention.length} items`, 'warn')}</div>
      <ul class="list">${attention.map(([t, m, href, tone]) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(t)}</div><div class="list__meta">${esc(m)}</div></div><div class="row" style="flex-wrap:nowrap">${pill(tone === 'warn' ? 'Action' : tone === 'gold' ? 'Approval' : 'Review', tone)}<a class="btn btn--secondary btn--sm" href="${href}" aria-label="Open: ${esc(t)}">Open</a></div></li>`).join('')}</ul>
      <p class="caption" style="margin-top:8px">Alerts come from deterministic demo rules, not from the AI.</p></section>
    <section class="card" aria-labelledby="kits"><div class="card__head"><div><div class="eyebrow">Bundles</div><h2 class="card__title" id="kits">Ritual availability</h2></div></div>
      <ul class="list">${OPS_BUNDLES.map((b) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(b.name)}</div><div class="list__meta">${b.components.length} components + gift box</div></div>${pill(`${bundleBuildable(b, avail)} buildable`, 'gold')}</li>`).join('')}</ul>
      <p class="caption" style="margin-top:8px">Bundles hold no stock; availability comes from components. <a href="#/operations/bundling">Open BOM</a></p></section>
  </div>
  <section class="section" aria-labelledby="mods"><div class="row row--between" style="margin-bottom:16px"><h2 id="mods" style="font-size:1.5rem">Operations modules</h2><span class="caption">Batch 2 · interactive demo screens</span></div>
    ${Object.entries(groups).map(([g, mods]) => `<h3 class="eyebrow" style="margin:16px 0 8px">${esc(g)}</h3><div class="grid grid--4">${mods.map((m) => `<a class="tile" href="#/${portal.id}/${m.id}"><span class="tile__icon">${icon(m.icon)}</span><strong>${esc(m.name)}</strong><span class="tile__more">Open →</span></a>`).join('')}</div>`).join('')}
  </section>
  ${aiPanel({ id: 'ai-ops', title: 'AI Operations Copilot', insights: [
    { tag: 'Today', tone: 'gold', title: 'Daily operations brief', text: 'Orders, receiving, stock and returns summarised in one paragraph.', prompt: 'Summarise today’s fulfilment' },
    { tag: 'Reorder', tone: 'warn', title: `${reorder.length} reorder suggestion(s) ready`, text: 'Deterministic rule, explained by AI; a human approves the PO.', prompt: 'Which SKUs should I reorder?' },
    { tag: 'Match', tone: 'neutral', title: 'Invoice ↔ PO ↔ receipt matching', text: 'Three-way match flags short deliveries before payment.', prompt: 'Match PO-DEMO-001 with its receipt' },
  ] })}
  ${auditCard('', { id: 'audit-ops', limit: 5 })}
  ${opsFooter()}`;
}


/** F05 — Picking & Packing: fulfilment board, pick list (bundle explosion + FEFO), packing checklist, kit assembly. */
import { FULFILLMENT_STAGES, LOTS, OPS_BUNDLES, ORDERS, PACKING_CHECKS, findWarehouse, itemName } from '../../data/operations.js';
import { availableMap, bundleBuildable, explodeOrder, fefo } from '../../data/operations-calc.js';
import { $, $$, esc } from '../../ui/dom.js';
import { demoBanner, metricCard, pill } from '../../ui/components.js';
import { openDialog, closeDialog } from '../../ui/dialog.js';
import { toast } from '../../ui/toast.js';
import { logActivity } from '../../app/ops-session.js';
import { aiPanel, auditCard, bindOps, formDialog, kv, refreshAudit, sectionCard, statusPill, workflow } from '../../ui/ops.js';
import { opsFooter, opsHead } from './common.js';

const itemsText = (o) => o.items.map((i) => `${i.qty} × ${itemName(i.sku)}`).join(', ');
const firstLot = (sku) => fefo(LOTS.filter((l) => l.sku === sku && l.onHand - l.reserved > 0))[0];

function pickRows(orders) {
  const total = {}; const gifts = {};
  for (const o of orders) {
    const ex = explodeOrder(o);
    for (const [k, q] of Object.entries(ex.picks)) total[k] = (total[k] || 0) + q;
    for (const [k, q] of Object.entries(ex.giftBoxes)) gifts[k] = (gifts[k] || 0) + q;
  }
  return { total, gifts };
}

function pickListHtml(orders) {
  const { total, gifts } = pickRows(orders);
  return `<p class="small">${orders.length} paid order(s) in Picking: ${orders.map((o) => esc(o.id)).join(', ')}. Bundles are exploded into components; pick the earliest-expiry lot first (FEFO).</p>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Pick list"><table class="table"><caption>Consolidated pick list (demo)</caption>
    <thead><tr><th scope="col">Item</th><th scope="col" class="num">Qty</th><th scope="col">Pick from (FEFO)</th></tr></thead>
    <tbody>${Object.entries(total).map(([sku, q]) => { const l = firstLot(sku); return `<tr><th scope="row">${esc(itemName(sku))}</th><td class="num">${q}</td><td>${l ? `${esc(l.lot)} · ${esc(findWarehouse(l.wh).name)} · exp ${esc(l.expiry)}` : pill('No stock', 'warn')}</td></tr>`; }).join('')}
    ${Object.entries(gifts).map(([sku, q]) => `<tr><th scope="row">${esc(itemName(sku))}</th><td class="num">${q}</td><td>Packaging shelf</td></tr>`).join('')}</tbody></table></div>`;
}

function orderDialog(o, onAdvance) {
  const ex = explodeOrder(o);
  const idx = FULFILLMENT_STAGES.indexOf(o.stage);
  const blocked = o.payment !== 'Paid';
  const next = FULFILLMENT_STAGES[idx + 1];
  openDialog({
    title: `Order ${o.id}`, wide: true,
    body: `<div class="row" style="gap:8px;margin-bottom:8px">${statusPill(o.stage)}${statusPill(o.payment)}${pill(o.channel)}${o.priority === 'High' ? pill('High priority', 'warn') : ''}</div>
      ${kv([['Customer', esc(o.customer)], ['Items', esc(itemsText(o))], ['Units to pick', String(ex.units)], ['Gift boxes', Object.entries(ex.giftBoxes).map(([k, q]) => `${q} × ${esc(itemName(k))}`).join(', ') || 'None']])}
      ${o.stage === 'Packing' ? `<h3 class="small" style="margin:12px 0 8px">Packing checklist</h3><ul class="checklist">${PACKING_CHECKS.map((c) => `<li><label><input type="checkbox" name="pack"> ${esc(c)}</label></li>`).join('')}</ul>` : ''}
      ${blocked ? '<div class="demo-banner" role="note" style="margin-top:12px"><div><strong>On hold:</strong> payment not confirmed. Fulfilment cannot start (rule-based gate).</div></div>' : ''}
      <div class="dialog-actions"><span class="caption">Stage changes are session-only (demo).</span>
        <div class="row"><button type="button" class="btn btn--ghost" data-action="close-layer">Close</button>
        ${!blocked && next ? `<button type="button" class="btn btn--primary" data-advance>Move to ${esc(next)}</button>` : ''}</div></div>`,
    onMount(b) {
      b.querySelector('[data-advance]')?.addEventListener('click', () => {
        const boxes = $$('input[name="pack"]', b);
        if (boxes.length && boxes.some((x) => !x.checked)) { toast('Complete the packing checklist first.'); boxes.find((x) => !x.checked).focus(); return; }
        closeDialog();
        onAdvance(o, next);
      });
    },
  });
}

export function opsFulfillment({ portal, module }) {
  const orders = ORDERS.map((o) => ({ ...o }));
  const avail = availableMap();
  const board = () => FULFILLMENT_STAGES.map((s) => { const list = orders.filter((o) => o.stage === s); return `<section class="board__col" aria-labelledby="col-${s.replace(/\s/g, '')}">
    <div class="board__head"><h3 id="col-${s.replace(/\s/g, '')}" class="small" style="font-weight:600;color:var(--c-ink)">${esc(s)}</h3>${pill(String(list.length), 'neutral')}</div>
    <ul class="board__list">${list.map((o) => `<li class="order-card"><div class="order-card__top"><span class="order-card__id">${esc(o.id)}</span>${o.priority === 'High' ? pill('High', 'warn') : statusPill(o.payment)}</div>
      <span class="small">${esc(itemsText(o))}</span><span class="caption">${esc(o.channel)} · ${esc(o.customer)}</span>
      <button type="button" class="btn btn--secondary btn--sm" data-ops="order" data-id="${o.id}" aria-label="Open ${o.id}">Details</button></li>`).join('') || '<li class="caption">No orders.</li>'}</ul></section>`; }).join('');
  const kits = `<div class="table-wrap" tabindex="0" role="region" aria-label="Kit assembly"><table class="table"><caption>Bundle kits buildable from available components (demo)</caption>
    <thead><tr><th scope="col">Bundle</th><th scope="col" class="num">Buildable</th><th scope="col">Limiting component</th><th scope="col">Action</th></tr></thead>
    <tbody>${OPS_BUNDLES.map((b) => { const lim = Object.keys(b.bom).sort((x, y) => (avail[x] ?? 0) - (avail[y] ?? 0))[0]; return `<tr><th scope="row">${esc(b.name)}</th><td class="num">${bundleBuildable(b, avail)}</td><td>${esc(itemName(lim))} (${avail[lim] ?? 0})</td><td><button type="button" class="btn btn--ghost btn--sm" data-ops="kit" data-sku="${b.sku}" aria-label="Assemble ${esc(b.name)}">Assemble</button></td></tr>`; }).join('')}</tbody></table></div>`;

  return {
    html: `${opsHead({ portal, module, feature: 'F05 Picking & Packing', description: 'Pick lists explode bundles into components, packing confirms individual boxes plus one gift box per ritual, then orders hand over to shipping.', primary: { label: 'Create pick list', key: 'pick', icon: 'clipboard' }, aiPrompt: 'Summarise today’s fulfilment' })}
      ${demoBanner('Sample orders from all portals. No stock is reserved or deducted; stage moves are session-only.')}
      <section class="section grid grid--4" aria-label="Fulfilment summary" id="ful-kpi">${kpis(orders)}</section>
      ${sectionCard({ id: 'board-title', eyebrow: 'Fulfilment board', title: 'Orders by stage', body: `<div class="board" id="board">${board()}</div>` })}
      <div class="grid grid--split section">
        ${sectionCard({ id: 'kit-title', eyebrow: 'Bundle assembly', title: 'Kit assembly', body: kits }).replace('section card', 'card')}
        ${aiPanel({ id: 'ai-ful', title: 'AI fulfilment assistant', insights: [
          { tag: 'Priority', tone: 'warn', title: 'ORD-DEMO-002 is high priority', text: 'Pack it first; it is already in Packing.', prompt: 'Summarise today’s fulfilment' },
          { tag: 'Draft', tone: 'gold', title: 'Pick-task drafts ready', text: 'The copilot groups picks by warehouse zone and FEFO lot. A human confirms each pick.', prompt: 'Create pick list' },
        ] }).replace('section card', 'card')}
      </div>
      ${sectionCard({ id: 'ful-flow', eyebrow: 'Workflow preview', title: 'Order to handover', body: workflow([{ label: 'Payment confirmed', kind: 'system', state: 'done' }, { label: 'AI pick-task draft', kind: 'ai', state: 'done' }, { label: 'Pick (FEFO)', kind: 'human', state: 'current' }, { label: 'Pack & gift box check', kind: 'human' }, { label: 'Handover to courier', kind: 'system' }], 'Order to handover') })}
      ${auditCard('fulfillment')}
      ${opsFooter()}`,
    mount(root) {
      const rerender = () => { $('#board', root).innerHTML = board(); $('#ful-kpi', root).innerHTML = kpis(orders); refreshAudit(root); };
      const advance = (o, next) => { o.stage = next; logActivity('fulfillment', `Moved ${o.id} to ${next}`, { status: 'Session only' }); rerender(); toast(`${o.id} moved to ${next} (session only, demo).`); };
      bindOps(root, {
        order: (b) => orderDialog(orders.find((o) => o.id === b.dataset.id), advance),
        pick: () => {
          const ready = orders.filter((o) => o.stage === 'Picking' && o.payment === 'Paid');
          openDialog({
            title: 'Pick list', wide: true,
            body: `${ready.length ? pickListHtml(ready) : '<div class="empty"><h3>No orders in Picking</h3><p>Move paid orders into Picking first.</p></div>'}
              <div class="dialog-actions"><span class="caption">Printing and scanning arrive with warehouse devices.</span><div class="row"><button type="button" class="btn btn--ghost" data-action="close-layer">Close</button>
              <button type="button" class="btn btn--primary" data-action="demo" data-demo="Print pick list">Print</button></div></div>`,
          });
        },
        kit: (b) => {
          const bundle = OPS_BUNDLES.find((x) => x.sku === b.dataset.sku);
          const max = bundleBuildable(bundle, avail);
          formDialog({
            title: `Assemble ${bundle.name}`, area: 'fulfillment', intro: `Converts components into ready-packed kits. Up to ${max} can be built from available stock.`,
            fields: [{ name: 'qty', label: 'Kits to assemble', type: 'number', min: 1, max, required: true }, { name: 'wh', label: 'Warehouse', type: 'select', options: [['WH-UBD', 'Ubud Central']], value: 'WH-UBD' }],
            preview: (v) => (v.qty ? kv(Object.entries(bundle.bom).map(([s, q]) => [itemName(s), `− ${q * v.qty} units`]).concat([[itemName(bundle.giftBoxSku), `− ${v.qty}`]])) : ''),
            review: (v) => [['Bundle', bundle.name], ['Kits', String(v.qty)], ['Consumes', Object.entries(bundle.bom).map(([s, q]) => `${q * v.qty}× ${itemName(s)}`).join(', ')]],
            submitLabel: 'Submit assembly order',
          });
        },
      });
    },
  };
}

function kpis(orders) {
  const units = orders.filter((o) => o.payment === 'Paid').reduce((a, o) => a + explodeOrder(o).units, 0);
  return [
    metricCard({ label: 'Orders in queue', value: String(orders.filter((o) => o.stage !== 'Ready to ship').length), note: 'All channels' }),
    metricCard({ label: 'Units to pick', value: String(units), note: 'Bundles exploded' }),
    metricCard({ label: 'Ready to ship', value: String(orders.filter((o) => o.stage === 'Ready to ship').length), note: 'Handover today' }),
    metricCard({ label: 'On hold', value: String(orders.filter((o) => o.stage === 'On hold').length), note: 'Awaiting payment' }),
  ].join('');
}

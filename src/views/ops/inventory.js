/** F04 — Inventory & Warehouse: dashboard, multi-warehouse, batch & expiry (FEFO), movements, adjustment, opname, reorder. */
import { LOTS, MOVEMENTS, MOVEMENT_TYPES, OPNAME, OPS_BUNDLES, OPS_SINGLES, WAREHOUSES, findOpsProduct, findWarehouse } from '../../data/operations.js';
import { available, availableMap, bundleBuildable, daysUntil, expiryBand, fefo, reorderSuggestions, stockBySku, stockStatus } from '../../data/operations-calc.js';
import { $, esc } from '../../ui/dom.js';
import { demoBanner, metricCard, pill } from '../../ui/components.js';
import { aiPanel, approvalQueue, auditCard, bindOps, formDialog, kv, sectionCard, statusPill, tabs, workflow } from '../../ui/ops.js';
import { meter, money, opsFooter, opsHead, opsTable, productCell } from './common.js';
import { poForm } from './procurement.js';

const BAND = { expired: ['Expired', 'warn'], critical: ['≤ 90 days', 'warn'], warning: ['≤ 180 days', 'gold'], ok: ['OK', 'success'] };
const STATUS = { out: ['Out of stock', 'warn'], low: ['Low stock', 'warn'], ok: ['In stock', 'success'] };
const whName = (id) => (id === 'ALL' ? 'All warehouses' : findWarehouse(id).name);

export function adjustmentForm(prefill = {}) {
  formDialog({
    title: 'Stock adjustment', area: 'inventory',
    intro: 'Adjustments correct the ledger after damage, loss or a count. They always need approval and an audit reason.',
    values: { wh: 'WH-UBD', direction: 'Decrease', ...prefill },
    fields: [
      { name: 'wh', label: 'Warehouse', type: 'select', options: WAREHOUSES.map((w) => [w.id, w.name]), required: true },
      { name: 'sku', label: 'Product', type: 'select', options: OPS_SINGLES.map((p) => [p.sku, p.name]), required: true, placeholder: 'Choose…' },
      { name: 'direction', label: 'Direction', type: 'select', options: ['Increase', 'Decrease'], required: true },
      { name: 'qty', label: 'Quantity', type: 'number', min: 1, max: 500, required: true },
      { name: 'reason', label: 'Reason code', type: 'select', options: ['Damaged', 'Expired', 'Count variance', 'Sample / tester', 'Found stock'], required: true, placeholder: 'Choose…' },
      { name: 'note', label: 'Note', type: 'textarea', full: true, placeholder: 'What happened? Attach evidence in production.' },
    ],
    preview: (v) => {
      const s = v.sku ? stockBySku(LOTS, v.wh)[v.sku] : null;
      if (!s || !v.qty) return '<p class="caption">Choose a product and quantity to preview the effect.</p>';
      const after = s.onHand + (v.direction === 'Increase' ? v.qty : -v.qty);
      return kv([['On hand now', `${s.onHand}`], ['After adjustment', `${after}`], ['Approval', Math.abs(v.qty) > 10 ? 'Owner (over 10 units)' : 'Ops Manager']]);
    },
    validate: (v) => {
      const s = v.sku ? stockBySku(LOTS, v.wh)[v.sku] : null;
      if (v.sku && !s) return { sku: `No stock of this product in ${whName(v.wh)}.` };
      if (s && v.direction === 'Decrease' && v.qty > s.onHand) return { qty: `Cannot decrease more than ${s.onHand} on hand.` };
      return {};
    },
    review: (v) => [['Warehouse', whName(v.wh)], ['Product', findOpsProduct(v.sku).name], ['Change', `${v.direction === 'Increase' ? '+' : '−'}${v.qty}`], ['Reason', v.reason], ['Approval', Math.abs(v.qty) > 10 ? 'Owner' : 'Ops Manager']],
    submitLabel: 'Submit adjustment for approval',
  });
}

function opnameForm(wh) {
  const target = wh === 'ALL' ? 'WH-UBD' : wh;
  const lots = LOTS.filter((l) => l.wh === target);
  formDialog({
    title: `Stock opname · ${whName(target)}`, area: 'inventory',
    intro: 'Blind count: enter what you physically count. Variances go to review before any ledger change.',
    fields: lots.map((l) => ({ name: `c_${l.sku}_${l.lot}`, label: `${findOpsProduct(l.sku).name} · ${l.lot}`, type: 'number', min: 0, required: true, hint: 'System quantity hidden during count' })),
    aiFill: Object.fromEntries(lots.map((l, i) => [`c_${l.sku}_${l.lot}`, l.onHand - (i === 1 ? 2 : 0)])),
    aiHint: 'Demo: pre-fill counts as if scanned by a handheld. Review before submitting.',
    preview: (v) => {
      const rows = lots.map((l) => { const c = v[`c_${l.sku}_${l.lot}`]; return c === '' || c == null ? null : [l, c - l.onHand]; }).filter(Boolean);
      if (!rows.length) return '<p class="caption">Variance appears here as you count.</p>';
      const off = rows.filter(([, d]) => d !== 0);
      return `${kv(rows.map(([l, d]) => [`${findOpsProduct(l.sku).name}`, d === 0 ? 'Match' : `${d > 0 ? '+' : ''}${d} vs system`]))}<p class="caption">${off.length ? `${off.length} line(s) with variance → review required.` : 'All counted lines match.'}</p>`;
    },
    review: (v) => [...lots.map((l) => [`${findOpsProduct(l.sku).name} (${l.lot})`, `${v[`c_${l.sku}_${l.lot}`]} counted · ${v[`c_${l.sku}_${l.lot}`] - l.onHand >= 0 ? '+' : ''}${v[`c_${l.sku}_${l.lot}`] - l.onHand}`]), ['Approval', 'Ops Manager, Owner if value > Rp1 jt']],
    submitLabel: 'Submit count for review',
  });
}

function dynamic(wh) {
  const lots = LOTS.filter((l) => wh === 'ALL' || l.wh === wh);
  const agg = stockBySku(LOTS, wh);
  const max = Math.max(1, ...Object.values(agg).map((s) => s.onHand));
  const stockRows = OPS_SINGLES.map((p) => { const s = agg[p.sku] ?? { onHand: 0, reserved: 0, available: 0 }; const status = stockStatus(s.available, wh === 'ALL' ? p.reorderPoint : Math.ceil(p.reorderPoint / 4)); return { ...p, ...s, st: status }; });
  const stockTable = opsTable({
    caption: `Stock by SKU — ${whName(wh)} (demo)`, rows: stockRows,
    search: (r) => `${r.name} ${r.sku} ${r.category}`,
    filters: [{ key: 'st', label: 'Status', options: ['Low stock', 'In stock', 'Out of stock'], get: (r) => STATUS[r.st][0] }],
    columns: [
      { key: 'name', label: 'Product', render: (r) => productCell(r.name, r.sku) },
      { key: 'onHand', label: 'On hand', render: (r) => meter(r.onHand, max, r.st !== 'ok') },
      { key: 'reserved', label: 'Reserved', num: true },
      { key: 'available', label: 'Available', num: true },
      { key: 'reorderPoint', label: 'Reorder point', num: true, render: (r) => (wh === 'ALL' ? r.reorderPoint : `${Math.ceil(r.reorderPoint / 4)} (outlet)`) },
      { key: 'st', label: 'Status', render: (r) => pill(...STATUS[r.st]) },
      { key: 'a', label: 'Action', render: (r) => `<button type="button" class="btn btn--ghost btn--sm" data-ops="adjust" data-sku="${r.sku}" aria-label="Adjust ${esc(r.name)}">Adjust</button>` },
    ],
  });
  const lotTable = opsTable({
    caption: `Batch & expiry, FEFO order — ${whName(wh)}`, rows: fefo(lots).map((l) => ({ ...l, band: expiryBand(l.expiry) })),
    search: (l) => `${findOpsProduct(l.sku).name} ${l.lot} ${l.sku} ${findWarehouse(l.wh).name}`,
    filters: [{ key: 'band', label: 'Expiry', options: Object.values(BAND).map((b) => b[0]), get: (l) => BAND[l.band][0] }],
    columns: [
      { key: 'lot', label: 'Lot', render: (l) => `<strong>${esc(l.lot)}</strong>` },
      { key: 'sku', label: 'Product', render: (l) => esc(findOpsProduct(l.sku).name) },
      { key: 'wh', label: 'Warehouse', render: (l) => esc(findWarehouse(l.wh).name) },
      { key: 'expiry', label: 'Expiry' },
      { key: 'days', label: 'Days left', num: true, render: (l) => daysUntil(l.expiry) },
      { key: 'avail', label: 'Available', num: true, render: (l) => available(l) },
      { key: 'band', label: 'FEFO status', render: (l) => pill(...BAND[l.band]) },
    ],
  });
  const moves = MOVEMENTS.filter((m) => wh === 'ALL' || m.wh === wh);
  const moveTable = opsTable({
    caption: `Stock movement ledger — ${whName(wh)} (sample)`, rows: moves,
    search: (m) => `${m.id} ${m.type} ${findOpsProduct(m.sku).name} ${m.ref} ${m.by}`,
    filters: [{ key: 'type', label: 'Type', options: MOVEMENT_TYPES }],
    empty: 'No movements for this warehouse in the sample ledger.',
    columns: [
      { key: 'at', label: 'Time' }, { key: 'type', label: 'Type', render: (m) => pill(m.type, m.qty > 0 ? 'success' : 'neutral') },
      { key: 'sku', label: 'Product', render: (m) => esc(findOpsProduct(m.sku).name) }, { key: 'wh', label: 'Warehouse', render: (m) => esc(findWarehouse(m.wh).name) },
      { key: 'qty', label: 'Qty', num: true, render: (m) => `${m.qty > 0 ? '+' : ''}${m.qty}` }, { key: 'ref', label: 'Reference' }, { key: 'by', label: 'By' },
    ],
  });
  const matrix = `<div class="table-wrap" tabindex="0" role="region" aria-label="Available stock per warehouse"><table class="table"><caption>Available units per warehouse (illustrative locations)</caption>
    <thead><tr><th scope="col">Product</th>${WAREHOUSES.map((w) => `<th scope="col" class="num">${esc(w.name)}</th>`).join('')}<th scope="col" class="num">Total</th></tr></thead>
    <tbody>${OPS_SINGLES.map((p) => { const per = WAREHOUSES.map((w) => stockBySku(LOTS, w.id)[p.sku]?.available ?? 0); return `<tr><th scope="row">${esc(p.name)}</th>${per.map((n) => `<td class="num">${n || '<span class="caption">—</span>'}</td>`).join('')}<td class="num"><strong>${per.reduce((a, b) => a + b, 0)}</strong></td></tr>`; }).join('')}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="transfer">Request transfer</button><span class="caption">Bundles hold no stock: ${OPS_BUNDLES.map((b) => `${b.name} ${bundleBuildable(b, availableMap(LOTS, wh))}`).join(' · ')} buildable here.</span></div>`;
  const opname = `<div class="table-wrap" tabindex="0" role="region" aria-label="Stock opname sessions"><table class="table"><caption>Stock opname sessions (sample)</caption>
    <thead><tr><th scope="col">Session</th><th scope="col">Warehouse</th><th scope="col">Date</th><th scope="col" class="num">Lines</th><th scope="col" class="num">Variance</th><th scope="col">Status</th></tr></thead>
    <tbody>${OPNAME.map((o) => `<tr><th scope="row"><strong>${esc(o.id)}</strong></th><td>${esc(findWarehouse(o.wh).name)}</td><td>${esc(o.date)}</td><td class="num">${o.lines}</td><td class="num">${o.variance}</td><td>${statusPill(o.status)}</td></tr>`).join('')}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="opname">Start count for ${esc(whName(wh === 'ALL' ? 'WH-UBD' : wh))}</button><span class="caption">Counts are blind; variances need approval before posting.</span></div>`;

  const t = tabs('Inventory views', [
    { id: 'stock', label: 'Stock', html: stockTable.render(), count: OPS_SINGLES.length },
    { id: 'wh', label: 'Multi-warehouse', html: matrix },
    { id: 'lots', label: 'Batch & expiry', html: lotTable.render(), count: lots.length },
    { id: 'moves', label: 'Movements', html: moveTable.render(), count: moves.length },
    { id: 'opname', label: 'Stock opname', html: opname, count: OPNAME.length },
  ]);
  const totals = Object.values(agg).reduce((a, s) => ({ onHand: a.onHand + s.onHand, reserved: a.reserved + s.reserved, available: a.available + s.available }), { onHand: 0, reserved: 0, available: 0 });
  const low = stockRows.filter((r) => r.st !== 'ok');
  const expiring = lots.filter((l) => ['critical', 'warning', 'expired'].includes(expiryBand(l.expiry)));
  return {
    html: `<section class="section grid grid--4" aria-label="Inventory summary">
        ${metricCard({ label: 'On hand', value: `${totals.onHand} units`, note: whName(wh) })}
        ${metricCard({ label: 'Available to sell', value: `${totals.available}`, note: `${totals.reserved} reserved for orders` })}
        ${metricCard({ label: 'Low-stock SKUs', value: String(low.length), note: low.map((r) => r.name).join(', ') || 'None' })}
        ${metricCard({ label: 'Lots expiring ≤ 180 days', value: String(expiring.length), note: 'FEFO picking applies' })}
      </section>
      ${sectionCard({ id: 'inv-tabs', eyebrow: whName(wh), title: 'Stock workspace', body: t.render() })}`,
    mount: (root) => { t.mount(root); stockTable.mount(root); lotTable.mount(root); moveTable.mount(root); },
  };
}

export function opsInventory({ portal, module }) {
  let wh = 'ALL';
  const reorder = reorderSuggestions();
  const queue = approvalQueue([
    { id: 'ADJ-DEMO-007', title: 'Adjustment ADJ-DEMO-007 · −3 Body Wash (damaged)', meta: 'Ubud Central · leaking caps', area: 'inventory', risk: 'Low', by: 'Warehouse Staff' },
    { id: 'OPN-DEMO-012', title: 'Opname OPN-DEMO-012 · variance −2', meta: 'Jaens Spa Shanti · Body Scrub', area: 'inventory', risk: 'Low', by: 'Outlet Lead' },
  ], { id: 'inv-approvals' });
  const first = dynamic(wh);
  return {
    html: `${opsHead({ portal, module, feature: 'F04 Inventory & Warehouse', description: 'Multi-warehouse stock with lots, expiry (FEFO), a movement ledger, adjustments and stock opname. Bundles have no stock of their own; they consume components.', primary: { label: 'Stock adjustment', key: 'adjust', icon: 'plus' }, secondary: [{ label: 'Stock opname', key: 'opname', icon: 'clipboard' }], aiPrompt: 'Which SKUs should I reorder?' })}
      ${demoBanner('Sample stock only. Warehouses and outlets are illustrative, not confirmed. Nothing is posted to an inventory ledger.')}
      <div class="toolbar section" style="margin-bottom:0"><label for="inv-wh" class="small">Warehouse</label>
        <select id="inv-wh" class="select"><option value="ALL">All warehouses</option>${WAREHOUSES.map((w) => `<option value="${w.id}">${esc(w.name)} · ${esc(w.type)}</option>`).join('')}</select>
        <span class="caption">Switching recalculates every figure below.</span></div>
      <div id="inv-dyn" aria-live="polite">${first.html}</div>
      <div class="grid grid--split section">
        ${sectionCard({ id: 'reorder-title', eyebrow: 'Low stock alert', title: 'Reorder suggestions', actions: pill('Rule: 2 × reorder point', 'neutral'),
          body: reorder.length ? `<ul class="list alert-list">${reorder.map((r) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(r.name)} ${pill(STATUS[r.status][0], 'warn')}</div><div class="list__meta">${r.available} available · reorder point ${r.reorderPoint} · suggest ${r.qty} units ≈ ${money(r.cost)}</div></div>
            <button type="button" class="btn btn--secondary btn--sm" data-ops="po" data-sku="${r.sku}" data-qty="${r.qty}">Draft PO</button></li>`).join('')}</ul>` : '<p class="small">All SKUs are above their reorder points.</p>' }).replace('section card', 'card')}
        ${aiPanel({ id: 'ai-inv', title: 'AI Inventory Copilot', insights: [
          { tag: 'Expiry', tone: 'warn', title: 'Body Wash lot LOT-2609-D expires 15 Jan 2027', text: 'Pick this lot first (FEFO) and consider a Shower Ritual promotion to move it.', prompt: 'Which lots expire soon?' },
          { tag: 'Reorder', tone: 'gold', title: `${reorder.length} SKU(s) below reorder point`, text: 'Suggested quantities cover two reorder cycles. PO-DEMO-001 is already inbound for Body Wash.', prompt: 'Which SKUs should I reorder?' },
          { tag: 'Balance', tone: 'neutral', title: 'Outlets hold little Hair Care stock', text: 'Shampoo and Conditioner are only in Ubud Central; plan a transfer before launch.', prompt: 'Check stock' },
        ] }).replace('section card', 'card')}
      </div>
      <div class="grid grid--split section">
        ${queue.render().replace('section card', 'card')}
        <section class="card" aria-labelledby="inv-flow"><div class="card__head"><div><div class="eyebrow">Workflow preview</div><h2 class="card__title" id="inv-flow">Adjustment & opname</h2></div></div>
          ${workflow([{ label: 'Count or report', kind: 'human', state: 'done' }, { label: 'AI variance check', kind: 'ai', state: 'done' }, { label: 'Approval', kind: 'approval', state: 'current' }, { label: 'Post to ledger', kind: 'system' }], 'Adjustment workflow')}
          <p class="caption" style="margin-top:12px">Posting is deterministic and idempotent in production. The AI only flags anomalies.</p></section>
      </div>
      ${auditCard('inventory')}
      ${opsFooter()}`,
    mount(root) {
      first.mount(root);
      queue.mount(root);
      $('#inv-wh', root).addEventListener('change', (e) => {
        wh = e.target.value;
        const d = dynamic(wh);
        $('#inv-dyn', root).innerHTML = d.html;
        d.mount($('#inv-dyn', root));
      });
      bindOps(root, {
        adjust: (b) => adjustmentForm({ wh: wh === 'ALL' ? 'WH-UBD' : wh, ...(b.dataset.sku ? { sku: b.dataset.sku } : {}) }),
        opname: () => opnameForm(wh),
        po: (b) => poForm({ sku: b.dataset.sku, qty: Number(b.dataset.qty) }),
        transfer: () => formDialog({
          title: 'Transfer request', area: 'inventory', intro: 'Move stock between locations. Both sides confirm in production.',
          values: { from: 'WH-UBD' },
          fields: [{ name: 'from', label: 'From', type: 'select', options: WAREHOUSES.map((w) => [w.id, w.name]), required: true }, { name: 'to', label: 'To', type: 'select', options: WAREHOUSES.map((w) => [w.id, w.name]), required: true, placeholder: 'Choose…' },
            { name: 'sku', label: 'Product', type: 'select', options: OPS_SINGLES.map((p) => [p.sku, p.name]), required: true, placeholder: 'Choose…' }, { name: 'qty', label: 'Quantity', type: 'number', min: 1, required: true }],
          validate: (v) => { if (v.from && v.from === v.to) return { to: 'Destination must differ from source.' }; const s = v.sku ? stockBySku(LOTS, v.from)[v.sku] : null; if (v.sku && (!s || v.qty > s.available)) return { qty: `Only ${s?.available ?? 0} available at source.` }; return {}; },
          review: (v) => [['From', whName(v.from)], ['To', whName(v.to)], ['Product', findOpsProduct(v.sku).name], ['Quantity', String(v.qty)]],
          submitLabel: 'Submit transfer request',
        }),
      });
    },
  };
}

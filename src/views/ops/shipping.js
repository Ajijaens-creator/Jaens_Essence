/** F05 — Shipping & Delivery Tracking, Returns Management and shipping subsidy planning. */
import { ORDERS, RETURNS, SHIPMENTS, SHIPPING_SUBSIDY_RATE, TRACKING_STEPS, itemName } from '../../data/operations.js';
import { shippingSubsidyBudget } from '../../data/operations-calc.js';
import { $, esc } from '../../ui/dom.js';
import { demoBanner, metricCard } from '../../ui/components.js';
import { aiPanel, approvalQueue, auditCard, bindOps, formDialog, kv, sectionCard, statusPill, tabs, workflow } from '../../ui/ops.js';
import { money, opsFooter, opsHead, opsTable, stat } from './common.js';

const stepOf = (s) => ({ 'Ready to ship': 0, 'In transit': 2, Delivered: 4 }[s] ?? 0);
const track = (s) => `<ol class="track" aria-label="Tracking progress">${TRACKING_STEPS.map((t, i) => `<li class="${i <= stepOf(s.status) ? 'is-done' : ''}"${i === stepOf(s.status) ? ' aria-current="step"' : ''}>${esc(t)}</li>`).join('')}</ol>`;

function trackingPanel(s) {
  return `<div class="row row--between" style="margin-bottom:12px"><div><strong>${esc(s.id)}</strong> · ${esc(s.courier)} · ${esc(s.awb)}</div>${statusPill(s.status)}</div>${track(s)}
    ${kv([['Order', esc(s.order)], ['Channel', esc(s.channel)], ['Shipping cost', esc(s.costPolicy)], ['ETA', esc(s.eta)], ['Proof of delivery', s.status === 'Delivered' ? 'Photo + signature (sample)' : 'Pending']])}`;
}

function shipmentForm() {
  const ready = ORDERS.filter((o) => o.stage === 'Ready to ship');
  formDialog({
    title: 'Create shipment', area: 'shipping', intro: 'Book a courier for a packed order. Courier APIs are not connected; no label is generated.',
    values: { order: ready[0]?.id ?? '', policy: 'Subsidized' },
    aiFill: { order: ready[0]?.id ?? '', courier: 'Courier A (demo)', weight: 1.4, policy: 'Subsidized' },
    aiHint: 'The copilot estimates parcel weight from the BOM and picks a courier by region (demo).',
    fields: [
      { name: 'order', label: 'Order', type: 'select', options: ready.map((o) => [o.id, `${o.id} · ${o.customer}`]), required: true, placeholder: 'Choose…' },
      { name: 'courier', label: 'Courier', type: 'select', options: ['Courier A (demo)', 'Courier B (demo)', 'Own delivery'], required: true, placeholder: 'Choose…' },
      { name: 'weight', label: 'Parcel weight (kg)', type: 'number', min: 0.1, max: 30, step: 0.1, required: true },
      { name: 'policy', label: 'Shipping cost', type: 'select', options: ['Subsidized', 'Customer pays'], required: true, hint: 'Partner orders may be subsidized; consumer-direct is generally paid by the buyer (proposed policy).' },
    ],
    review: (v) => [['Order', v.order], ['Courier', v.courier], ['Weight', `${v.weight} kg`], ['Cost policy', v.policy], ['Label', 'Not generated (demo)']],
    submitLabel: 'Submit shipment booking',
  });
}

function returnForm() {
  formDialog({
    title: 'Return request', area: 'shipping', intro: 'Returns are inspected by QC before any refund or restock. Refunds are never automatic.',
    fields: [
      { name: 'order', label: 'Order no.', required: true, placeholder: 'ORD-…' },
      { name: 'sku', label: 'Product', type: 'select', options: ['YLS-LOT-100', 'YLS-SCR-100', 'YLS-MST-030', 'YLS-WSH-250', 'YLS-SHP-250', 'YLS-CND-250'].map((s) => [s, itemName(s)]), required: true, placeholder: 'Choose…' },
      { name: 'qty', label: 'Quantity', type: 'number', min: 1, max: 20, required: true },
      { name: 'reason', label: 'Reason', type: 'select', options: ['Damaged in transit', 'Leaking', 'Wrong item', 'Allergic reaction', 'Changed mind'], required: true, placeholder: 'Choose…' },
      { name: 'detail', label: 'Details', type: 'textarea', full: true, placeholder: 'Photos are attached in production' },
    ],
    validate: (v) => (v.order && !/^ORD-[A-Z0-9-]+$/.test(v.order) ? { order: 'Order numbers start with ORD-.' } : {}),
    review: (v) => [['Order', v.order], ['Product', itemName(v.sku)], ['Qty', String(v.qty)], ['Reason', v.reason], ['Next', v.reason === 'Allergic reaction' ? 'Escalate to Owner (safety)' : 'QC inspection → disposition']],
    submitLabel: 'Submit return for approval',
  });
}

export function opsShipping({ portal, module }) {
  const shipTable = opsTable({
    caption: 'Shipments (demo)', rows: SHIPMENTS,
    filters: [{ key: 'status', label: 'Status', options: ['Ready to ship', 'In transit', 'Delivered'] }, { key: 'costPolicy', label: 'Cost', options: ['Subsidized', 'Customer pays'] }],
    columns: [
      { key: 'id', label: 'Shipment', render: (s) => `<strong>${esc(s.id)}</strong>` }, { key: 'order', label: 'Order' }, { key: 'courier', label: 'Courier' }, { key: 'awb', label: 'AWB' },
      { key: 'channel', label: 'Channel' }, { key: 'costPolicy', label: 'Cost', render: (s) => statusPill(s.costPolicy) }, { key: 'status', label: 'Status', render: (s) => statusPill(s.status) },
      { key: 'a', label: 'Action', render: (s) => `<button type="button" class="btn btn--ghost btn--sm" data-ops="track" data-id="${s.id}" aria-label="Track ${s.id}">Track</button>` },
    ],
  });
  const retTable = opsTable({
    caption: 'Returns (demo)', rows: RETURNS,
    columns: [
      { key: 'id', label: 'Return', render: (r) => `<strong>${esc(r.id)}</strong>` }, { key: 'order', label: 'Order' }, { key: 'sku', label: 'Product', render: (r) => esc(itemName(r.sku)) },
      { key: 'qty', label: 'Qty', num: true }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status', render: (r) => statusPill(r.status) }, { key: 'disposition', label: 'Disposition' },
    ],
  });
  const subsidy = `<div class="sim"><div><div class="field"><label for="sub-sales">Jaens net sales for the period</label><div class="input-affix"><span>Rp</span><input id="sub-sales" class="input" type="number" inputmode="numeric" min="0" step="1000000" value="150000000"></div></div>
      <div class="field" style="margin-top:12px"><label for="sub-used">Subsidy already used</label><div class="input-affix"><span>Rp</span><input id="sub-used" class="input" type="number" inputmode="numeric" min="0" step="100000" value="3850000"></div></div></div>
    <div id="sub-out" aria-live="polite"></div></div>
    <p class="caption" style="margin-top:12px">Planning assumption: shipping subsidy budget = ${Math.round(SHIPPING_SUBSIDY_RATE * 100)}% of Jaens net sales. Not a verified courier rate (NB-JE-OS-B2-001).</p>`;
  const t = tabs('Shipping views', [
    { id: 'ship', label: 'Shipments', html: `${shipTable.render()}<div class="card card--flat" style="margin-top:16px" id="track-panel">${trackingPanel(SHIPMENTS[1])}</div>`, count: SHIPMENTS.length },
    { id: 'ret', label: 'Returns', html: `${retTable.render()}<div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="return">New return request</button></div>`, count: RETURNS.length },
    { id: 'sub', label: 'Shipping subsidy', html: subsidy },
  ]);
  const queue = approvalQueue([{ id: 'RTN-DEMO-003', title: 'Return RTN-DEMO-003 · Body Wash × 1', meta: 'Leaking cap on arrival · refund needs Finance', area: 'shipping', risk: 'Low', by: 'Customer Care' }], { id: 'ret-approvals', title: 'Return approvals' });
  const subOut = (sales, used) => { const b = shippingSubsidyBudget(sales, SHIPPING_SUBSIDY_RATE); const left = b - used; return `<div class="stat-row">${stat('Budget', money(b))}${stat('Used', money(used))}${stat('Remaining', money(left), left < 0 ? 'warn' : 'good')}</div>${left < 0 ? '<div class="demo-banner" role="alert" style="margin-top:12px">Over budget: further subsidized shipments need Owner approval.</div>' : ''}`; };
  return {
    html: `${opsHead({ portal, module, feature: 'F05 Shipping & Returns', description: 'Courier handover, delivery tracking and proof, shipping-subsidy planning and return reviews with QC disposition.', primary: { label: 'Create shipment', key: 'new', icon: 'truck' }, aiPrompt: 'Track my shipments' })}
      ${demoBanner('Sample shipments and returns. No courier, label, refund or payment integration is connected.')}
      <section class="section grid grid--4" aria-label="Shipping summary">
        ${metricCard({ label: 'In transit', value: String(SHIPMENTS.filter((s) => s.status === 'In transit').length), note: 'Sample' })}
        ${metricCard({ label: 'Ready for pickup', value: String(SHIPMENTS.filter((s) => s.status === 'Ready to ship').length), note: 'Courier handover' })}
        ${metricCard({ label: 'Delivered (7 days)', value: String(SHIPMENTS.filter((s) => s.status === 'Delivered').length), note: 'With proof' })}
        ${metricCard({ label: 'Open returns', value: String(RETURNS.filter((r) => r.status !== 'Approved').length), note: 'Awaiting decision' })}
      </section>
      ${sectionCard({ id: 'ship-title', eyebrow: 'Delivery', title: 'Shipping workspace', body: t.render() })}
      <div class="grid grid--split section">
        ${queue.render().replace('section card', 'card')}
        ${aiPanel({ id: 'ai-ship', title: 'AI shipping assistant', insights: [
          { tag: 'Delay', tone: 'warn', title: 'SHP-DEMO-002 arrives tomorrow', text: 'No delay detected in the sample; the copilot would alert on missed scans.', prompt: 'Track my shipments' },
          { tag: 'Returns', tone: 'neutral', title: 'Two leak-related returns this month', text: 'Both involve 250 ml caps. Flag to the supplier at the next QC review.', prompt: 'Summarise returns' },
        ] }).replace('section card', 'card')}
      </div>
      ${sectionCard({ id: 'ret-flow', eyebrow: 'Workflow preview', title: 'Return handling', body: workflow([{ label: 'Customer request', kind: 'human', state: 'done' }, { label: 'AI triage & photo check', kind: 'ai', state: 'done' }, { label: 'Approval', kind: 'approval', state: 'current' }, { label: 'QC inspection', kind: 'human' }, { label: 'Restock or dispose', kind: 'system' }, { label: 'Refund (Finance)', kind: 'approval' }], 'Return handling') })}
      ${auditCard('shipping')}
      ${opsFooter()}`,
    mount(root) {
      t.mount(root); shipTable.mount(root); retTable.mount(root); queue.mount(root);
      const sales = $('#sub-sales', root); const used = $('#sub-used', root); const out = $('#sub-out', root);
      const sync = () => { out.innerHTML = subOut(Math.max(0, Number(sales.value) || 0), Math.max(0, Number(used.value) || 0)); };
      sales.addEventListener('input', sync); used.addEventListener('input', sync); sync();
      bindOps(root, {
        new: shipmentForm, return: returnForm,
        track: (b) => { const p = $('#track-panel', root); p.innerHTML = trackingPanel(SHIPMENTS.find((s) => s.id === b.dataset.id)); p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); },
      });
    },
  };
}

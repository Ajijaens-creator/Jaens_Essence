/** F05 — Suppliers & Purchase Orders: PO list, smart PO form, PO review, supplier master, approval. */
import { OPS_SINGLES, PACKAGING, PURCHASE_ORDERS, SUPPLIERS, WAREHOUSES, findSupplier, itemName } from '../../data/operations.js';
import { poTotal } from '../../data/operations-calc.js';
import { esc } from '../../ui/dom.js';
import { demoBanner, metricCard } from '../../ui/components.js';
import { openDialog } from '../../ui/dialog.js';
import { aiPanel, approvalQueue, auditCard, bindOps, formDialog, kv, sectionCard, statusPill, tabs, workflow } from '../../ui/ops.js';
import { money, opsFooter, opsHead, opsTable } from './common.js';

const ITEMS = [...OPS_SINGLES.map((p) => [p.sku, `${p.name} (${p.sku})`, p.baseHpp]), ...PACKAGING.map((p) => [p.sku, p.name, p.unitCost])];
const unitCostOf = (sku) => ITEMS.find((i) => i[0] === sku)?.[2] ?? '';
const LINE_SLOTS = [1, 2, 3];

/** Smart PO form, reused by Inventory reorder suggestions. */
export function poForm(prefill = {}) {
  const values = { supplier: 'SUP-MKL-A', wh: 'WH-UBD', sku1: prefill.sku ?? '', qty1: prefill.qty ?? '', cost1: prefill.sku ? unitCostOf(prefill.sku) : '' };
  formDialog({
    title: 'New purchase order', area: 'purchasing', values,
    intro: prefill.sku ? 'Pre-filled from a reorder suggestion. Review supplier, quantity and cost.' : 'Up to three lines in this prototype. Unit cost defaults to the planning HPP.',
    aiFill: { supplier: 'SUP-MKL-A', wh: 'WH-UBD', eta: '2027-01-12', sku1: 'YLS-WSH-250', qty1: 120, cost1: 32250, sku2: 'YLS-SCR-100', qty2: 80, cost2: 30500 },
    aiHint: 'The copilot drafts a PO from low-stock SKUs and supplier lead time (demo).',
    fields: [
      { name: 'supplier', label: 'Supplier', type: 'select', options: SUPPLIERS.map((s) => [s.id, `${s.name} · ${s.terms}`]), required: true },
      { name: 'wh', label: 'Deliver to', type: 'select', options: WAREHOUSES.map((w) => [w.id, w.name]), required: true },
      { name: 'eta', label: 'Expected delivery', type: 'date', required: true },
      { name: 'ref', label: 'Supplier quotation ref.', placeholder: 'Optional' },
      ...LINE_SLOTS.flatMap((i) => [
        { name: `sku${i}`, label: `Line ${i} item`, type: 'select', options: ITEMS.map(([v, l]) => [v, l]), placeholder: i === 1 ? 'Choose…' : '— none —', required: i === 1 },
        { name: `qty${i}`, label: `Line ${i} quantity`, type: 'number', min: 1, required: i === 1 },
        { name: `cost${i}`, label: `Line ${i} unit cost`, type: 'number', min: 0, step: 250, prefix: 'Rp', required: i === 1, full: false },
      ]),
    ],
    validate: (v) => {
      const e = {};
      for (const i of LINE_SLOTS) {
        if (v[`sku${i}`] && (v[`qty${i}`] === '' || v[`qty${i}`] < 1)) e[`qty${i}`] = `Line ${i} needs a quantity.`;
        if (v[`sku${i}`] && v[`cost${i}`] === '') e[`cost${i}`] = `Line ${i} needs a unit cost.`;
      }
      const skus = LINE_SLOTS.map((i) => v[`sku${i}`]).filter(Boolean);
      if (new Set(skus).size !== skus.length) e.sku2 = 'Each item may appear on one line only.';
      if (v.eta && v.eta < '2026-12-17') e.eta = 'Expected delivery cannot be in the past.';
      return e;
    },
    preview: (v) => {
      const lines = LINE_SLOTS.filter((i) => v[`sku${i}`] && v[`qty${i}`]).map((i) => [itemName(v[`sku${i}`]), Number(v[`qty${i}`]) * Number(v[`cost${i}`] || 0), v[`qty${i}`]]);
      if (!lines.length) return '<p class="caption">Add a line to see the PO total.</p>';
      const total = lines.reduce((a, l) => a + l[1], 0);
      return `${kv([...lines.map(([n, t, q]) => [`${q} × ${n}`, money(t)]), ['PO total', money(total)]])}<p class="caption">${total > 10_000_000 ? 'Above Rp10 jt → Owner approval required (demo threshold).' : 'Ops Manager approval (demo threshold).'}</p>`;
    },
    review: (v) => {
      const lines = LINE_SLOTS.filter((i) => v[`sku${i}`]).map((i) => [`Line ${i}`, `${v[`qty${i}`]} × ${itemName(v[`sku${i}`])} @ ${money(v[`cost${i}`])}`]);
      const total = LINE_SLOTS.filter((i) => v[`sku${i}`]).reduce((a, i) => a + v[`qty${i}`] * v[`cost${i}`], 0);
      return [['Supplier', findSupplier(v.supplier).name], ['Deliver to', WAREHOUSES.find((w) => w.id === v.wh).name], ['Expected', v.eta], ...lines, ['Total', money(total)], ['Approver', total > 10_000_000 ? 'Owner' : 'Ops Manager']];
    },
    submitLabel: 'Submit PO for approval',
  });
}

function poReview(po) {
  const s = findSupplier(po.supplier);
  const stage = { Draft: 1, 'Pending receiving': 3, 'In transit': 3 }[po.status] ?? 1;
  openDialog({
    title: `Purchase order ${po.id}`, wide: true,
    body: `<div class="row" style="gap:8px;margin-bottom:8px">${statusPill(po.status)}${statusPill(po.approval)}</div>
      ${kv([['Supplier', esc(s.name)], ['Terms', esc(s.terms)], ['Ordered', esc(po.date)], ['Expected', esc(po.eta)]])}
      <div class="table-wrap" tabindex="0" role="region" aria-label="PO lines"><table class="table"><caption>Lines</caption><thead><tr><th scope="col">Item</th><th scope="col" class="num">Qty</th><th scope="col" class="num">Unit cost</th><th scope="col" class="num">Subtotal</th></tr></thead>
      <tbody>${po.lines.map((l) => `<tr><th scope="row">${esc(itemName(l.sku))}</th><td class="num">${l.qty}</td><td class="num">${money(l.unitCost)}</td><td class="num">${money(l.qty * l.unitCost)}</td></tr>`).join('')}
      <tr><th scope="row"><strong>Total</strong></th><td></td><td></td><td class="num"><strong>${money(poTotal(po))}</strong></td></tr></tbody></table></div>
      <div style="margin-top:16px">${workflow([{ label: 'Draft', kind: 'human', state: stage > 1 ? 'done' : 'current' }, { label: 'Approval', kind: 'approval', state: stage > 2 ? 'done' : stage === 2 ? 'current' : 'todo' }, { label: 'Sent / in transit', kind: 'system', state: stage === 3 ? 'current' : 'todo' }, { label: 'Receiving & QC', kind: 'human' }], `${po.id} progress`)}</div>
      <div class="dialog-actions"><button type="button" class="btn btn--ghost" data-action="open-ai" data-prompt="Match ${esc(po.id)} with its receipt">Ask AI to match receipt</button>
        <div class="row"><button type="button" class="btn btn--ghost" data-action="close-layer">Close</button><a class="btn btn--primary" href="#/operations/receiving">Go to receiving</a></div></div>`,
  });
}

export function opsProcurement({ portal, module }) {
  const rows = PURCHASE_ORDERS.map((p) => ({ ...p, supplierName: findSupplier(p.supplier).name, total: poTotal(p) }));
  const poTable = opsTable({
    caption: 'Purchase orders (demo)', rows,
    search: (r) => `${r.id} ${r.supplierName} ${r.status} ${r.lines.map((l) => itemName(l.sku)).join(' ')}`,
    filters: [{ key: 'status', label: 'Status', options: [...new Set(rows.map((r) => r.status))] }, { key: 'supplierName', label: 'Supplier', options: SUPPLIERS.map((s) => s.name) }],
    columns: [
      { key: 'id', label: 'PO', render: (r) => `<strong>${esc(r.id)}</strong>` },
      { key: 'supplierName', label: 'Supplier' }, { key: 'date', label: 'Ordered' }, { key: 'eta', label: 'ETA' },
      { key: 'total', label: 'Total', num: true, render: (r) => money(r.total) },
      { key: 'status', label: 'Status', render: (r) => statusPill(r.status) },
      { key: 'approval', label: 'Approval', render: (r) => statusPill(r.approval) },
      { key: 'a', label: 'Action', render: (r) => `<button type="button" class="btn btn--ghost btn--sm" data-ops="review" data-id="${r.id}" aria-label="Review ${r.id}">Review</button>` },
    ],
  });
  const supTable = opsTable({
    caption: 'Supplier master (demo)', rows: SUPPLIERS,
    filters: [{ key: 'status', label: 'Status', options: ['Active', 'Under evaluation'] }],
    columns: [
      { key: 'name', label: 'Supplier', render: (s) => `<span class="list__title">${esc(s.name)}</span><br><span class="list__meta">${esc(s.id)}</span>` },
      { key: 'category', label: 'Category' }, { key: 'leadTimeDays', label: 'Lead time', num: true, render: (s) => `${s.leadTimeDays} days` },
      { key: 'terms', label: 'Terms' }, { key: 'rating', label: 'Rating', num: true, render: (s) => `${s.rating.toFixed(1)} / 5` },
      { key: 'status', label: 'Status', render: (s) => statusPill(s.status) },
    ],
  });
  const t = tabs('Procurement views', [{ id: 'po', label: 'Purchase orders', html: poTable.render(), count: rows.length }, { id: 'sup', label: 'Suppliers', html: `${supTable.render()}<div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="supplier">Add supplier</button></div>`, count: SUPPLIERS.length }]);
  const queue = approvalQueue([{ id: 'PO-DEMO-003', title: 'PO-DEMO-003 · Gift Box Atelier B', meta: `${money(poTotal(PURCHASE_ORDERS[2]))} · 300 gift boxes`, area: 'purchasing', risk: 'High', by: 'Ops Manager' }], { id: 'po-approvals', title: 'PO approval' });
  const open = rows.filter((r) => r.status !== 'Draft');
  return {
    html: `${opsHead({ portal, module, feature: 'F05 Procurement', description: 'Suppliers, quotations and purchase orders with approval before anything is sent. Receiving and QC continue in the next module.', primary: { label: 'New purchase order', key: 'new', icon: 'plus' }, aiPrompt: 'Draft a purchase order for low stock' })}
      ${demoBanner('Sample suppliers and POs. No order is sent to any supplier and no payable is created.')}
      <section class="section grid grid--4" aria-label="Procurement summary">
        ${metricCard({ label: 'Open POs', value: String(open.length), note: money(open.reduce((a, r) => a + r.total, 0)) })}
        ${metricCard({ label: 'Awaiting approval', value: String(rows.filter((r) => r.approval.startsWith('Awaiting')).length), note: 'Owner sign-off' })}
        ${metricCard({ label: 'Active suppliers', value: String(SUPPLIERS.filter((s) => s.status === 'Active').length), note: `${SUPPLIERS.length} in master` })}
        ${metricCard({ label: 'Avg lead time', value: `${Math.round(SUPPLIERS.reduce((a, s) => a + s.leadTimeDays, 0) / SUPPLIERS.length)} days`, note: 'Quoted, not measured' })}
      </section>
      ${sectionCard({ id: 'proc-title', eyebrow: 'Buying', title: 'Procurement workspace', body: t.render() })}
      <div class="grid grid--split section">
        ${queue.render().replace('section card', 'card')}
        ${aiPanel({ id: 'ai-po', title: 'AI procurement assistant', insights: [
          { tag: 'Match', tone: 'warn', title: 'RCV-DEMO-001 is short 32 Body Wash vs PO-DEMO-001', text: 'Keep the PO open for the balance or ask the supplier for a credit note.', prompt: 'Match PO-DEMO-001 with its receipt' },
          { tag: 'Lead time', tone: 'gold', title: 'Packaging lead time is 35 days', text: 'Order individual boxes before the next production run to avoid blocking bundles.', prompt: 'Draft a purchase order for low stock' },
        ] }).replace('section card', 'card')}
      </div>
      ${sectionCard({ id: 'proc-flow', eyebrow: 'Workflow preview', title: 'Procure to stock', body: workflow([{ label: 'Reorder suggestion', kind: 'ai', state: 'done' }, { label: 'Draft PO', kind: 'human', state: 'done' }, { label: 'Owner / Ops approval', kind: 'approval', state: 'current' }, { label: 'Send to supplier', kind: 'system' }, { label: 'Receive & QC', kind: 'human' }, { label: 'Post stock', kind: 'system' }], 'Procure to stock') })}
      ${auditCard('purchasing')}
      ${opsFooter()}`,
    mount(root) {
      t.mount(root); poTable.mount(root); supTable.mount(root); queue.mount(root);
      bindOps(root, {
        new: () => poForm(),
        review: (b) => poReview(PURCHASE_ORDERS.find((p) => p.id === b.dataset.id)),
        supplier: () => formDialog({
          title: 'Add supplier', area: 'purchasing', intro: 'New suppliers start as "Under evaluation" until documents are verified.',
          fields: [{ name: 'name', label: 'Supplier name', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Contract manufacturing', 'Bottles & boxes', 'Gift boxes', 'Logistics'], required: true, placeholder: 'Choose…' },
            { name: 'lead', label: 'Quoted lead time (days)', type: 'number', min: 1, max: 180, required: true }, { name: 'terms', label: 'Payment terms', type: 'select', options: ['NET 14', 'NET 30', 'DP 50%', 'COD'] },
            { name: 'contact', label: 'Contact email', type: 'email', full: true, placeholder: 'name@example.com' }],
          validate: (v) => (v.contact && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.contact) ? { contact: 'Enter a valid email address.' } : {}),
          submitLabel: 'Submit for verification',
        }),
      });
    },
  };
}


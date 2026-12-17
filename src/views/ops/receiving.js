/** F05 — Goods Receiving & Quality Control: receipt vs PO variance, partial/mismatch states, QC checklist. */
import { PURCHASE_ORDERS, QC_CHECKS, RECEIPTS, findSupplier, itemName } from '../../data/operations.js';
import { expiryBand, receiptState, receiptVariance } from '../../data/operations-calc.js';
import { $, $$, esc } from '../../ui/dom.js';
import { demoBanner, metricCard, pill } from '../../ui/components.js';
import { toast } from '../../ui/toast.js';
import { logActivity } from '../../app/ops-session.js';
import { aiPanel, auditCard, bindOps, confirmDialog, formDialog, kv, refreshAudit, sectionCard, statusPill, workflow } from '../../ui/ops.js';
import { opsFooter, opsHead } from './common.js';

const STATE = { matched: ['Matched PO', 'success'], short: ['Short / partial', 'warn'], over: ['Over-delivered', 'warn'] };

function receivingForm() {
  const open = PURCHASE_ORDERS.filter((p) => p.status !== 'Draft');
  formDialog({
    title: 'Start receiving', area: 'receiving',
    intro: 'Count what physically arrived. Differences against the PO are flagged before QC.',
    values: { po: 'PO-DEMO-002' },
    aiFill: { po: 'PO-DEMO-002', received: 1450, lot: 'PKG-2612-01', expiry: '', dn: 'DN-88120' },
    aiHint: 'Demo: the copilot reads the delivery note photo and proposes counts. Verify before saving.',
    fields: [
      { name: 'po', label: 'Purchase order', type: 'select', options: open.map((p) => [p.id, `${p.id} · ${findSupplier(p.supplier).name}`]), required: true },
      { name: 'dn', label: 'Delivery note no.', required: true, placeholder: 'e.g. DN-88120' },
      { name: 'received', label: 'Quantity received (line 1)', type: 'number', min: 0, required: true },
      { name: 'lot', label: 'Lot / batch no.', required: true },
      { name: 'expiry', label: 'Expiry date', type: 'date', hint: 'Required for products; optional for packaging.' },
      { name: 'condition', label: 'Condition on arrival', type: 'select', options: ['Good', 'Minor damage', 'Major damage'], value: 'Good' },
    ],
    preview: (v) => {
      const po = PURCHASE_ORDERS.find((p) => p.id === v.po);
      if (!po || v.received === '' || v.received == null) return '<p class="caption">Enter the received quantity to compare with the PO.</p>';
      const ordered = po.lines[0].qty;
      const d = v.received - ordered;
      return `${kv([['Item', esc(itemName(po.lines[0].sku))], ['Ordered', String(ordered)], ['Received', String(v.received)], ['Variance', d === 0 ? 'None' : `${d > 0 ? '+' : ''}${d}`]])}${d !== 0 ? `<p class="caption">${d < 0 ? 'Partial receipt: the PO stays open for the balance.' : 'Over-delivery: needs approval before acceptance.'}</p>` : ''}`;
    },
    validate: (v) => {
      const po = PURCHASE_ORDERS.find((p) => p.id === v.po);
      const isProduct = po && !po.lines[0].sku.startsWith('PKG');
      if (isProduct && !v.expiry) return { expiry: 'Expiry date is required for products.' };
      if (v.expiry && expiryBand(v.expiry) !== 'ok') return { expiry: 'Shelf life is too short (≤ 180 days). Reject or escalate.' };
      return {};
    },
    review: (v) => { const po = PURCHASE_ORDERS.find((p) => p.id === v.po); return [['PO', v.po], ['Delivery note', v.dn], ['Item', itemName(po.lines[0].sku)], ['Received', `${v.received} of ${po.lines[0].qty}`], ['Lot', v.lot], ['Expiry', v.expiry || '—'], ['Condition', v.condition], ['Next step', 'QC inspection']]; },
    submitLabel: 'Save receipt draft (demo)',
  });
}

function receiptPanel(r) {
  const v = receiptVariance(r);
  const s = receiptState(r);
  return `<div class="row row--between" style="margin-bottom:12px"><div class="row" style="gap:8px">${pill(...STATE[s])}${statusPill(r.status)}${statusPill(`QC: ${r.qc}`)}</div><span class="caption">PO ${esc(r.po)} · ${esc(r.date)}</span></div>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Receipt lines ${esc(r.id)}"><table class="table"><caption>${esc(r.id)} — received vs ordered</caption>
      <thead><tr><th scope="col">Item</th><th scope="col" class="num">Ordered</th><th scope="col" class="num">Received</th><th scope="col" class="num">Variance</th><th scope="col">Lot</th><th scope="col">Expiry</th></tr></thead>
      <tbody>${v.map((l) => `<tr><th scope="row">${esc(itemName(l.sku))}</th><td class="num">${l.ordered}</td><td class="num">${l.received}</td><td class="num">${l.variance === 0 ? '0' : pill(`${l.variance > 0 ? '+' : ''}${l.variance}`, 'warn')}</td><td>${esc(l.lot)}</td><td>${esc(l.expiry)}</td></tr>`).join('')}</tbody></table></div>
    ${s === 'short' ? '<div class="demo-banner" role="note" style="margin-top:12px"><div><strong>Mismatch:</strong> fewer units than ordered. Choose: keep PO open for the balance, or request a supplier credit. Both need approval.</div></div>' : ''}`;
}

export function opsReceiving({ portal, module }) {
  let current = RECEIPTS[0];
  const checks = `<fieldset class="ops-form" style="border:0;padding:0;margin:0"><legend class="small" style="margin-bottom:8px">Inspection checklist for <strong id="qc-rcv">${esc(current.id)}</strong></legend>
    <ul class="checklist">${QC_CHECKS.map((c, i) => `<li><label><input type="checkbox" name="qc" value="${i}"> ${esc(c)}</label></li>`).join('')}</ul></fieldset>
    <div class="field" style="margin-top:12px"><label for="qc-note">Inspector note</label><textarea id="qc-note" class="input textarea" rows="2" placeholder="Required when failing QC"></textarea></div>
    <p class="caption" id="qc-progress" aria-live="polite">0 of ${QC_CHECKS.length} checks complete.</p>
    <div class="row" style="margin-top:8px"><button type="button" class="btn btn--ghost" data-ops="qc-fail">Fail QC</button><button type="button" class="btn btn--secondary" data-ops="qc-pass">Pass QC</button>
      <button type="button" class="btn btn--ghost" data-action="demo" data-demo="Post stock to inventory ledger">Post stock</button></div>`;
  return {
    html: `${opsHead({ portal, module, feature: 'F05 Receiving & QC', description: 'Match deliveries to purchase orders, record lot and expiry, then pass or fail quality control before stock can be posted.', primary: { label: 'Start receiving', key: 'new', icon: 'plus' }, aiPrompt: 'Match PO-DEMO-001 with its receipt' })}
      ${demoBanner('Sample receipts. QC decisions are kept for this session only; no stock is posted.')}
      <section class="section grid grid--4" aria-label="Receiving summary">
        ${metricCard({ label: 'Receipts this week', value: String(RECEIPTS.length), note: 'Sample' })}
        ${metricCard({ label: 'Pending QC', value: String(RECEIPTS.filter((r) => r.qc.startsWith('Pending')).length), note: 'Inspection queue' })}
        ${metricCard({ label: 'Mismatched', value: String(RECEIPTS.filter((r) => receiptState(r) !== 'matched').length), note: 'Short or over' })}
        ${metricCard({ label: 'Inbound POs', value: String(PURCHASE_ORDERS.filter((p) => p.status !== 'Draft').length), note: 'Awaiting arrival' })}
      </section>
      ${sectionCard({ id: 'rcv-flow', eyebrow: 'Workflow preview', title: 'Receiving checkpoints', body: workflow([{ label: 'Match PO', kind: 'ai', state: 'done' }, { label: 'Count items', kind: 'human', state: 'done' }, { label: 'Inspect packaging', kind: 'human', state: 'current' }, { label: 'Record lot & expiry', kind: 'human' }, { label: 'QC approval', kind: 'approval' }, { label: 'Post stock', kind: 'system' }], 'Receiving checkpoints') })}
      <div class="grid grid--split section">
        <section class="card" aria-labelledby="rcv-title"><div class="card__head"><div><div class="eyebrow">Goods receipt</div><h2 class="card__title" id="rcv-title">Receipt detail</h2></div>
          <div class="field" style="min-width:200px"><label for="rcv-sel" class="visually-hidden">Receipt</label><select id="rcv-sel" class="select">${RECEIPTS.map((r) => `<option value="${r.id}">${r.id} · ${esc(findSupplier(PURCHASE_ORDERS.find((p) => p.id === r.po)?.supplier ?? 'SUP-MKL-A').name)}</option>`).join('')}</select></div></div>
          <div id="rcv-panel" aria-live="polite">${receiptPanel(current)}</div></section>
        <section class="card" aria-labelledby="qc-title"><div class="card__head"><div><div class="eyebrow">Quality control</div><h2 class="card__title" id="qc-title">QC checklist</h2></div></div>${checks}</section>
      </div>
      ${aiPanel({ id: 'ai-rcv', title: 'AI receiving assistant', insights: [
        { tag: 'Extraction', tone: 'gold', title: 'Read supplier invoice & delivery note', text: 'Upload a photo; the copilot extracts lines and matches them to the PO (see AI Operations Copilot).', prompt: 'Extract the supplier invoice' },
        { tag: 'Variance', tone: 'warn', title: 'Body Wash short by 32 units on RCV-DEMO-001', text: 'Suggest keeping PO-DEMO-001 open; do not post the missing units.', prompt: 'Match PO-DEMO-001 with its receipt' },
      ] })}
      ${auditCard('receiving')}
      ${opsFooter()}`,
    mount(root) {
      const prog = () => { const n = $$('input[name="qc"]:checked', root).length; $('#qc-progress', root).textContent = `${n} of ${QC_CHECKS.length} checks complete.`; return n; };
      root.addEventListener('change', (e) => { if (e.target.name === 'qc') prog(); });
      $('#rcv-sel', root).addEventListener('change', (e) => {
        current = RECEIPTS.find((r) => r.id === e.target.value);
        $('#rcv-panel', root).innerHTML = receiptPanel(current);
        $('#qc-rcv', root).textContent = current.id;
        $$('input[name="qc"]', root).forEach((c) => (c.checked = false));
        prog();
      });
      const decide = (pass) => {
        const n = prog();
        const note = $('#qc-note', root).value.trim();
        if (pass && n < QC_CHECKS.length) { toast(`Complete all ${QC_CHECKS.length} checks before passing QC (${n} done).`); $('input[name="qc"]:not(:checked)', root)?.focus(); return; }
        if (!pass && !note) { toast('Add an inspector note explaining why QC failed.'); $('#qc-note', root).focus(); return; }
        confirmDialog({
          title: `${pass ? 'Pass' : 'Fail'} QC · ${current.id}`, message: pass ? 'All checks are complete. Mark this receipt as QC passed? Stock posting stays disabled in this demo.' : 'Fail QC and quarantine the goods? A return to supplier would be drafted in production.',
          rows: [['Receipt', current.id], ['Checks', `${n} / ${QC_CHECKS.length}`], ...(note ? [['Note', note]] : [])], confirmLabel: pass ? 'Pass QC (demo)' : 'Fail QC (demo)', danger: !pass,
          onConfirm: () => { logActivity('receiving', `QC ${pass ? 'passed' : 'failed'} for ${current.id}`, { status: pass ? 'Passed (demo)' : 'Failed (demo)' }); refreshAudit(root); toast(`QC ${pass ? 'passed' : 'failed'} for this session only (demo). No stock was posted.`); },
        });
      };
      bindOps(root, { new: receivingForm, 'qc-pass': () => decide(true), 'qc-fail': () => decide(false) });
    },
  };
}

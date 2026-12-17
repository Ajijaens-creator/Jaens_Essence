/** F03–F05 — AI Operations Copilot (DEMO): invoice extraction, PO matching, reorder, pick/pack drafts, fulfilment summary. */
import { ORDERS, PURCHASE_ORDERS, RECEIPTS, itemName } from '../../data/operations.js';
import { explodeOrder, poTotal, receiptVariance, reorderSuggestions } from '../../data/operations-calc.js';
import { $, esc } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { demoBanner, demoPill, pill } from '../../ui/components.js';
import { toast } from '../../ui/toast.js';
import { logActivity } from '../../app/ops-session.js';
import { approvalQueue, auditCard, bindOps, refreshAudit, sectionCard, simulate, workflow } from '../../ui/ops.js';
import { money, opsFooter, opsHead } from './common.js';

const INVOICE = `INVOICE  INV/MKL-A/2612/044          Date: 16-12-2026
Supplier: Maklon Partner A            PO ref: PO-DEMO-001
--------------------------------------------------------------
Body Scrub 100 g      LOT-2612-G   200 pcs  @ 30.500   6.100.000
Body Wash 250 ml      LOT-2612-H   200 pcs  @ 32.250   6.450.000
--------------------------------------------------------------
TOTAL                                               12.550.000
(sample document — fictional data)`;

const conf = (v) => `<span class="confidence${v < 0.9 ? ' confidence--low' : ''}"><span class="confidence__bar" aria-hidden="true"><span style="width:${v * 100}%"></span></span>${Math.round(v * 100)}%</span>`;

const TOOLS = {
  extract: {
    title: 'Extract supplier invoice', icon: 'file', text: 'Reads a sample invoice, extracts header and lines with confidence, and checks them against the PO and receipt.',
    run() {
      const po = PURCHASE_ORDERS[0];
      const rcv = receiptVariance(RECEIPTS[0]);
      return `<div class="grid grid--2"><pre class="doc-preview" aria-label="Sample invoice text">${esc(INVOICE)}</pre>
        <div><div class="table-wrap" tabindex="0" role="region" aria-label="Extracted fields"><table class="table" style="min-width:0"><caption>Extracted fields (simulated)</caption>
          <thead><tr><th scope="col">Field</th><th scope="col">Value</th><th scope="col">Confidence</th></tr></thead>
          <tbody><tr><th scope="row">Invoice no.</th><td>INV/MKL-A/2612/044</td><td>${conf(0.98)}</td></tr><tr><th scope="row">PO reference</th><td>PO-DEMO-001</td><td>${conf(0.97)}</td></tr>
          <tr><th scope="row">Body Scrub</th><td>200 × Rp30.500</td><td>${conf(0.95)}</td></tr><tr><th scope="row">Body Wash</th><td>200 × Rp32.250</td><td>${conf(0.86)}</td></tr>
          <tr><th scope="row">Total</th><td>${money(12550000)}</td><td>${conf(0.99)}</td></tr></tbody></table></div>
        <div class="demo-banner" role="alert" style="margin-top:12px">${icon('info')}<div><strong>3-way mismatch.</strong> Invoice bills 200 Body Wash, but receipt RCV-DEMO-001 counted ${rcv[1].received}. PO total ${money(poTotal(po))}. Suggest: hold payment of ${money((rcv[1].ordered - rcv[1].received) * 32250)} until the balance arrives.</div></div></div></div>`;
    },
    approval: { id: 'AI-INV-044', title: 'Invoice INV/MKL-A/2612/044 · hold Rp1.032.000', meta: 'AI-extracted, 3-way mismatch on Body Wash', area: 'receiving', risk: 'High', by: 'AI Copilot (demo)' },
  },
  reorder: {
    title: 'Reorder recommendations', icon: 'warehouse', text: 'Explains the deterministic reorder rule for every low-stock SKU and drafts PO lines.',
    run() {
      const r = reorderSuggestions();
      return `<div class="table-wrap" tabindex="0" role="region" aria-label="Reorder recommendations"><table class="table"><caption>Rule: order up to 2 × reorder point, rounded to 10 units</caption>
        <thead><tr><th scope="col">SKU</th><th scope="col" class="num">Available</th><th scope="col" class="num">Reorder point</th><th scope="col" class="num">Suggest</th><th scope="col" class="num">Est. cost</th><th scope="col">Why</th></tr></thead>
        <tbody>${r.map((x) => `<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.available}</td><td class="num">${x.reorderPoint}</td><td class="num"><strong>${x.qty}</strong></td><td class="num">${money(x.cost)}</td><td class="small">Below reorder point; 21-day lead time</td></tr>`).join('')}</tbody></table></div>
        <p class="caption" style="margin-top:8px">Quantities come from the rule, not from the model. The AI only explains and drafts.</p>`;
    },
    approval: { id: 'AI-PO-DRAFT-1', title: 'Draft PO from reorder suggestions', meta: `${reorderSuggestions().length} lines · Maklon Partner A`, area: 'purchasing', risk: 'Low', by: 'AI Copilot (demo)' },
  },
  pick: {
    title: 'Pick & pack task drafts', icon: 'package', text: 'Turns paid orders into pick tasks with bundle explosion and gift-box counts.',
    run() {
      const paid = ORDERS.filter((o) => o.payment === 'Paid' && o.stage !== 'Ready to ship');
      return `<ul class="list">${paid.map((o) => { const ex = explodeOrder(o); return `<li class="list__row"><div class="list__main"><div class="list__title">${esc(o.id)} · ${ex.units} units${Object.keys(ex.giftBoxes).length ? ` + ${Object.values(ex.giftBoxes).reduce((a, b) => a + b, 0)} gift box` : ''}</div>
        <div class="list__meta">${Object.entries(ex.picks).map(([s, q]) => `${q}× ${esc(itemName(s))}`).join(' · ')}</div></div>${pill(o.stage, 'gold')}</li>`; }).join('')}</ul>`;
    },
  },
  summary: {
    title: 'Fulfilment summary', icon: 'chart', text: 'A plain-language daily brief across orders, receiving and returns.',
    run() {
      const paid = ORDERS.filter((o) => o.payment === 'Paid');
      return `<div class="msg msg--ai" style="max-width:100%"><span class="msg__label">ESSENCE AI · demo</span>Today (sample data): ${paid.length} paid orders, ${ORDERS.length - paid.length} on hold for payment. ${ORDERS.filter((o) => o.stage === 'Ready to ship').length} ready for courier handover.
Receiving: RCV-DEMO-001 is short 32 Body Wash; QC pending.
Stock: ${reorderSuggestions().map((r) => r.name).join(', ')} below reorder point.
Next best actions: pack ORD-DEMO-002 (high priority), approve the PO draft, chase the Body Wash balance.</div>`;
    },
  },
};

export function opsCopilot({ portal, module }) {
  const queue = approvalQueue(Object.values(TOOLS).filter((t) => t.approval).map((t) => t.approval).concat([
    { id: 'PO-DEMO-003', title: 'PO-DEMO-003 · Gift Box Atelier B', meta: `${money(poTotal(PURCHASE_ORDERS[2]))} · 300 gift boxes`, area: 'purchasing', risk: 'High', by: 'Ops Manager' },
    { id: 'RTN-DEMO-003', title: 'Return RTN-DEMO-003 · Body Wash × 1', meta: 'Leaking cap on arrival', area: 'shipping', risk: 'Low', by: 'Customer Care' },
  ]), { id: 'copilot-approvals', title: 'Approval inbox (all operations)' });
  return {
    html: `${opsHead({ portal, module, feature: 'AI Operations Copilot', description: 'One entry, many steps: the copilot extracts, matches, recommends and drafts, while humans approve every sensitive action. No AI model is connected in Batch 2.', primary: { label: 'Run daily brief', key: 'brief', icon: 'sparkles' }, aiPrompt: 'What can the operations copilot do?' })}
      ${demoBanner('All AI outputs on this page are scripted from demo data. No model, OCR, supplier or ledger is called, and nothing is written.')}
      ${sectionCard({ id: 'one-entry', eyebrow: 'AI-native workflow', title: 'One entry, many steps', body: workflow([{ label: 'Upload invoice', kind: 'human', state: 'done' }, { label: 'Extract lines', kind: 'ai', state: 'done' }, { label: 'Match PO & receipt', kind: 'ai', state: 'done' }, { label: 'Prepare receiving', kind: 'system', state: 'current' }, { label: 'Human QC approval', kind: 'approval' }, { label: 'Update ledger', kind: 'system' }], 'Invoice to ledger') })}
      <section class="section grid grid--2" aria-label="Copilot tools">
        ${Object.entries(TOOLS).map(([k, t]) => `<article class="card"><div class="card__head"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="tile__icon">${icon(t.icon)}</span><div><div class="eyebrow">Copilot tool</div><h2 class="card__title" style="font-size:1.25rem">${esc(t.title)}</h2></div></div>${demoPill('DEMO')}</div>
          <p class="small">${esc(t.text)}</p>
          <div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="run" data-tool="${k}">${icon('sparkles')}<span>Run</span></button>
          ${k === 'extract' ? '<button type="button" class="btn btn--ghost btn--sm" data-ops="bad" data-tool="extract">Try an unreadable file</button>' : ''}
          ${t.approval ? `<button type="button" class="btn btn--ghost btn--sm" data-ops="send" data-tool="${k}">Send to approval</button>` : ''}</div>
          <div class="ai-result" id="res-${k}" aria-live="polite" style="margin-top:12px"></div></article>`).join('')}
      </section>
      <div class="grid grid--split section">
        ${queue.render().replace('section card', 'card')}
        ${sectionCard({ id: 'guard', eyebrow: 'Guardrails', title: 'What the copilot may do', body: `<ul class="list">
          ${[['Extract, match, summarise, recommend, draft', 'Allowed', 'success'], ['Post stock, change prices or HPP', 'Never — deterministic rules + approval', 'warn'], ['Approve its own drafts', 'Never — named human approver', 'warn'], ['Send to suppliers or customers', 'Never in Batch 2', 'warn'], ['Every action', 'Logged in the audit trail', 'neutral']]
            .map(([a, b, tone]) => `<li class="list__row"><span class="list__title">${esc(a)}</span>${pill(b, tone)}</li>`).join('')}</ul>` }).replace('section card', 'card')}
      </div>
      ${auditCard('', { id: 'audit-all', limit: 8 })}
      ${opsFooter()}`,
    mount(root) {
      queue.mount(root);
      const run = (k) => simulate($(`#res-${k}`, root), () => TOOLS[k].run(), { lines: 4, label: `Running ${TOOLS[k].title} (simulated)…` });
      bindOps(root, {
        run: (b) => { run(b.dataset.tool); logActivity(b.dataset.tool === 'reorder' ? 'inventory' : b.dataset.tool === 'extract' ? 'receiving' : 'fulfillment', `AI Copilot ran “${TOOLS[b.dataset.tool].title}”`, { actor: 'AI Copilot (demo)', status: 'Draft only' }); setTimeout(() => refreshAudit(root), 700); },
        bad: (b) => simulate($(`#res-${b.dataset.tool}`, root), () => `<div class="demo-banner" role="alert">${icon('info')}<div><strong>Could not read the document.</strong> The sample file is blurred (simulated error). Nothing was extracted. Retake the photo or enter the lines manually.</div></div>`, { lines: 2 }),
        send: (b) => { toast(`“${TOOLS[b.dataset.tool].title}” draft is in the approval inbox below (demo).`); $('#copilot-approvals', root)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
        brief: () => { run('summary'); $('#res-summary', root).scrollIntoView({ behavior: 'smooth', block: 'center' }); },
      });
    },
  };
}

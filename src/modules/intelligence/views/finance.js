// F10 Finance & Accounting screens. Planning and DEMO data only; nothing is posted or paid.
import { money, moneyShort } from '../../../data/format.js';
import { barChart } from '../../../ui/chart.js';
import { hrefFor } from '../../../app/router.js';
import { annualTarget, quarterTargets, planningPnl, OPEX_ASSUMPTIONS, balanceSheetStatus, validateJournal, agingSummary, agingBucket, AGING_BUCKETS, reconcile, nextApprovalState, NET_REVENUE_TARGET_2027_MIO, MONTHS } from '../logic/finance.js';
import { filterAlerts } from '../logic/executive.js';
import { CHART_OF_ACCOUNTS, RECEIVABLES, BANK_LINES, LEDGER_LINES, ALERTS, DEMO_AS_OF } from '../data/mock.js';
import { session } from '../data/session.js';
import { esc, icon, pill, toast, kpi, head, guardrail, footer, htmlTable, card, select, search, statusPill, missing, lockedButton, openDrawer, openDialog, audit, auditLog, wireLocked } from './ui.js';

const accountName = (code) => CHART_OF_ACCOUNTS.find((a) => a.code === code)?.name ?? code;
const stateTone = { draft: 'neutral', submitted: 'warn', returned: 'warn', approved: 'success', rejected: 'neutral' };
const statePill = (s) => pill(s[0].toUpperCase() + s.slice(1), stateTone[s] ?? 'neutral');
const page = (ctx, opts, body, mount) => ({ html: `${head(ctx, opts)}${body}${footer()}`, mount: (root) => { wireLocked(root); mount?.(root); } });

/* ---------------- Overview ---------------- */
function overview(ctx) {
  const p = planningPnl();
  const pending = session.journals.filter((j) => j.state === 'submitted').length + session.payables.filter((x) => x.state === 'submitted').length;
  const exceptions = reconcile(BANK_LINES, LEDGER_LINES).results.filter((r) => r.state !== 'matched').length;
  const tiles = ctx.module.pages.slice(1).map((pg) => `<a class="tile" href="${hrefFor(ctx.portal.id, ctx.module.id, pg.id)}"><span class="tile__icon">${icon(pg.icon)}</span><strong>${esc(pg.name)}</strong><span class="tile__more">Open →</span></a>`).join('');
  return page(ctx, { description: 'Planning view of the 2027 net revenue target, cost assumptions and sample accounting workflows. Budget, forecast, simulated and actual figures are always labelled.' }, `
    ${guardrail('No actual accounting records have been supplied. Profit, balance sheet and cash flow stay empty until a real ledger exists.')}
    <section class="section grid grid--4" aria-label="Finance key figures">
      ${kpi({ label: 'Net revenue target', value: moneyShort(annualTarget()), period: 'FY2027', unit: 'IDR', source: 'NB-JE-OS-B4-001', status: 'planning', note: 'Net Jaens revenue, not retail GMV' })}
      ${kpi({ label: 'Opex assumptions', value: `${p.opexPct}%`, period: 'FY2027', unit: '% of net revenue', source: 'NB planning baseline', status: 'planning', note: 'Excludes COGS · not a margin' })}
      ${kpi({ label: 'COGS / HPP', value: null, period: 'FY2027', unit: 'IDR', source: 'BOM not validated', status: 'missing', note: 'Awaiting validated BOM cost' })}
      ${kpi({ label: 'Open review items', value: `${pending} approvals · ${exceptions} recon`, period: 'Demo session', unit: 'items', source: 'Sample workflow', status: 'demo' })}
    </section>
    <div class="section grid grid--split">
      ${card('Monthly net revenue target (IDR juta)', barChart({ labels: MONTHS, values: [...NET_REVENUE_TARGET_2027_MIO], unit: ' jt', title: '2027 monthly net revenue target, IDR millions (planning)', highlightLast: true }) + `<p class="caption">Quarterly: ${quarterTargets().map((q) => `${q.quarter} ${moneyShort(q.value)}`).join(' · ')}. Targets, not recorded revenue.</p>`, { eyebrow: '2027 planning scenario', aside: statusPill('planning') })}
      ${card('Finance alerts', `<ul class="list">${filterAlerts(ALERTS, { module: 'finance' }).map((a) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(a.title)}</div><div class="list__meta">${esc(a.body)}</div></div>${pill(a.severity, a.severity === 'high' ? 'warn' : 'neutral')}</li>`).join('')}</ul>`, { eyebrow: 'Exceptions' })}
    </div>
    <section class="section" aria-labelledby="fin-explore"><h2 id="fin-explore" class="card__title" style="margin-bottom:16px">Explore Finance & Accounting</h2><div class="grid grid--4 b4-tiles">${tiles}</div></section>`);
}

/* ---------------- Chart of accounts ---------------- */
function coa(ctx) {
  const types = ['all', ...new Set(CHART_OF_ACCOUNTS.map((a) => a.type))];
  const normal = { Asset: 'Debit', Expense: 'Debit', COGS: 'Debit', Liability: 'Credit', Equity: 'Credit', Revenue: 'Credit' };
  const rows = (q, t) => CHART_OF_ACCOUNTS.filter((a) => (t === 'all' || a.type === t) && (!q || `${a.code} ${a.name}`.toLowerCase().includes(q)))
    .map((a) => [esc(a.code), `<span class="${a.parent ? 'b4-indent' : ''}">${esc(a.name)}</span>`, esc(a.type), normal[a.type], pill(a.active ? 'Active' : 'Inactive', a.active ? 'success' : 'neutral')]);
  const cols = [{ label: 'Code' }, { label: 'Account' }, { label: 'Type' }, { label: 'Normal balance' }, { label: 'Status' }];
  return page(ctx, { description: 'Sample chart of accounts structure for review. A future backend enforces double entry against these accounts.', actions: lockedButton('Add account', 'Editing the chart of accounts needs the finance backend and approval.') }, `
    <div class="b4-toolbar">${search('coa-q', 'Search accounts')}${select('coa-t', 'Account type', types.map((t) => [t, t === 'all' ? 'All types' : t]), 'all')}<span class="caption" id="coa-n" aria-live="polite"></span></div>
    <div id="coa-body"></div>`, (root) => {
    const q = root.querySelector('#coa-q'), t = root.querySelector('#coa-t');
    const apply = () => { const r = rows(q.value.trim().toLowerCase(), t.value); root.querySelector('#coa-body').innerHTML = htmlTable({ caption: 'Chart of accounts (DEMO structure)', columns: cols, rows: r }); root.querySelector('#coa-n').textContent = `${r.length} accounts`; };
    q.addEventListener('input', apply); t.addEventListener('change', apply); apply();
  });
}

/* ---------------- General ledger ---------------- */
function journalDetail(j) {
  const v = validateJournal(j.lines);
  return `${guardrail('Draft journals are validated locally. Posting to the ledger is disabled.')}
    <dl class="b4-dl"><div><dt>Date</dt><dd>${esc(j.date)}</dd></div><div><dt>Memo</dt><dd>${esc(j.memo)}</dd></div><div><dt>Workflow</dt><dd>${statePill(j.state)}</dd></div><div><dt>Data status</dt><dd>${statusPill(j.status)}</dd></div></dl>
    ${htmlTable({ caption: `Lines of ${j.id}`, columns: [{ label: 'Account' }, { label: 'Debit', num: true }, { label: 'Credit', num: true }], rows: j.lines.map((l) => [`${esc(l.account)} · ${esc(accountName(l.account))}`, l.debit ? money(l.debit) : '', l.credit ? money(l.credit) : '']).concat([['<strong>Total</strong>', `<strong>${money(v.debit)}</strong>`, `<strong>${money(v.credit)}</strong>`]]) })}
    <p class="small" style="margin-top:12px">${v.balanced ? `${icon('check')} Balanced: debits equal credits.` : `Not balanced: ${esc(v.errors.join(' '))}`}</p>
    <div class="row" style="margin-top:16px">${lockedButton('Post to ledger', 'AI and users cannot post in Batch 4. Posting needs a validated, approved and audited backend workflow.', 'primary')}</div>`;
}

function newJournalForm() {
  const opts = CHART_OF_ACCOUNTS.filter((a) => a.parent || !['1000', '2000', '3000'].includes(a.code)).map((a) => `<option value="${a.code}">${a.code} · ${esc(a.name)}</option>`).join('');
  const line = (i) => `<fieldset class="b4-jline"><legend>Line ${i + 1}</legend>
    <div class="field"><label for="jl-a${i}">Account</label><select id="jl-a${i}" class="select">${opts}</select></div>
    <div class="field"><label for="jl-d${i}">Debit (IDR)</label><input id="jl-d${i}" class="input" inputmode="numeric" value="${i === 0 ? 100000 : ''}"></div>
    <div class="field"><label for="jl-c${i}">Credit (IDR)</label><input id="jl-c${i}" class="input" inputmode="numeric" value="${i === 1 ? 100000 : ''}"></div></fieldset>`;
  return `<form id="jform" novalidate>${guardrail('This draft lives in this browser session only.')}
    <div class="field" style="margin-top:12px"><label for="jl-memo">Memo</label><input id="jl-memo" class="input" value="Demo adjustment" maxlength="80"></div>
    ${line(0)}${line(1)}
    <p id="jl-result" class="small" role="status" aria-live="polite"></p>
    <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn--primary">${icon('check')}<span>Save draft (session)</span></button>${lockedButton('Post', 'Posting to the ledger is disabled in Batch 4.')}</div></form>`;
}

function ledger(ctx) {
  const render = (root) => {
    const q = root.querySelector('#gl-q').value.trim().toLowerCase();
    const st = root.querySelector('#gl-s').value;
    const list = session.journals.filter((j) => (st === 'all' || j.state === st) && (!q || `${j.id} ${j.memo}`.toLowerCase().includes(q)));
    root.querySelector('#gl-body').innerHTML = htmlTable({ caption: 'Journal entries (DEMO, not posted)', columns: [{ label: 'Journal' }, { label: 'Date' }, { label: 'Memo' }, { label: 'Amount', num: true }, { label: 'Balanced' }, { label: 'Workflow' }, { label: 'Data' }, { label: 'Details' }],
      rows: list.map((j) => { const v = validateJournal(j.lines); return [esc(j.id), esc(j.date), esc(j.memo), money(v.debit), v.balanced ? pill('Yes', 'success') : pill('No', 'warn'), statePill(j.state), statusPill(j.status), `<button type="button" class="btn btn--ghost btn--sm" data-view="${esc(j.id)}">View<span class="visually-hidden"> ${esc(j.id)}</span></button>`]; }) });
  };
  return page(ctx, { description: 'Sample journal entries with double-entry validation. Drafts can be created for this session; nothing is posted.', actions: `<button type="button" class="btn btn--primary" id="gl-new">${icon('plus')}<span>New draft journal</span></button>` }, `
    <div class="b4-toolbar">${search('gl-q', 'Search journals')}${select('gl-s', 'Workflow state', [['all', 'All states'], ['draft', 'Draft'], ['submitted', 'Submitted'], ['approved', 'Approved']], 'all')}</div>
    <div id="gl-body"></div>`, (root) => {
    render(root);
    root.querySelector('#gl-q').addEventListener('input', () => render(root));
    root.querySelector('#gl-s').addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => {
      const v = e.target.closest('[data-view]');
      if (v) { const j = session.journals.find((x) => x.id === v.dataset.view); openDrawer(j.id, journalDetail(j), { mount: wireLocked }); }
    });
    root.querySelector('#gl-new').addEventListener('click', () => openDialog('New draft journal', newJournalForm(), { mount: (body, close) => {
      wireLocked(body);
      const read = () => [0, 1].map((i) => ({ account: body.querySelector(`#jl-a${i}`).value, debit: Number(body.querySelector(`#jl-d${i}`).value.replace(/\D/g, '')) || 0, credit: Number(body.querySelector(`#jl-c${i}`).value.replace(/\D/g, '')) || 0 }));
      const check = () => { const v = validateJournal(read()); body.querySelector('#jl-result').textContent = v.balanced ? `Balanced · debit ${money(v.debit)} = credit ${money(v.credit)}` : v.errors.join(' '); return v; };
      body.addEventListener('input', check); body.addEventListener('change', check); check();
      body.querySelector('#jform').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = check();
        if (!v.balanced) { toast('Draft not saved: the journal must balance.'); return; }
        const id = `JE-DEMO-${String(session.journals.length + 1).padStart(3, '0')}`;
        session.journals.unshift({ id, date: DEMO_AS_OF, memo: body.querySelector('#jl-memo').value.slice(0, 80) || 'Demo draft', state: 'draft', status: 'demo', lines: read().filter((l) => l.debit || l.credit) });
        audit('Created draft', id);
        close(); render(root); toast(`${id} saved as a session draft. Nothing was posted.`);
      });
    } }));
  });
}

/* ---------------- AR / AP ---------------- */
function receivables(ctx) {
  const render = (root) => {
    const asOf = root.querySelector('#ar-date').value || DEMO_AS_OF;
    const a = agingSummary(RECEIVABLES, asOf);
    root.querySelector('#ar-aging').innerHTML = AGING_BUCKETS.map((b) => `<div class="b4-bucket"><span class="caption">${esc(b)}${b === 'Current' ? '' : ' days'}</span><strong>${moneyShort(a[b])}</strong></div>`).join('');
    root.querySelector('#ar-body').innerHTML = htmlTable({ caption: `Receivables as of ${asOf} (DEMO invoices)`, columns: [{ label: 'Invoice' }, { label: 'Customer / partner' }, { label: 'Due' }, { label: 'Amount', num: true }, { label: 'Aging' }, { label: 'Status' }, { label: 'Action' }],
      rows: RECEIVABLES.map((r) => [esc(r.id), esc(r.party), esc(r.due), money(r.amount), r.status === 'paid' ? '—' : esc(agingBucket(r.due, asOf)), pill(r.status, r.status === 'paid' ? 'success' : 'warn'), r.status === 'paid' ? '' : `<button type="button" class="btn btn--ghost btn--sm" data-action="open-ai" data-prompt="Send message reminder for ${esc(r.id)}">Draft reminder</button>`]) });
  };
  return page(ctx, { description: 'Sample partner invoices with aging buckets. Reminders are drafts that need approval; nothing is sent.' }, `
    <div class="b4-toolbar"><div class="field b4-field"><label for="ar-date">As-of date</label><input type="date" id="ar-date" class="input" value="${DEMO_AS_OF}"></div>${statusPill('demo')}</div>
    <div class="b4-buckets" id="ar-aging" aria-live="polite"></div>
    <div class="section" id="ar-body"></div>`, (root) => { render(root); root.querySelector('#ar-date').addEventListener('change', () => render(root)); });
}

function payables(ctx) {
  const render = (root) => {
    root.querySelector('#ap-body').innerHTML = htmlTable({ caption: 'Supplier bills (DEMO). Approval changes this session only; payment is disabled.', columns: [{ label: 'Bill' }, { label: 'Supplier' }, { label: 'Due' }, { label: 'Amount', num: true }, { label: 'Workflow' }, { label: 'Actions' }],
      rows: session.payables.map((b) => [esc(b.id), esc(b.party), esc(b.due), money(b.amount), statePill(b.state), approvalButtons(b.id, b.state) + lockedButton('Pay', 'No bank or payment provider is connected. Payments are never executed by ESSENCE AI.')]) });
  };
  return page(ctx, { description: 'Supplier bills with a maker-checker approval preview. Payments are disabled.' }, `<div id="ap-body"></div>`, (root) => {
    render(root);
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-approve]');
      if (!b) return;
      const bill = session.payables.find((x) => x.id === b.dataset.id);
      const r = nextApprovalState(bill.state, b.dataset.approve);
      if (r.ok) { bill.state = r.state; audit(b.dataset.approve, bill.id, `${r.state} (session only)`); toast(`${bill.id} is now ${r.state} in this demo session. No payment was made.`); render(root); } else toast(r.reason);
    });
  });
}

export function approvalButtons(id, state) {
  const btn = (action, label, variant = 'ghost') => `<button type="button" class="btn btn--${variant} btn--sm" data-approve="${action}" data-id="${esc(id)}">${label}<span class="visually-hidden"> ${esc(id)}</span></button>`;
  if (state === 'draft' || state === 'returned') return btn('submit', 'Submit');
  if (state === 'submitted') return btn('approve', 'Approve', 'secondary') + btn('return', 'Return') + btn('reject', 'Reject');
  return '';
}

/* ---------------- P&L ---------------- */
function pnl(ctx) {
  const adjustable = OPEX_ASSUMPTIONS.filter((a) => a.min !== a.max);
  const render = (root) => {
    const overrides = Object.fromEntries(adjustable.map((a) => [a.id, Number(root.querySelector(`#pl-${a.id}`).value)]));
    adjustable.forEach((a) => (root.querySelector(`#pl-${a.id}-v`).textContent = `${overrides[a.id]}%`));
    const raw = root.querySelector('#pl-cogs').value.trim();
    const cogsPct = raw === '' ? null : Math.min(90, Math.max(0, Number(raw)));
    const p = planningPnl({ overrides, cogsPct: Number.isFinite(cogsPct) ? cogsPct : null });
    const amt = (x) => (x.amount == null ? missing('Requires validated COGS') : money(x.amount));
    root.querySelector('#pl-body').innerHTML = htmlTable({ caption: 'FY2027 planning P&L (IDR). Not an actual statement.', columns: [{ label: 'Line' }, { label: 'Basis' }, { label: 'Amount', num: true }, { label: 'Status' }],
      rows: [
        ['Net revenue', '2027 target', money(p.revenue.amount), statusPill('planning')],
        ['Cost of goods sold (HPP)', p.cogs.amount == null ? 'BOM cost not validated' : `${cogsPct}% scenario input`, amt(p.cogs), statusPill(p.cogs.status)],
        ['<strong>Gross profit</strong>', 'Revenue − COGS', amt(p.grossProfit), statusPill(p.grossProfit.status)],
        ...p.opex.map((o) => [esc(o.label), `${o.pct}% of net revenue`, money(o.amount), statusPill('planning')]),
        ['Total opex assumptions', `${p.opexPct}% (not a margin)`, money(p.opexTotal), statusPill('planning')],
        ['<strong>Operating result</strong>', 'Gross profit − opex', amt(p.operatingResult), statusPill(p.operatingResult.status)],
      ] });
    root.querySelector('#pl-warn').textContent = p.warning;
  };
  return page(ctx, { description: 'Planning P&L built only from the owner-approved target and cost assumptions. Without validated COGS, profit is intentionally not calculated.' }, `
    ${guardrail('Do not treat 25% as the final margin. COGS is excluded; manufacturing labour must not be double-counted.')}
    <div class="section grid grid--split">
      <div id="pl-body" class="b4-cell"></div>
      ${card('Assumption controls', `${adjustable.map((a) => `<div class="field b4-range"><label for="pl-${a.id}">${esc(a.label)} <output id="pl-${a.id}-v"></output></label><input type="range" id="pl-${a.id}" min="${a.min}" max="${a.max}" step="0.5" value="${a.baseline}" aria-describedby="pl-${a.id}-h"><span class="caption" id="pl-${a.id}-h">NB range ${a.min}–${a.max}% · baseline ${a.baseline}%</span></div>`).join('')}
        <p class="caption">Production labour fixed at 12% (NB baseline).</p>
        <div class="field"><label for="pl-cogs">COGS % scenario (optional)</label><input id="pl-cogs" class="input" inputmode="decimal" placeholder="Leave empty until BOM cost is validated"></div>
        <p class="small" id="pl-warn" role="status" aria-live="polite"></p>`, { eyebrow: 'Scenario inputs · session only' })}
    </div>`, (root) => { render(root); root.addEventListener('input', () => render(root)); });
}

/* ---------------- Balance sheet & cash flow ---------------- */
function balance(ctx) {
  const st = balanceSheetStatus({});
  const groups = ['Asset', 'Liability', 'Equity'];
  return page(ctx, { description: 'Structure preview only. A valid balance sheet requires real assets, liabilities and equity from a posted ledger.' }, `
    ${guardrail(st.reason + ' Values are intentionally left empty.')}
    <div class="section grid grid--3">${groups.map((g) => card(`${g === 'Liability' ? 'Liabilities' : g === 'Equity' ? 'Equity' : 'Assets'}`, htmlTable({ caption: `${g} accounts as of ${DEMO_AS_OF}`, columns: [{ label: 'Account' }, { label: 'Balance', num: true }, { label: 'Status' }], rows: CHART_OF_ACCOUNTS.filter((a) => a.type === g && a.parent).map((a) => [esc(a.name), missing('No actual ledger'), statusPill('missing')]) }), { aside: statusPill('missing') })).join('')}</div>
    <p class="small section">Balance check: <strong>${st.valid ? 'Balanced' : 'Cannot be evaluated'}</strong>. Assets = Liabilities + Equity will be enforced by the future ledger.</p>`);
}

function cashflow(ctx) {
  const rows = [['Operating activities', 'Collections from customers and partners, payments to suppliers and staff'], ['Investing activities', 'Equipment, moulds, tooling'], ['Financing activities', 'Owner capital, loans']];
  return page(ctx, { description: 'Cash flow statement structure. No bank or ledger data is connected, so no cash figures are shown.' }, `
    ${guardrail('The revenue target is not cash. Collection timing, payment terms and inventory build are not modelled yet.')}
    <div class="section">${htmlTable({ caption: 'Cash flow statement FY2027 (structure only)', columns: [{ label: 'Section' }, { label: 'Includes' }, { label: 'Net cash', num: true }, { label: 'Status' }], rows: rows.map(([a, b]) => [a, esc(b), missing('No bank data'), statusPill('missing')]) })}</div>
    <div class="section">${card('Inputs needed before a cash forecast', `<ul class="list">${['Validated COGS / BOM cost per SKU (Batch 2)', 'Partner payment terms and collection history', 'Supplier terms and production lead times', 'Opening bank balance from an actual statement'].map((t) => `<li class="list__row"><span class="list__title">${esc(t)}</span>${pill('Needed', 'warn')}</li>`).join('')}</ul>`, { eyebrow: 'Data readiness' })}</div>`);
}

/* ---------------- Reconciliation ---------------- */
function reconciliation(ctx) {
  const render = (root) => {
    const { results, unmatchedLedger } = reconcile(BANK_LINES, LEDGER_LINES);
    root.querySelector('#rc-body').innerHTML = htmlTable({ caption: 'Bank lines vs ledger (DEMO). Suggestions need a person to confirm.', columns: [{ label: 'Bank line' }, { label: 'Date' }, { label: 'Reference' }, { label: 'Amount', num: true }, { label: 'Ledger match' }, { label: 'State' }, { label: 'Action' }],
      rows: results.map((r) => {
        const b = BANK_LINES.find((x) => x.id === r.bank);
        const confirmed = session.confirmedMatches.has(r.bank);
        const state = confirmed ? pill('Confirmed (session)', 'success') : r.state === 'matched' ? pill('Matched', 'success') : r.state === 'suggested' ? pill('Suggested', 'warn') : pill('Exception', 'warn');
        const action = r.state === 'suggested' && !confirmed ? `<button type="button" class="btn btn--secondary btn--sm" data-confirm="${r.bank}">Confirm match</button>` : r.state === 'exception' ? `<button type="button" class="btn btn--ghost btn--sm" data-investigate="${r.bank}">Investigate</button>` : '';
        return [esc(b.id), esc(b.date), esc(b.ref), money(b.amount), r.ledger ? esc(r.ledger) : '—', state, action];
      }) });
    root.querySelector('#rc-unmatched').textContent = unmatchedLedger.length ? `Ledger lines without a bank line: ${unmatchedLedger.join(', ')}` : 'All ledger lines have a bank counterpart.';
  };
  return page(ctx, { description: 'Deterministic matching by amount and reference. ESSENCE AI may flag exceptions; it never clears them.' }, `<div id="rc-body"></div><p class="small section" id="rc-unmatched"></p>`, (root) => {
    render(root);
    root.addEventListener('click', (e) => {
      const c = e.target.closest('[data-confirm]');
      if (c) { session.confirmedMatches.add(c.dataset.confirm); audit('Confirmed match', c.dataset.confirm); toast('Match confirmed for this session only. No ledger entry was posted.'); render(root); }
      const i = e.target.closest('[data-investigate]');
      if (i) { const b = BANK_LINES.find((x) => x.id === i.dataset.investigate); openDrawer(b.id, `${guardrail('Exception review preview.')}<dl class="b4-dl"><div><dt>Amount</dt><dd>${money(b.amount)}</dd></div><div><dt>Reference</dt><dd>${esc(b.ref)}</dd></div><div><dt>Rule result</dt><dd>No ledger line with the same amount</dd></div></dl><p class="small" style="margin-top:12px">Possible causes (AI draft, unverified): bank fee, unrecorded small sale, or customer overpayment. A finance user must decide.</p><div class="row" style="margin-top:16px">${lockedButton('Create adjusting journal', 'Adjusting journals cannot be created from AI suggestions in Batch 4.')}</div>`, { eyebrow: 'Reconciliation exception · DEMO', mount: wireLocked }); }
    });
  });
}

/* ---------------- Approval queue ---------------- */
function approvals(ctx) {
  const items = () => [
    ...session.journals.map((j) => ({ type: 'Journal', id: j.id, title: j.memo, amount: validateJournal(j.lines).debit, ref: j })),
    ...session.payables.map((b) => ({ type: 'Supplier bill', id: b.id, title: b.party, amount: b.amount, ref: b })),
  ];
  const render = (root) => {
    const t = root.querySelector('#aq-t').value;
    const st = root.querySelector('#aq-s').value;
    const list = items().filter((i) => (t === 'all' || i.type === t) && (st === 'all' || i.ref.state === st));
    root.querySelector('#aq-body').innerHTML = htmlTable({ caption: 'Approval queue (DEMO). Decisions are stored in this session only.', empty: 'The queue is empty for this filter.', columns: [{ label: 'Item' }, { label: 'Type' }, { label: 'Description' }, { label: 'Amount', num: true }, { label: 'State' }, { label: 'Decision' }],
      rows: list.map((i) => [esc(i.id), esc(i.type), esc(i.title), money(i.amount), statePill(i.ref.state), approvalButtons(i.id, i.ref.state) || '<span class="caption">Closed</span>']) });
  };
  return page(ctx, { description: 'Maker-checker preview for journals and supplier bills. Approving here changes a demo state; nothing is posted or paid.' }, `
    <div class="b4-toolbar">${select('aq-t', 'Type', [['all', 'All types'], ['Journal', 'Journals'], ['Supplier bill', 'Supplier bills']], 'all')}${select('aq-s', 'State', [['submitted', 'Awaiting decision'], ['all', 'All states'], ['draft', 'Draft'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['returned', 'Returned']], 'submitted')}</div>
    <div id="aq-body"></div>`, (root) => {
    render(root);
    root.addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-approve]');
      if (!b) return;
      const it = items().find((x) => x.id === b.dataset.id);
      const r = nextApprovalState(it.ref.state, b.dataset.approve);
      if (r.ok) { it.ref.state = r.state; audit(b.dataset.approve, it.id, `${r.state} (session only)`); toast(`${it.id}: ${r.state} in this demo session. Not executed.`); render(root); } else toast(r.reason);
    });
  });
}

function auditTrail(ctx) {
  return page(ctx, { description: 'Preview of the audit trail. Entries from your demo actions appear here for this session and are lost on reload.' }, `
    ${htmlTable({ caption: 'Audit trail (session only, DEMO)', columns: [{ label: 'Time' }, { label: 'Actor' }, { label: 'Action' }, { label: 'Target' }, { label: 'Result' }], rows: auditLog().map((a) => [esc(a.at), esc(a.actor), esc(a.action), esc(a.target), esc(a.result)]) })}
    <p class="caption section">A production audit log will be append-only, server-side and tamper-evident.</p>`);
}

export const FINANCE_PAGES = { overview, coa, ledger, receivables, payables, pnl, balance, cashflow, reconciliation, approvals, audit: auditTrail };

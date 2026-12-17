// ESSENCE Batch 4 — F10 Finance planning maths (deterministic, DEMO/PLANNING only, nothing is posted).
// The 2027 plan is owned by Batch 1 (src/data/plan.js); Batch 4 reuses it rather than keeping a shadow copy.
import { MONTHLY_PLAN_MILLIONS, MONTHS } from '../../../data/plan.js';

export { MONTHS };
/** NB: 2027 Your Love Scent NET Jaens revenue targets, IDR million. Not retail GMV. */
export const NET_REVENUE_TARGET_2027_MIO = Object.freeze([...MONTHLY_PLAN_MILLIONS]);
export const MIO = 1_000_000;

/** NB planning opex assumptions as % of net revenue, with allowed range. COGS is NOT included. */
export const OPEX_ASSUMPTIONS = Object.freeze([
  { id: 'production_labor', label: 'Production labor', baseline: 12, min: 12, max: 12, note: 'Do not double-count with manufacturing labor inside COGS.' },
  { id: 'sales_labor', label: 'Sales labor', baseline: 4, min: 3, max: 5 },
  { id: 'overhead', label: 'Overhead', baseline: 5, min: 4, max: 6 },
  { id: 'shipping_subsidy', label: 'Shipping subsidy', baseline: 4, min: 3, max: 5 },
]);

export function annualTarget(targets = NET_REVENUE_TARGET_2027_MIO) {
  return targets.reduce((a, v) => a + v, 0) * MIO;
}

export function cumulativeTargets(targets = NET_REVENUE_TARGET_2027_MIO) {
  let run = 0;
  return targets.map((v, i) => { run += v; return { month: MONTHS[i], monthly: v * MIO, cumulative: run * MIO }; });
}

export function quarterTargets(targets = NET_REVENUE_TARGET_2027_MIO) {
  return [0, 1, 2, 3].map((q) => ({ quarter: `Q${q + 1}`, value: targets.slice(q * 3, q * 3 + 3).reduce((a, v) => a + v, 0) * MIO }));
}

function clampPct(a, v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return a.baseline;
  return Math.min(a.max, Math.max(a.min, n));
}

/**
 * Planning P&L. COGS is unknown until validated, so gross profit and operating
 * result are returned as null (never a fabricated number). Pass a validated
 * cogsPct only when the owner supplies one; it is then labelled scenario.
 */
export function planningPnl({ revenue = annualTarget(), overrides = {}, cogsPct = null } = {}) {
  const opex = OPEX_ASSUMPTIONS.map((a) => {
    const pct = clampPct(a, overrides[a.id] ?? a.baseline);
    return { id: a.id, label: a.label, pct, amount: Math.round(revenue * pct / 100), status: 'planning' };
  });
  const opexPct = opex.reduce((s, o) => s + o.pct, 0);
  const opexTotal = opex.reduce((s, o) => s + o.amount, 0);
  const cogsKnown = cogsPct != null && Number.isFinite(Number(cogsPct));
  const cogs = cogsKnown ? Math.round(revenue * Number(cogsPct) / 100) : null;
  return {
    revenue: { amount: revenue, status: 'planning' },
    cogs: { amount: cogs, status: cogsKnown ? 'scenario' : 'missing' },
    grossProfit: { amount: cogsKnown ? revenue - cogs : null, status: cogsKnown ? 'scenario' : 'missing' },
    opex, opexPct, opexTotal,
    operatingResult: { amount: cogsKnown ? revenue - cogs - opexTotal : null, status: cogsKnown ? 'scenario' : 'missing' },
    warning: cogsKnown ? 'Scenario only: COGS % is an input, not a validated cost.' : 'COGS not validated: profit cannot be calculated. Opex % is not a margin.',
  };
}

/** Balance sheet: no actual assets/liabilities/equity supplied, so nothing balances and nothing is shown. */
export function balanceSheetStatus(sections) {
  const hasAll = ['assets', 'liabilities', 'equity'].every((k) => sections?.[k]?.status === 'actual' && Number.isFinite(sections[k].amount));
  if (!hasAll) return { valid: false, reason: 'No actual assets, liabilities and equity supplied.' };
  const diff = sections.assets.amount - sections.liabilities.amount - sections.equity.amount;
  return { valid: diff === 0, reason: diff === 0 ? 'Balanced' : `Out of balance by ${diff}` };
}

/** Double-entry check for a DRAFT journal (preview only; never posted). */
export function validateJournal(lines) {
  const errors = [];
  if (!Array.isArray(lines) || lines.length < 2) errors.push('A journal needs at least two lines.');
  let debit = 0, credit = 0;
  (lines || []).forEach((l, i) => {
    const d = Number(l.debit) || 0, c = Number(l.credit) || 0;
    if (!l.account) errors.push(`Line ${i + 1}: account required.`);
    if (d < 0 || c < 0) errors.push(`Line ${i + 1}: negative amount.`);
    if (d > 0 && c > 0) errors.push(`Line ${i + 1}: use either debit or credit, not both.`);
    if (d === 0 && c === 0) errors.push(`Line ${i + 1}: amount required.`);
    debit += d; credit += c;
  });
  if (debit !== credit) errors.push(`Not balanced: debit ${debit} vs credit ${credit}.`);
  return { balanced: debit === credit && debit > 0, debit, credit, errors, postable: false };
}

export const AGING_BUCKETS = ['Current', '1–30', '31–60', '61–90', '90+'];
export function agingBucket(dueDate, asOf) {
  const days = Math.floor((new Date(asOf) - new Date(dueDate)) / 86_400_000);
  if (days <= 0) return 'Current';
  if (days <= 30) return '1–30';
  if (days <= 60) return '31–60';
  if (days <= 90) return '61–90';
  return '90+';
}
export function agingSummary(items, asOf) {
  const out = Object.fromEntries(AGING_BUCKETS.map((b) => [b, 0]));
  for (const it of items) if (it.status !== 'paid') out[agingBucket(it.due, asOf)] += it.amount;
  return out;
}

/** Match bank lines to ledger lines by exact amount and reference (deterministic, suggestion only). */
export function reconcile(bankLines, ledgerLines) {
  const used = new Set();
  const results = bankLines.map((b) => {
    const m = ledgerLines.find((l) => !used.has(l.id) && l.amount === b.amount && (l.ref === b.ref));
    if (m) { used.add(m.id); return { bank: b.id, ledger: m.id, state: 'matched' }; }
    const near = ledgerLines.find((l) => !used.has(l.id) && l.amount === b.amount);
    if (near) return { bank: b.id, ledger: near.id, state: 'suggested' };
    return { bank: b.id, ledger: null, state: 'exception' };
  });
  const unmatchedLedger = ledgerLines.filter((l) => !used.has(l.id) && !results.some((r) => r.ledger === l.id)).map((l) => l.id);
  return { results, unmatchedLedger };
}

/** Approval workflow transitions (UI-only state machine; nothing executes). */
const TRANSITIONS = { draft: ['submitted'], submitted: ['approved', 'rejected', 'returned'], returned: ['submitted'], approved: [], rejected: [] };
export function nextApprovalState(current, action) {
  const map = { submit: 'submitted', approve: 'approved', reject: 'rejected', return: 'returned' };
  const to = map[action];
  if (!to || !(TRANSITIONS[current] || []).includes(to)) return { ok: false, state: current, reason: `Cannot ${action} from ${current}.` };
  return { ok: true, state: to, executed: false };
}

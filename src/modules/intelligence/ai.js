/**
 * Batch 4 knowledge for the ESSENCE AI Copilot mock (F10–F13).
 * Deterministic, local, no model and no writes. Anything that would post to the ledger,
 * contact customers or launch a campaign returns a blocked approval draft instead.
 */
import { money, moneyShort } from '../../data/format.js';
import { annualTarget, planningPnl, quarterTargets, agingSummary } from './logic/finance.js';
import { eligibleAudience, splitProfiles } from './logic/crm.js';
import { checkCampaign } from './logic/marketing.js';
import { scenarioSeries, filterAlerts } from './logic/executive.js';
import { RECEIVABLES, CUSTOMERS, CAMPAIGNS, ALERTS, DEMO_AS_OF, STOCK_SNAPSHOT } from './data/mock.js';
import { PRODUCTS } from '../../data/catalog.js';

const has = (q, words) => words.some((w) => q.includes(w));

const ACTIONS = [
  { id: 'post-journal', words: ['post journal', 'posting jurnal', 'post jurnal', 'post the journal', 'record journal', 'catat jurnal'],
    title: 'Draft journal · requires approval', rows: [['Action', 'Post journal to ledger'], ['Validation', 'Double-entry check only'], ['Status', 'Not posted (demo)']],
    note: 'Posting is disabled in Batch 4: AI never writes to the ledger. A future backend needs role policy, approval, audit and idempotency.' },
  { id: 'contact', words: ['send message', 'kirim pesan', 'send email', 'kirim email', 'send whatsapp', 'kirim wa', 'blast', 'contact customer', 'hubungi pelanggan'],
    title: 'Customer message · requires approval', rows: [['Action', 'Outbound message'], ['Consent check', 'Required per channel'], ['Status', 'Not sent (demo)']],
    note: 'Sending is disabled: no messaging provider is connected and opted-out customers are always excluded.' },
  { id: 'launch', words: ['launch campaign', 'publish campaign', 'luncurkan', 'terbitkan', 'start campaign', 'jalankan kampanye', 'publish'],
    title: 'Campaign launch · requires approval', rows: [['Action', 'Publish campaign'], ['Checks', 'Consent, stock, pricing, no stacking'], ['Status', 'Not published (demo)']],
    note: 'Publishing is disabled: no ad or marketing platform is connected in Batch 4.' },
];

const TOPICS = [
  { id: 'pnl', words: ['laba rugi', 'p&l', 'profit and loss', 'profit & loss', 'cogs', 'hpp'] },
  { id: 'balance', words: ['neraca', 'balance sheet', 'cash flow', 'arus kas', 'aset', 'asset', 'liabilit', 'equity', 'ekuitas'] },
  { id: 'ar', words: ['piutang', 'receivable', 'aging', 'overdue', 'jatuh tempo', 'hutang', 'payable', 'invoice'] },
  { id: 'ledger', words: ['jurnal', 'journal', 'ledger', 'coa', 'chart of account', 'akun', 'rekonsiliasi', 'reconcil'] },
  { id: 'crm', words: ['pelanggan', 'customer', 'segment', 'segmen', 'consent', 'loyal', 'win-back', 'retensi', 'retention', 'crm'] },
  { id: 'campaign', words: ['campaign', 'kampanye', 'promo', 'roas', 'iklan', ' ads ', 'creative', 'audience', 'marketing'] },
  { id: 'exec', words: ['skenario', 'scenario', 'alert', 'peringatan', 'brief', 'executive', 'ceo', 'strateg', 'eksekutif'] },
];

export function detectIntelligenceIntent(query) {
  const q = ` ${String(query).toLowerCase()} `;
  return ACTIONS.find((a) => has(q, a.words))?.id ?? TOPICS.find((t) => has(q, t.words))?.id ?? null;
}

/** Returns a response for Batch 4 topics, or null so the Batch 1 engine can answer. */
export function respondIntelligence(query, ctx = {}) {
  const intent = detectIntelligenceIntent(query);
  if (!intent) return null;
  const action = ACTIONS.find((a) => a.id === intent);
  if (action) {
    return { intent, text: 'I prepared a draft for human review. Nothing has been executed: in ESSENCE, AI may classify, draft and flag exceptions, but only an approved, audited workflow can act, and that does not exist in this demo.', approval: { title: action.title, rows: action.rows, note: action.note } };
  }
  const where = ctx.page ? ` (${ctx.module?.name} › ${ctx.page.name})` : '';
  switch (intent) {
    case 'pnl': {
      const p = planningPnl();
      return { intent, text: `Planning P&L${where}:\n• Net revenue target 2027: ${moneyShort(p.revenue.amount)} (planning, not actual)\n• Opex assumptions: ${p.opexPct}% ≈ ${moneyShort(p.opexTotal)}\n• COGS: not validated, so gross profit and operating result stay MISSING.\nThe 25% opex is not a margin. I won't estimate profit until validated COGS and ledger data exist.` };
    }
    case 'balance':
      return { intent, text: 'No actual assets, liabilities, equity or bank balances have been supplied, so the balance sheet and cash flow are shown as MISSING. A valid balance sheet needs a real ledger; I will not fabricate one.' };
    case 'ar': {
      const a = agingSummary(RECEIVABLES, DEMO_AS_OF);
      const late = Object.entries(a).filter(([k, v]) => k !== 'Current' && v > 0).map(([k, v]) => `• ${k} days: ${money(v)}`).join('\n');
      return { intent, text: `Demo receivables aging as of ${DEMO_AS_OF}:\n• Current: ${money(a.Current)}\n${late}\nThese are sample invoices, not real balances. Reminders would need approval and consent.` };
    }
    case 'ledger':
      return { intent, text: 'The ledger screens show DEMO journals. Each draft is checked for double entry (debits = credits), but nothing is posted. Bank reconciliation suggests matches by amount and reference; a person must confirm every match.' };
    case 'crm': {
      const { consumers } = splitProfiles(CUSTOMERS);
      const e = eligibleAudience(consumers, 'email');
      return { intent, text: `Sample CRM${where}: ${consumers.length} consumer profiles (partners kept separate). Email consent: ${e.eligible.length} eligible, ${e.excluded.length} excluded (no consent or opted out). Segments: new, returning, VIP, dormant, prospect. All profiles are fictional DEMO records.` };
    }
    case 'campaign': {
      const ctxData = { customers: CUSTOMERS, stock: STOCK_SNAPSHOT, skus: PRODUCTS.map((x) => ({ id: x.sku })) };
      const lines = CAMPAIGNS.map((c) => { const r = checkCampaign(c, ctxData); return `• ${c.name}: ${r.ok ? 'passes checks' : `${r.blocking.length} blocking issue(s)`}`; }).join('\n');
      return { intent, text: `Campaign checks (demo):\n${lines}\nROAS is not calculated: there is no real ad spend or attributed revenue. Publishing is disabled.` };
    }
    case 'exec': {
      const q = quarterTargets().map((x) => `${x.quarter} ${moneyShort(x.value)}`).join(' · ');
      const high = filterAlerts(ALERTS, { severity: 'high' }).map((x) => `• ${x.title}`).join('\n');
      return { intent, text: `Executive brief (scenario, not actual):\n• 2027 target ${moneyShort(annualTarget())}: ${q}\n• Conservative scenario: ${moneyShort(scenarioSeries('conservative').total)}\nHigh alerts:\n${high}\nConfidence: low, because no live sources are connected.` };
    }
    default:
      return null;
  }
}

export const WORKSPACE_SUGGESTIONS = {
  finance: ['Ringkasan laba rugi', 'AR aging', 'Post journal'],
  crm: ['Segmentasi pelanggan', 'Send message to dormant customers'],
  marketing: ['Campaign checks', 'Launch campaign'],
  executive: ['Executive brief', 'Strategic alerts'],
};

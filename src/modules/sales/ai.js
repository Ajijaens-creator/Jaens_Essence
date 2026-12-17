/**
 * Batch 3 contextual copilot intents (Sales, Partner and Dropship Copilot). MOCK ONLY:
 * scripted answers from local demo data, no model, no network, no writes.
 * Returns null when the query is not a Batch 3 topic so the Batch 1 engine answers instead.
 */
import { findTier } from '../../data/partners.js';
import { findProduct } from '../../data/catalog.js';
import { money, pct } from '../../data/format.js';
import { draftOrder, reorderSuggestion, walletSummary } from './logic.js';
import { DAILY_SALES, DROPSHIP_ORDERS, PARTNER_STOCK, REFERRAL_LINKS, RETAIL_CUSTOMERS } from './fixtures.js';

const SALES_PORTALS = ['commerce', 'distributor', 'agent', 'dropship'];
const has = (q, words) => words.some((w) => q.includes(w));

export function salesRespond(query, ctx = {}) {
  const portal = ctx.portal;
  if (!portal || !SALES_PORTALS.includes(portal.id)) return null;
  const q = ` ${String(query).toLowerCase()} `;
  const tier = portal.tier ? findTier(portal.tier) : null;

  if (has(q, ['reorder', 'restock', 'isi ulang stok']) && PARTNER_STOCK[portal.id]) {
    const stock = PARTNER_STOCK[portal.id]; const sales = DAILY_SALES[portal.id];
    const lines = Object.keys(sales).map((sku) => ({ sku, qty: reorderSuggestion({ onHand: stock[sku] ?? 0, dailySales: sales[sku] }).qty })).filter((l) => l.qty);
    const d = draftOrder(lines, tier);
    return {
      intent: 'reorder',
      text: `Recommended reorder to cover 30 days of sample sales (${tier.name}, ${pct(tier.rate)} off):\n${lines.map((l) => `• ${findProduct(l.sku).name}: ${l.qty} units`).join('\n')}\nUse “Recommended reorder” on the Purchase page to load it into a draft. Sales rates are simulated.`,
      approval: { title: 'Draft purchase order · requires your confirmation', rows: [['Lines', String(lines.length)], ['Invoice (prepaid)', money(d.total)], ['Status', 'Not submitted (demo)']], note: 'No PO is created; prepayment and allocation are not connected.' },
    };
  }
  if (has(q, ['wallet', 'balance', 'saldo', 'earned', 'eligible', 'commission balance', 'payout be'])) {
    const ledger = DROPSHIP_ORDERS.map((o) => ({ ...o, commission: draftOrder(o.lines, findTier('dropship')).commissionAccrued }));
    const w = walletSummary(ledger);
    return { intent: 'wallet', text: `Your simulated commission:\n• Earned to date: ${money(w.earned)}\n• Pending (shipping or in return window): ${money(w.pending)}\n• Eligible, awaiting payout: ${money(w.eligible)}\n• Paid: ${money(w.paid)}\nEarned is not the same as paid. Payouts need Finance approval and are not implemented in this demo.` };
  }
  if (has(q, ['referral', 'attribution', 'atribusi', 'link performs', 'best link'])) {
    const best = [...REFERRAL_LINKS].sort((a, b) => b.orders / b.clicks - a.orders / a.clicks)[0];
    return { intent: 'referral', text: `Best converting link (sample): “${best.label}” at ${((best.orders / best.clicks) * 100).toFixed(1)}%.\nAttribution rule (proposed): one source per order; a typed referral code wins over a link click; wholesale partners buying stock never earn referral commission. Counts are simulated.` };
  }
  if (has(q, ['follow-up', 'follow up', 'followup', 'tindak lanjut'])) {
    const list = RETAIL_CUSTOMERS.filter((c) => c.segment === 'At risk');
    return { intent: 'followup', text: `Customers worth a gentle follow-up (sample):\n${list.map((c) => `• ${c.name}: last bought ${c.favourite} on ${c.last}${c.consent ? '' : ' (no marketing consent, do not contact)'}`).join('\n')}\nI can only draft messages; sending needs approval and no messaging channel is connected.` };
  }
  if (has(q, ['upsell', 'cross-sell', 'basket'])) {
    return { intent: 'upsell', text: 'For a basket with a single body product, suggest the Skin & Scent Ritual (Rp349.000): it adds Body Scrub and Body Mist and saves versus buying separately. Suggestions are scripted examples, not a trained model.' };
  }
  if (has(q, ['difference', 'beda', 'commission vs', 'discount vs', 'explain partner margin'])) {
    return { intent: 'tier-explain', text: `Stock partners buy at a wholesale discount (40/35/30/25/20%) and keep the resale margin. Dropship sellers hold no stock: the customer pays retail to ESSENCE and the seller earns a 15% commission after delivery. The two are never combined on one order. Rates are planning inputs pending Owner approval.` };
  }
  return null;
}

/** Module-aware copilot chips for the four sales portals (used by app/ai-mock.js `suggestions`). */
const CHIPS = {
  commerce: { pos: ['Suggest an upsell for this basket', 'Explain partner margin'], marketplace: ['Which orders need follow-up today?'], crm: ['Suggest customer follow-ups'], campaigns: ['Suggest an upsell for this basket'], payments: ['Explain the refund approval flow'], reports: ['Explain partner margin'] },
  distributor: { reorder: ['Recommend my reorder'], stock: ['Recommend my reorder'], targets: ['Explain partner margin'], sales: ['Explain partner margin'] },
  agent: { buy: ['Recommend my reorder'], inventory: ['Recommend my reorder'], orders: ['Explain partner margin'], targets: ['Explain partner margin'], customers: ['Suggest customer follow-ups'] },
  dropship: { referrals: ['Which link performs best?'], orders: ['Which link performs best?'], wallet: ['Explain my commission balance'], payouts: ['Explain my commission balance', 'Request payout'], tracking: ['Explain my commission balance'] },
};
export const salesSuggestions = (portalId, moduleId) => CHIPS[portalId]?.[moduleId] ?? null;

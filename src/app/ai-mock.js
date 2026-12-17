/**
 * ESSENCE AI Copilot — MOCK engine (Batch 1).
 * Deterministic keyword intents over the local demo dataset.
 * No model API calls, no network, no secrets, no writes. Sensitive actions only ever
 * produce a draft that "requires human approval" and cannot be executed in this prototype.
 */
import { PRODUCTS, BUNDLES, bundleValue } from '../data/catalog.js';
import { TIERS, findTier, partnerPrice } from '../data/partners.js';
import { REVENUE_TARGET_2027, MONTHLY_PLAN_MILLIONS, MONTHS, COST_ASSUMPTIONS, costOf } from '../data/plan.js';
import { money, moneyShort, pct } from '../data/format.js';
import { LOTS, ORDERS, OPS_BUNDLES, OPS_SINGLES, RECEIPTS } from '../data/operations.js';
import { bundleCost, explodeOrder, expiryBand, fefo, receiptVariance, reorderSuggestions, unitHpp } from '../data/operations-calc.js';
import { salesRespond, salesSuggestions } from '../modules/sales/ai.js';
import { respondIntelligence, WORKSPACE_SUGGESTIONS } from '../modules/intelligence/ai.js';
import { respondPlatform, PLATFORM_SUGGESTIONS } from '../modules/platform/ai.js';
import { APPROVERS, RESOURCES, SCOPES } from '../data/roles.js';
import { roleDataset } from '../data/role-demo.js';
import { decide } from './policy.js';

const has = (q, words) => words.some((w) => q.includes(w));

const INTENTS = [
  { id: 'access', words: ['access', 'akses', 'permission', 'izin', ' role', 'peran', 'can i ', 'approval', 'approve', 'persetujuan'] },
  { id: 'work', words: ['task', 'tugas', 'pick list', 'late', 'shift', 'queue', 'antrian'] },
  { id: 'integration', words: ['integration', 'integrasi', 'connector', ' api'] },
  { id: 'payment', words: ['payout', 'bayar', 'payment', 'transfer', 'refund', 'cairkan', 'withdraw', 'tarik'] },
  // Batch 2 operations intents (placed before `order` so "reorder" is not read as a new order)
  { id: 'reorder', words: ['reorder', 'low stock', 'stok menipis', 'restock suggestion', 'stok rendah'] },
  { id: 'expiry', words: ['expir', 'kedaluwarsa', 'fefo', ' lot ', ' lots', 'batch '] },
  { id: 'hpp', words: ['hpp', 'cogs', 'harga pokok'] },
  { id: 'receiving', words: ['receiv', 'penerimaan', ' qc', 'quality', 'invoice', 'faktur', 'match'] },
  { id: 'fulfil', words: ['fulfil', 'pick', 'pack', 'kirim', 'ship', 'resi', 'return', 'retur', 'track'] },
  { id: 'order', words: ['order', 'pesan', 'checkout', 'beli', 'buy', 'purchase', 'restock', 'po '] },
  { id: 'bundle', words: ['bundle', 'ritual', 'paket', 'bom'] },
  { id: 'tier', words: ['tier', 'partner', 'diskon', 'discount', 'komisi', 'commission', 'distributor', 'agen', 'agent', 'reseller', 'dropship', 'margin'] },
  { id: 'stock', words: ['stok', 'stock', 'inventory', 'inventori', 'gudang', 'warehouse'] },
  { id: 'cost', words: ['biaya', 'cost', 'overhead', 'expense', 'profit', 'laba'] },
  { id: 'sales', words: ['sales', 'penjualan', 'jual', 'omzet', 'revenue', 'target', 'pendapatan', 'forecast'] },
  { id: 'price', words: ['harga', 'price', 'produk', 'product', 'catalog', 'katalog', 'sku', 'lotion', 'scrub', 'mist', 'wash', 'shampoo', 'conditioner'] },
  { id: 'help', words: ['help', 'bantu', 'bisa apa', 'what can', 'hello', 'halo', 'hai', 'hi '] },
];

export function detectIntent(query) {
  const q = ` ${String(query).toLowerCase()} `;
  return INTENTS.find((i) => has(q, i.words))?.id ?? 'fallback';
}

/**
 * @param {string} query
 * @param {{ portal?: {id:string,name:string,tier?:string}, module?: {name:string} }} ctx
 * @returns {{ intent: string, text: string, approval?: { title: string, rows: [string,string][], note: string } }}
 */
export function respond(query, ctx = {}) {
  const role = ctx.role ?? null;
  const intent = detectIntent(query);
  // Role demo: partner roles price at their own tier (e.g. Distributor Berkembang 35%, not the portal default).
  const portal = role?.tier && ctx.portal ? { ...ctx.portal, tier: role.tier } : ctx.portal;
  const roleIntent = ['access', 'work'].includes(intent);
  if (!roleIntent) {
    const sales = salesRespond(query, { ...ctx, portal }); // Batch 3 contextual intents (sales portals only)
    if (sales) return sales;
    const platform = respondPlatform(query, ctx); // Batch 5 (F14–F15) platform workspaces only
    if (platform) return platform;
  }
  const inManagement = !ctx.portal || ctx.portal.id === 'management';
  const b4 = roleIntent || intent === 'integration' || !inManagement || intent === 'payment' || intent === 'order' ? null : respondIntelligence(query, ctx);
  if (b4) return b4;
  const tierId = role ? role.tier : portal?.tier;
  const tier = tierId ? findTier(tierId) : null;
  const perm = (resource) => { const d = decide(role, resource, 'create'); return d.effect === 'allow' ? 'Allowed (draft)' : d.effect === 'approval' ? `Request → ${d.approver}` : 'Not permitted for your role'; };
  const where = portal ? `${portal.name}${ctx.module && ctx.module.id !== 'overview' ? ` › ${ctx.module.name}` : ''}` : 'ESSENCE';

  switch (intent) {
    case 'access': {
      if (!role) return { intent, text: 'No role is active. Pick a role with the role switcher to see what it may do.' };
      const allowed = role.policies.filter((x) => x.actions.some((a) => !x.approval.includes(a))).map((x) => RESOURCES[x.resource].label);
      const gated = role.policies.filter((x) => x.approval.length).map((x) => `• ${RESOURCES[x.resource].label}: ${x.approval.join(', ')} → ${APPROVERS[x.resource]}`);
      return { intent, text: `As ${role.name} (scope: ${SCOPES[role.scope].label}) this preview lets you work on: ${allowed.join(', ') || 'nothing directly'}.\n${gated.length ? `Requests that need approval:\n${gated.join('\n')}` : 'None of your actions need someone else’s approval.'}\nEverything else is denied by default. This is a UI preview — the real permission check must happen on the server.` };
    }
    case 'work': {
      if (!role) return { intent, text: 'Pick a role to see its work queue.' };
      const ds = roleDataset(role.queue, {});
      const top = ds.rows.slice(0, 3).map((r) => `• ${r[ds.columns[0].key]} — ${r.status?.label ?? ''}`).join('\n');
      return { intent, text: `Your ${ds.title.toLowerCase()} (sample data):\n${top}\nOpen a row on your dashboard to see details. I can't change these records.` };
    }
    case 'integration':
      return { intent, text: 'No integration is connected in this demo: payment gateway, marketplaces, couriers, WhatsApp, AI model and accounting are all listed as “Not connected”. Connecting any of them needs Owner approval and a backend.' };
    case 'sales': {
      const q1 = MONTHLY_PLAN_MILLIONS.slice(0, 3).reduce((a, b) => a + b, 0);
      const peak = Math.max(...MONTHLY_PLAN_MILLIONS);
      return { intent, text: `2027 Your Love Scent net revenue target is ${moneyShort(REVENUE_TARGET_2027)} (testing scenario).\n• Q1 plan: Rp${q1} jt\n• Peak month: ${MONTHS[MONTHLY_PLAN_MILLIONS.indexOf(peak)]} at Rp${peak} jt\nThis is a planning assumption, not actual sales — no sales data is connected in Batch 1.` };
    }
    case 'cost': {
      const lines = COST_ASSUMPTIONS.map((c) => `• ${c.label}: ${pct(c.pct)} ≈ ${moneyShort(costOf(c.pct))}`).join('\n');
      const total = COST_ASSUMPTIONS.reduce((s, c) => s + c.pct, 0);
      return { intent, text: `Planning cost assumptions on the Rp2 M target:\n${lines}\nTotal ${pct(total)} of net revenue. These are assumptions, not verified financial actuals.` };
    }
    case 'stock':
      return { intent, text: `9 SKUs are configured (6 singles, 3 rituals). Stock levels you see in ${where} are simulated samples — real inventory is not connected yet, so I can't confirm actual quantities.` };
    case 'price': {
      const list = PRODUCTS.map((p) => {
        if (!tier) return `• ${p.name}: ${money(p.price)}`;
        const { price, earn } = partnerPrice(p.price, tier);
        return tier.kind === 'commission' ? `• ${p.name}: ${money(p.price)} → commission ${money(earn)}` : `• ${p.name}: ${money(p.price)} → your price ${money(price)}`;
      }).join('\n');
      return { intent, text: `${tier ? `${tier.name} view (${tier.kind === 'commission' ? `${pct(tier.rate)} commission` : `${pct(tier.rate)} discount`}):` : 'Retail planning prices:'}\n${list}\nPrices are planning inputs, not an approved launch price list.` };
    }
    case 'bundle': {
      const list = BUNDLES.map((b) => { const v = bundleValue(b); return `• ${b.name} (${b.size}): ${money(b.price)} — saves ${money(v.saving)} vs. separate`; }).join('\n');
      return { intent, text: `Ritual bundles:\n${list}\nBundle composition is a demo assumption pending Owner confirmation.` };
    }
    case 'tier': {
      const relevant = tier ? TIERS.filter((t) => t.portal === tier.portal) : TIERS;
      const list = relevant.map((t) => `• ${t.name}: ${t.kind === 'commission' ? `${pct(t.rate)} commission, no minimum` : `${pct(t.rate)} discount, min ${moneyShort(t.minPurchase)}`}${t.proposed ? ' (proposed)' : ''}`).join('\n');
      return { intent, text: `Partner tiers${tier ? ` for ${portal.name}` : ''}:\n${list}\nInitial purchase can be cumulative within 30 days; tiers are evaluated quarterly. Wholesale discounts and dropship commissions never stack on one transaction. Rates are planning inputs pending Owner approval.` };
    }
    case 'order': {
      const item = BUNDLES[0];
      const unit = tier && tier.kind === 'discount' ? partnerPrice(item.price, tier).price : item.price;
      return {
        intent,
        text: `I've prepared a draft order for review. Nothing has been created — in ESSENCE, actions that create records need human approval, and this demo cannot execute them.`,
        approval: {
          title: 'Draft order · requires approval',
          rows: [['Item', `${item.name} × 1`], ['Price basis', tier ? tier.name : 'Retail'], ['Total', money(unit)], ...(role ? [['Your permission', perm(tier && tier.kind === 'discount' ? 'partner_orders' : 'sales')]] : []), ['Status', 'Not submitted (demo)']],
          note: 'Approve is disabled in Batch 1: no order, stock or payment record will be written.',
        },
      };
    }
    case 'payment':
      return {
        intent,
        text: `Payments, payouts and refunds are sensitive actions. ESSENCE AI will never move money on its own — every such action needs explicit human approval, and in this Batch 1 demo they are disabled entirely.`,
        approval: {
          title: 'Sensitive action · blocked in demo',
          rows: [['Requested', 'Financial transaction'], ['Policy', 'Human approval required'], ...(role ? [['Your permission', perm('payouts')]] : []), ['Status', 'Not executed']],
          note: 'No payment provider, wallet or bank is connected.',
        },
      };
    case 'reorder': {
      const r = reorderSuggestions();
      const list = r.map((x) => `• ${x.name}: ${x.available} available (reorder point ${x.reorderPoint}) → suggest ${x.qty} units ≈ ${money(x.cost)}`).join('\n');
      return {
        intent,
        text: `Reorder suggestions from the demo stock (rule: order up to 2 × reorder point, rounded to 10):\n${list}\nThe quantities come from a deterministic rule; I only explain them. A purchase order needs human approval.`,
        approval: {
          title: 'Draft PO · requires approval',
          rows: [['Supplier', 'Maklon Partner A (demo)'], ['Lines', String(r.length)], ['Total', money(r.reduce((a, x) => a + x.cost, 0))], ['Status', 'Not submitted (demo)']],
          note: 'Approve is disabled in this demo: no purchase order is created or sent.',
        },
      };
    }
    case 'expiry': {
      const soon = fefo(LOTS).filter((l) => expiryBand(l.expiry) !== 'ok');
      const list = soon.map((l) => `• ${OPS_SINGLES.find((p) => p.sku === l.sku)?.name} ${l.lot}: expires ${l.expiry} (${l.onHand} on hand)`).join('\n') || '• No lots expire within 180 days.';
      return { intent, text: `Lots expiring within 180 days (demo data, FEFO order):\n${list}\nPick these first. Write-offs or promotions need approval.` };
    }
    case 'hpp': {
      const singles = OPS_SINGLES.slice(0, 3).map((p) => `• ${p.name}: ${money(p.baseHpp)} + box Rp3.000 = ${money(unitHpp(p))}`).join('\n');
      const bundles = OPS_BUNDLES.map((b) => { const c = bundleCost(b); return `• ${b.name}: components ${money(c.components)} + gift box ${money(c.giftBox)} = ${money(c.total)} (margin ${pct(c.ratio)})`; }).join('\n');
      return { intent, text: `HPP rule (NB-JE-OS-B2-001): single = base HPP + one individual box; bundle = components with their boxes + ONE gift box.\n${singles}\n${bundles}\nPlanning figures from the demo dataset, not verified costs.` };
    }
    case 'receiving': {
      const v = receiptVariance(RECEIPTS[0]).filter((l) => l.variance !== 0);
      return { intent, text: `Three-way match (demo): PO-DEMO-001 ↔ RCV-DEMO-001 ↔ supplier invoice.\n${v.map((l) => `• ${OPS_SINGLES.find((p) => p.sku === l.sku)?.name}: ordered ${l.ordered}, received ${l.received} (${l.variance})`).join('\n')}\nSuggestion: keep the PO open for the balance and hold that part of the invoice. QC is still pending. Nothing is posted in this preview.` };
    }
    case 'fulfil': {
      const paid = ORDERS.filter((o) => o.payment === 'Paid');
      const units = paid.reduce((a, o) => a + explodeOrder(o).units, 0);
      return { intent, text: `Fulfilment snapshot (sample orders): ${paid.length} paid, ${ORDERS.length - paid.length} on hold for payment, ${units} units to pick after exploding bundles. ${ORDERS.filter((o) => o.stage === 'Ready to ship').length} ready for courier handover; 1 return awaits approval.\nStage changes and shipments need a human; no courier is connected in this demo.` };
    }
    case 'help':
      return { intent, text: `Hi! I'm the ESSENCE AI Copilot preview for ${where}${role ? `, working as ${role.name}` : ''}. Try asking about:\n• the 2027 sales plan\n• product prices or ritual bundles\n• partner tiers & commission\n• stock, or drafting an order\nAll answers come from local demo data.` };
    default:
      return { intent: 'fallback', text: `I can't answer that yet. In Batch 1 I'm a scripted preview without an AI model, tools or access to operational data. Try "sales plan", "partner tiers", "bundle prices" or "create order".` };
  }
}

/** Context chips: portal-level, refined per module for the Operations portal (Batch 2), or per role (role demo). */
export function suggestions(portalId, moduleId, role) {
  if (portalId === 'management' && PLATFORM_SUGGESTIONS[moduleId]) return PLATFORM_SUGGESTIONS[moduleId];
  if (portalId === 'management' && WORKSPACE_SUGGESTIONS[moduleId]) return [...WORKSPACE_SUGGESTIONS[moduleId], 'Show 2027 sales plan'];
  const common = ['Show 2027 sales plan', 'Bundle prices'];
  const opsByModule = {
    products: ['Which SKUs need attention?', 'Explain HPP and margin'],
    bundling: ['Explain bundle HPP and BOM', 'Which component limits bundle availability?'],
    pricing: ['Explain margin per channel', 'Explain bundle HPP and margin'],
    inventory: ['Which SKUs should I reorder?', 'Which lots expire soon?'],
    purchasing: ['Draft a purchase order for low stock', 'Match PO-DEMO-001 with its receipt'],
    receiving: ['Match PO-DEMO-001 with its receipt', 'Extract the supplier invoice'],
    fulfillment: ['Summarise today’s fulfilment', 'Create pick list'],
    shipping: ['Track my shipments', 'Summarise returns'],
    copilot: ['Summarise today’s fulfilment', 'Which SKUs should I reorder?'],
  };
  if (portalId === 'operations' && opsByModule[moduleId]) return [...opsByModule[moduleId], 'Check stock', 'Bundle prices'];
  // Role demo: the role dashboard (and role-only screens) use the role's own prompts.
  if (role?.ai?.length && (!moduleId || moduleId === 'overview')) return role.ai;
  const salesChips = salesSuggestions(portalId, moduleId); // Batch 3 sales portals
  if (salesChips) return [...new Set([...salesChips, 'Explain partner margin'])].slice(0, 3).concat(['Bundle prices']);
  if (role?.ai?.length) return role.ai;
  const byPortal = {
    management: ['Planning cost assumptions', 'Partner tiers'],
    operations: ['Which SKUs should I reorder?', 'Summarise today’s fulfilment'],
    distributor: ['My wholesale prices', 'Tier requirements'],
    agent: ['My partner prices', 'Create order'],
    dropship: ['My commission per product', 'Request payout'],
    commerce: ['Product prices', 'Create order'],
  };
  return [...(byPortal[portalId] ?? []), ...common];
}

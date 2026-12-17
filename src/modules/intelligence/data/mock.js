// ESSENCE Batch 4 — single typed mock data source for F10–F13. Every record is DEMO.
// Customers are derived from Batch 3 (src/modules/sales/fixtures.js) and stock from Batch 2
// (src/data/operations*.js) so there is no shadow copy; Batch 4 only adds consent history and finance samples.
import { RETAIL_CUSTOMERS, B2B_CUSTOMERS } from '../../sales/fixtures.js';
import { OPS_BUNDLES } from '../../../data/operations.js';
import { availableMap, bundleBuildable } from '../../../data/operations-calc.js';
import { PRODUCTS } from '../../../data/catalog.js';
// SKU ids reference src/data/catalog.js and tier ids src/data/partners.js (Batch 1). No real people or accounts.

/** Fixed "today" for the demo so aging and freshness are reproducible. */
export const DEMO_AS_OF = '2027-03-05';

/** Available units per sellable SKU from Batch 2 lots; bundles = how many can be built from components. */
const AVAILABLE = availableMap();
export const STOCK_SNAPSHOT = { ...AVAILABLE, ...Object.fromEntries(OPS_BUNDLES.map((b) => [b.sku, bundleBuildable(b, AVAILABLE)])) };

/** @typedef {import('./dataStatus.js').DataStatus} DataStatus */
/** @typedef {{ code: string, name: string, type: 'Asset'|'Liability'|'Equity'|'Revenue'|'COGS'|'Expense', parent?: string, active: boolean }} Account */
export const CHART_OF_ACCOUNTS = [
  { code: '1000', name: 'Assets', type: 'Asset', active: true },
  { code: '1101', name: 'Cash & Bank', type: 'Asset', parent: '1000', active: true },
  { code: '1201', name: 'Accounts Receivable', type: 'Asset', parent: '1000', active: true },
  { code: '1301', name: 'Inventory — Finished Goods', type: 'Asset', parent: '1000', active: true },
  { code: '1302', name: 'Inventory — Raw Materials', type: 'Asset', parent: '1000', active: true },
  { code: '2000', name: 'Liabilities', type: 'Liability', active: true },
  { code: '2101', name: 'Accounts Payable', type: 'Liability', parent: '2000', active: true },
  { code: '2201', name: 'Tax Payable (PPN)', type: 'Liability', parent: '2000', active: true },
  { code: '2301', name: 'Partner Commission Payable', type: 'Liability', parent: '2000', active: true },
  { code: '3000', name: 'Equity', type: 'Equity', active: true },
  { code: '3101', name: 'Owner Capital', type: 'Equity', parent: '3000', active: true },
  { code: '4101', name: 'Net Product Sales — Retail', type: 'Revenue', active: true },
  { code: '4102', name: 'Net Product Sales — Partner', type: 'Revenue', active: true },
  { code: '5101', name: 'Cost of Goods Sold', type: 'COGS', active: true },
  { code: '6101', name: 'Production Labor', type: 'Expense', active: true },
  { code: '6201', name: 'Sales Labor', type: 'Expense', active: true },
  { code: '6301', name: 'Overhead', type: 'Expense', active: true },
  { code: '6401', name: 'Shipping Subsidy', type: 'Expense', active: true },
  { code: '6501', name: 'Marketing Expense', type: 'Expense', active: true },
];

/** @typedef {{ id: string, date: string, memo: string, lines: {account: string, debit: number, credit: number}[], state: 'draft'|'submitted'|'approved', status: DataStatus }} Journal */
export const JOURNALS = [
  { id: 'JE-DEMO-001', date: '2027-03-01', memo: 'Retail sale, Commerce order ORD-DEMO-1042', state: 'draft', status: 'demo',
    lines: [{ account: '1101', debit: 349000, credit: 0 }, { account: '4101', debit: 0, credit: 349000 }] },
  { id: 'JE-DEMO-002', date: '2027-03-02', memo: 'Partner invoice, Agen 1', state: 'submitted', status: 'demo',
    lines: [{ account: '1201', debit: 5_593_000, credit: 0 }, { account: '4102', debit: 0, credit: 5_593_000 }] },
  { id: 'JE-DEMO-003', date: '2027-03-03', memo: 'Packaging supplier bill', state: 'draft', status: 'demo',
    lines: [{ account: '1302', debit: 2_400_000, credit: 0 }, { account: '2101', debit: 0, credit: 2_400_000 }] },
  { id: 'JE-DEMO-004', date: '2027-03-04', memo: 'Dropship commission accrual', state: 'submitted', status: 'demo',
    lines: [{ account: '6201', debit: 48000, credit: 0 }, { account: '2301', debit: 0, credit: 48000 }] },
];

/** @typedef {{ id: string, party: string, partyType: 'partner'|'consumer'|'supplier', issued: string, due: string, amount: number, status: 'open'|'partial'|'paid', state?: string }} Invoice */
export const RECEIVABLES = [
  { id: 'AR-DEMO-101', party: 'Distributor Utama (sample)', partyType: 'partner', issued: '2027-02-20', due: '2027-03-06', amount: 30_000_000, status: 'open' },
  { id: 'AR-DEMO-102', party: 'Agen 1 (sample)', partyType: 'partner', issued: '2027-01-15', due: '2027-01-29', amount: 5_593_000, status: 'partial' },
  { id: 'AR-DEMO-103', party: 'Reseller Stok (sample)', partyType: 'partner', issued: '2026-12-10', due: '2026-12-24', amount: 1_920_000, status: 'open' },
  { id: 'AR-DEMO-104', party: 'Agen 2 (sample)', partyType: 'partner', issued: '2027-02-22', due: '2027-03-08', amount: 4_000_000, status: 'paid' },
];
export const PAYABLES = [
  { id: 'AP-DEMO-201', party: 'Packaging supplier (sample)', partyType: 'supplier', issued: '2027-03-03', due: '2027-04-02', amount: 2_400_000, status: 'open', state: 'submitted' },
  { id: 'AP-DEMO-202', party: 'Fragrance oil supplier (sample)', partyType: 'supplier', issued: '2027-02-01', due: '2027-03-03', amount: 8_750_000, status: 'open', state: 'draft' },
  { id: 'AP-DEMO-203', party: 'Courier (sample)', partyType: 'supplier', issued: '2027-02-18', due: '2027-03-04', amount: 640_000, status: 'paid', state: 'approved' },
];
export const BANK_LINES = [
  { id: 'BNK-DEMO-1', date: '2027-03-01', amount: 349000, ref: 'ORD-DEMO-1042' },
  { id: 'BNK-DEMO-2', date: '2027-03-02', amount: 2_000_000, ref: 'AR-DEMO-102' },
  { id: 'BNK-DEMO-3', date: '2027-03-03', amount: 145000, ref: 'UNKNOWN' },
];
export const LEDGER_LINES = [
  { id: 'GL-DEMO-1', amount: 349000, ref: 'ORD-DEMO-1042' },
  { id: 'GL-DEMO-2', amount: 2_000_000, ref: 'AR-DEMO-102-P1' },
  { id: 'GL-DEMO-3', amount: 640_000, ref: 'AP-DEMO-203' },
];

const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const isoDate = (d) => { const [dd, mm, yy] = d.split(' '); return `${yy}-${MON[mm]}-${dd.padStart(2, '0')}`; };
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86_400_000);
const SEGMENT_MAP = { Loyal: 'vip', Returning: 'returning', New: 'new', 'At risk': 'dormant' };

/**
 * Batch 4 consent history per channel (latest event wins). Must agree with the Batch 3 `consent`
 * flag: true when at least one channel is currently granted (unit-tested).
 */
export const CONSENT_EVENTS = {
  'C-1001': [{ channel: 'email', granted: true, at: '2026-08-01' }, { channel: 'whatsapp', granted: true, at: '2026-08-01' }],
  'C-1002': [{ channel: 'email', granted: true, at: '2026-11-02' }],
  'C-1003': [{ channel: 'email', granted: true, at: '2027-02-27' }],
  'C-1004': [{ channel: 'email', granted: true, at: '2025-11-01' }, { channel: 'email', granted: false, at: '2026-06-20' }],
  'C-1005': [{ channel: 'email', granted: true, at: '2026-03-02' }, { channel: 'whatsapp', granted: false, at: '2026-10-10' }],
  'C-1006': [{ channel: 'whatsapp', granted: true, at: '2026-12-12' }],
  'C-1007': [{ channel: 'sms', granted: true, at: '2026-05-05' }],
};

/** B2B partner links (kept as separate profiles, referenced only). */
const PARTNER_LINKS = { 'B-203': { tierId: 'agen-1', linkedConsumerId: 'C-1006' } };

/** @typedef {{ id: string, type: 'consumer'|'partner', name: string, city: string, segment: string, orders: number, spend: number, daysSinceLast: number, favoriteSku?: string|null, consent: {channel: string, granted: boolean, at: string}[], tierId?: string, linkedConsumerId?: string }} Profile */
/** @type {Profile[]} Fictional DEMO profiles from Batch 3 fixtures. */
export const CUSTOMERS = [
  ...RETAIL_CUSTOMERS.map((c) => ({
    id: c.id, type: 'consumer', name: c.name, city: c.city, segment: SEGMENT_MAP[c.segment] ?? 'returning', orders: c.orders, spend: c.ltv,
    daysSinceLast: daysBetween(isoDate(c.last), DEMO_AS_OF), favoriteSku: PRODUCTS.find((p) => p.name === c.favourite)?.sku ?? null,
    consent: CONSENT_EVENTS[c.id] ?? [], b3Consent: c.consent,
  })),
  ...B2B_CUSTOMERS.map((b) => ({ id: b.id, type: 'partner', name: b.name, city: b.city, segment: 'partner', orders: b.orders, spend: b.ltv, daysSinceLast: daysBetween(isoDate(b.last), DEMO_AS_OF), consent: [], partnerType: b.type, ...(PARTNER_LINKS[b.id] ?? {}) })),
];

export const SEGMENTS = [
  { id: 'new', name: 'New customers', rule: '1 order within 60 days' },
  { id: 'returning', name: 'Returning', rule: '2–3 orders, active within 120 days' },
  { id: 'vip', name: 'VIP', rule: '4+ orders, active within 120 days' },
  { id: 'dormant', name: 'At risk (win-back)', rule: 'Long gap since last order, or flagged at risk' },
  { id: 'prospect', name: 'Prospect', rule: 'No order yet' },
];

export const SERVICE_CASES = [
  { id: 'CS-DEMO-01', customer: 'C-1003', topic: 'Delivery delay', state: 'open' },
  { id: 'CS-DEMO-02', customer: 'C-1005', topic: 'Gift wrapping request', state: 'resolved' },
  { id: 'CS-DEMO-03', customer: 'C-1004', topic: 'Return: shampoo leak (MKT-24025)', state: 'escalated' },
];

export const CAMPAIGNS = [
  { id: 'CAM-DEMO-001', name: 'Ritual of Love', channel: 'social', start: '2027-03-15', end: '2027-03-31', budget: 15_000_000, state: 'draft', skus: ['YLS-WSH-250', 'YLS-RIT-CMP'], offers: [] },
  { id: 'CAM-DEMO-002', name: 'Gifting Season', channel: 'email', start: '2027-04-01', end: '2027-04-30', budget: 8_000_000, state: 'submitted', skus: ['YLS-RIT-CMP'],
    offers: [{ type: 'discount', percent: 10 }], audience: ['C-1001', 'C-1005', 'C-1004'] },
  { id: 'CAM-DEMO-003', name: 'Beauty Discovery', channel: 'partner', start: '2027-05-05', end: '2027-05-31', budget: 12_000_000, state: 'draft', skus: ['YLS-LOT-100', 'YLS-MST-030'], offers: [] },
  { id: 'CAM-DEMO-004', name: 'Self-Care Sunday', channel: 'whatsapp', start: '2027-06-06', end: '2027-06-27', budget: 5_000_000, state: 'draft', skus: ['YLS-LOT-100'],
    offers: [{ type: 'discount', percent: 10 }, { type: 'discount', percent: 5 }], audience: ['C-1005', 'C-1004'] },
];
export const CREATIVES = [
  { id: 'CRV-DEMO-01', title: 'Rose petal hero (placeholder)', format: '1:1', campaign: 'CAM-DEMO-001', state: 'draft' },
  { id: 'CRV-DEMO-02', title: 'Gift box story (placeholder)', format: '9:16', campaign: 'CAM-DEMO-002', state: 'review' },
  { id: 'CRV-DEMO-03', title: 'Ritual email header (placeholder)', format: '600×200', campaign: 'CAM-DEMO-002', state: 'approved' },
];

/** Illustrative channel mix, NOT an approved forecast. */
export const CHANNEL_MIX = [
  { id: 'distributor', label: 'Wholesale & Distributor', share: 35 },
  { id: 'agent', label: 'Agent & Reseller', share: 25 },
  { id: 'commerce', label: 'Commerce (direct)', share: 20 },
  { id: 'dropship', label: 'Dropship', share: 20 },
];

export const ALERTS = [
  { id: 'AL-1', severity: 'high', module: 'finance', title: 'COGS not validated', body: 'Profit and margin cannot be reported until BOM costs are confirmed.' },
  { id: 'AL-2', severity: 'high', module: 'finance', title: 'No actual ledger connected', body: 'Balance sheet and cash flow are placeholders.' },
  { id: 'AL-3', severity: 'medium', module: 'marketing', title: 'Stacked discount in CAM-DEMO-004', body: 'Two discounts on one campaign break pricing governance.' },
  { id: 'AL-4', severity: 'medium', module: 'crm', title: 'Consent gaps', body: 'Some audience members have no channel consent.' },
  { id: 'AL-5', severity: 'low', module: 'executive', title: 'Q4 target ramp', body: 'Oct–Dec carry 45.5% of the 2027 target; plan stock and cash early.' },
];

export const SOURCES = [
  { id: 'ledger', label: 'General ledger', lastUpdated: null },
  { id: 'orders', label: 'Orders (Batch 3)', lastUpdated: null },
  { id: 'crm', label: 'CRM', lastUpdated: null },
  { id: 'ads', label: 'Ad platforms', lastUpdated: null },
];

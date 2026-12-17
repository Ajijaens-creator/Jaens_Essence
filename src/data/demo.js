/**
 * Deterministic simulated datasets. Every value here is fictional DEMO data.
 * Nothing is fetched, persisted or connected to a backend.
 */
import { PRODUCTS, SINGLES } from './catalog.js';
import { TIERS } from './partners.js';
import { money } from './format.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));

const NAMES = ['Ayu', 'Sekar', 'Nadia', 'Laras', 'Putri', 'Dewi', 'Intan', 'Maya', 'Rani', 'Kirana', 'Citra', 'Anggun'];
const CITIES = ['Jakarta', 'Bandung', 'Surabaya', 'Denpasar', 'Yogyakarta', 'Medan', 'Makassar', 'Semarang'];
const CHANNELS = ['Website', 'Marketplace', 'Retail POS', 'Partner', 'Social Commerce'];
const ORDER_STATUS = [['Draft', 'neutral'], ['Awaiting payment', 'warn'], ['Packed', 'gold'], ['Shipped', 'gold'], ['Delivered', 'success']];
const date = (r) => `${String(int(r, 1, 28)).padStart(2, '0')} ${pick(r, ['Jan', 'Feb', 'Mar'])} 2027`;

const st = (label, tone = 'neutral') => ({ label, tone });

const DATASETS = {
  orders: (r, ctx) => ({
    title: ctx.title ?? 'Orders',
    columns: [c('id', 'Order'), c('date', 'Date'), c('channel', 'Channel'), c('customer', 'Customer'), c('items', 'Items', true), c('total', 'Total', true), c('status', 'Status')],
    rows: Array.from({ length: 10 }, (_, i) => {
      const p = pick(r, PRODUCTS); const q = int(r, 1, 3); const [s, t] = pick(r, ORDER_STATUS);
      return { id: `DEMO-${ctx.prefix ?? 'ORD'}-${String(1001 + i)}`, date: date(r), channel: ctx.channel ?? pick(r, CHANNELS), customer: `${pick(r, NAMES)} (demo)`, items: q, total: money(p.price * q), status: st(s, t) };
    }),
  }),
  stock: (r, ctx) => ({
    title: ctx.title ?? 'Stock positions',
    columns: [c('sku', 'SKU'), c('name', 'Product'), c('location', 'Location'), c('onHand', 'On hand', true), c('reorder', 'Reorder point', true), c('status', 'Status')],
    rows: PRODUCTS.map((p) => {
      const on = int(r, 4, 180) * (ctx.scale ?? 1); const ro = 30 * (ctx.scale ?? 1);
      return { sku: p.sku, name: p.name, location: ctx.location ?? pick(r, ['Gudang Pusat (demo)', 'Gudang Surabaya (demo)']), onHand: on, reorder: ro, status: on < ro ? st('Reorder', 'warn') : st('Healthy', 'success') };
    }),
  }),
  customers: (r, ctx) => ({
    title: ctx.title ?? 'Customers',
    columns: [c('name', 'Customer'), c('city', 'City'), c('segment', 'Segment'), c('orders', 'Orders', true), c('ltv', 'Lifetime value', true), c('status', 'Status')],
    rows: Array.from({ length: 9 }, (_, i) => {
      const o = int(r, 1, 14);
      return { name: ctx.b2b ? `Toko ${pick(r, ['Melati', 'Anggrek', 'Kenanga', 'Mawar', 'Cempaka'])} ${i + 1} (demo)` : `${NAMES[i]} (demo)`, city: pick(r, CITIES), segment: ctx.b2b ? pick(r, ['Retail store', 'Salon & spa', 'Reseller']) : pick(r, ['New', 'Returning', 'Loyal']), orders: o, ltv: money(o * int(r, 140, 420) * 1000), status: o > 8 ? st('VIP', 'gold') : st('Active', 'success') };
    }),
  }),
  ledger: () => ({
    title: 'Chart of accounts (illustrative)',
    columns: [c('code', 'Code'), c('name', 'Account'), c('type', 'Type'), c('status', 'Status')],
    rows: [
      ['1-1000', 'Cash & bank', 'Asset'], ['1-1200', 'Accounts receivable — partners', 'Asset'], ['1-1400', 'Inventory — finished goods', 'Asset'],
      ['2-1000', 'Accounts payable', 'Liability'], ['2-1500', 'Dropship commission payable', 'Liability'], ['4-1000', 'Sales — retail', 'Revenue'],
      ['4-1100', 'Sales — partner wholesale', 'Revenue'], ['5-1000', 'Cost of goods sold', 'Expense'], ['6-1000', 'Production people (12% plan)', 'Expense'],
      ['6-2000', 'Sales people (4% plan)', 'Expense'], ['6-3000', 'Overhead (5% plan)', 'Expense'], ['6-4000', 'Shipping subsidy (4% plan)', 'Expense'],
    ].map(([code, name, type]) => ({ code, name, type, status: st('Draft structure', 'neutral') })),
  }),
  purchases: (r, ctx) => ({
    title: ctx.title ?? 'Purchase orders',
    columns: [c('id', 'PO'), c('party', ctx.partyLabel ?? 'Supplier'), c('date', 'Date'), c('items', 'Units', true), c('value', 'Value', true), c('status', 'Status')],
    rows: Array.from({ length: 7 }, (_, i) => ({ id: `DEMO-PO-${2001 + i}`, party: ctx.party ?? pick(r, ['Maklon partner A (demo)', 'Packaging vendor (demo)', 'Fragrance house (demo)']), date: date(r), items: int(r, 24, 600), value: money(int(r, 2, 60) * 1_000_000), status: pick(r, [st('Draft'), st('Awaiting approval', 'warn'), st('Received', 'success')]) })),
  }),
  shipments: (r) => ({
    title: 'Shipments & returns',
    columns: [c('awb', 'AWB'), c('order', 'Order'), c('courier', 'Courier'), c('dest', 'Destination'), c('status', 'Status')],
    rows: Array.from({ length: 8 }, (_, i) => ({ awb: `DEMO${880000 + i * 17}`, order: `DEMO-ORD-${1001 + i}`, courier: pick(r, ['Courier A', 'Courier B', 'Courier C']), dest: pick(r, CITIES), status: pick(r, [st('In transit', 'gold'), st('Delivered', 'success'), st('Return requested', 'warn')]) })),
  }),
  referrals: (r) => ({
    title: 'Referral links',
    columns: [c('link', 'Link'), c('product', 'Product'), c('clicks', 'Clicks', true), c('orders', 'Orders', true), c('status', 'Status')],
    rows: PRODUCTS.slice(0, 7).map((p) => ({ link: `essence.demo/r/${p.sku.toLowerCase()}`, product: p.name, clicks: int(r, 20, 900), orders: int(r, 0, 40), status: st('Demo link', 'neutral') })),
  }),
  commissions: (r) => ({
    title: 'Commission wallet entries',
    columns: [c('date', 'Date'), c('order', 'Order'), c('product', 'Product'), c('commission', 'Commission (15%)', true), c('status', 'Status')],
    rows: Array.from({ length: 8 }, (_, i) => { const p = pick(r, PRODUCTS); return { date: date(r), order: `DEMO-DS-${3001 + i}`, product: p.name, commission: money(p.price * 0.15), status: pick(r, [st('Pending', 'warn'), st('Available', 'success')]) }; }),
  }),
  payouts: (r) => ({
    title: 'Payout history',
    columns: [c('id', 'Payout'), c('period', 'Period'), c('amount', 'Amount', true), c('method', 'Method'), c('status', 'Status')],
    rows: ['Oct 2026', 'Nov 2026', 'Dec 2026', 'Jan 2027'].map((m, i) => ({ id: `DEMO-PAY-${401 + i}`, period: m, amount: money(int(r, 300, 2400) * 1000), method: 'Bank transfer (simulated)', status: i === 3 ? st('Scheduled', 'warn') : st('Paid (demo)', 'success') })),
  }),
  campaigns: (r) => ({
    title: 'Campaigns & promotions',
    columns: [c('name', 'Campaign'), c('channel', 'Channel'), c('period', 'Period'), c('budget', 'Budget', true), c('status', 'Status')],
    rows: [['Valentine Ritual', 'Social'], ['Ramadan Glow', 'Marketplace'], ['Bundle Love Week', 'Website'], ['Partner Launch Kit', 'Partner'], ['Mother’s Day Scent', 'Retail']].map(([n, ch]) => ({ name: `${n} (demo)`, channel: ch, period: pick(r, ['Feb 2027', 'Mar 2027', 'Apr 2027', 'May 2027']), budget: money(int(r, 5, 40) * 1_000_000), status: pick(r, [st('Planned'), st('Awaiting approval', 'warn')]) })),
  }),
  payments: (r) => ({
    title: 'Payments (simulated)',
    columns: [c('id', 'Payment'), c('order', 'Order'), c('method', 'Method'), c('amount', 'Amount', true), c('status', 'Status')],
    rows: Array.from({ length: 8 }, (_, i) => ({ id: `DEMO-PMT-${5001 + i}`, order: `DEMO-ORD-${1001 + i}`, method: pick(r, ['Virtual account', 'E-wallet', 'Card', 'QRIS']), amount: money(pick(r, PRODUCTS).price), status: pick(r, [st('Settled (demo)', 'success'), st('Pending', 'warn')]) })),
  }),
  marketing: (r) => ({
    title: 'Channel performance (illustrative)',
    columns: [c('channel', 'Channel'), c('reach', 'Reach', true), c('clicks', 'Clicks', true), c('conv', 'Conversion', true), c('status', 'Status')],
    rows: CHANNELS.map((ch) => ({ channel: ch, reach: int(r, 2, 90) * 1000, clicks: int(r, 200, 4000), conv: `${(r() * 4 + 0.5).toFixed(1)}%`, status: st('Illustrative') })),
  }),
  reports: () => ({
    title: 'Report library',
    columns: [c('name', 'Report'), c('period', 'Cadence'), c('owner', 'Owner'), c('status', 'Status')],
    rows: [['Weekly sales summary', 'Weekly', 'Management'], ['Partner tier evaluation', 'Quarterly', 'Management'], ['Inventory health', 'Weekly', 'Operations'], ['Revenue vs. 2027 plan', 'Monthly', 'Management'], ['Commission payout', 'Monthly', 'Finance']]
      .map(([name, period, owner]) => ({ name, period, owner, status: st('Template (demo)') })),
  }),
  targets: (r, ctx) => ({
    title: 'Targets & tier progress',
    columns: [c('metric', 'Metric'), c('target', 'Target', true), c('actual', 'Demo progress', true), c('status', 'Status')],
    rows: TIERS.filter((t) => !ctx.portal || t.portal === ctx.portal).map((t) => { const p = r(); return { metric: `${t.name} — quarterly purchase`, target: money(t.minPurchase), actual: `${Math.round(p * 100)}%`, status: p > 0.8 ? st('On track', 'success') : st('Needs attention', 'warn') }; }),
  }),
  pos: () => ({
    title: 'Point of sale — product grid',
    columns: [c('sku', 'SKU'), c('name', 'Product'), c('size', 'Size'), c('price', 'Retail', true), c('status', 'Status')],
    rows: PRODUCTS.map((p) => ({ sku: p.sku, name: p.name, size: p.size, price: money(p.price), status: st(p.type === 'bundle' ? 'Bundle' : 'Single', p.type === 'bundle' ? 'gold' : 'neutral') })),
  }),
  bom: () => ({
    title: 'Bill of materials (illustrative)',
    columns: [c('sku', 'SKU'), c('name', 'Product'), c('component', 'Component'), c('qty', 'Qty', true), c('status', 'Status')],
    rows: SINGLES.flatMap((p) => [['Formula base', 1], ['Fragrance — Your Love Scent', 1], ['Primary pack', 1]].map(([component, qty]) => ({ sku: p.sku, name: p.name, component, qty, status: st('Draft BOM') }))),
  }),
};

function c(key, label, num = false) { return { key, label, num }; }

/** Build a dataset by name. `ctx` customizes titles/filters; output is stable for a given key. */
export function dataset(name, ctx = {}) {
  const gen = DATASETS[name];
  if (!gen) throw new Error(`Unknown demo dataset: ${name}`);
  return gen(rng(hash(`${name}:${ctx.seed ?? ''}`)), ctx);
}

export const DATASET_NAMES = Object.keys(DATASETS);

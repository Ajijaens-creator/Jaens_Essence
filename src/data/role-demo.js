/**
 * Synthetic datasets for role workspaces (Batch 5 role demo). Every row is fictional DEMO data,
 * scoped to look like what that role would see (own outlet, own partner, own tasks …).
 * Falls back to the Batch 1 datasets in data/demo.js for shared names (orders, stock, campaigns …).
 */
import { PRODUCTS } from './catalog.js';
import { money } from './format.js';
import { dataset as baseDataset, DATASET_NAMES } from './demo.js';

const c = (key, label, num = false) => ({ key, label, num });
const st = (label, tone = 'neutral') => ({ label, tone });
const P = (i) => PRODUCTS[i % PRODUCTS.length];
const DAY = (i) => `${String(4 + i).padStart(2, '0')} Jan 2027`;

const ROLE_DATASETS = {
  approvals: () => ({
    title: 'Approval queue', columns: [c('id', 'Request'), c('type', 'Type'), c('from', 'Requested by'), c('amount', 'Amount', true), c('status', 'Status')],
    rows: [
      ['Payout batch — dropship Dec', 'Finance Manager', 6_240_000], ['Purchase order DEMO-PO-2003', 'Operations Manager', 18_000_000],
      ['Role grant — Outlet Supervisor', 'System Administrator', 0], ['Campaign budget — Ramadan Glow', 'Marketing Manager', 25_000_000],
      ['Refund DEMO-RF-12', 'Outlet Supervisor', 349_000],
    ].map(([type, from, amt], i) => ({ id: `DEMO-APR-${701 + i}`, type, from, amount: amt ? money(amt) : '—', status: st(i < 3 ? 'Waiting for you' : 'In review', i < 3 ? 'warn' : 'neutral') })),
  }),
  audit: () => ({
    title: 'Audit log (synthetic)', columns: [c('time', 'Time'), c('actor', 'Actor'), c('event', 'Event'), c('scope', 'Scope'), c('status', 'Result')],
    rows: [
      ['Demo reviewer', 'Switched role to Finance Manager', 'HQ', 'Recorded'], ['Finance Manager (demo)', 'Prepared payout batch draft', 'HQ', 'Pending approval'],
      ['Agen Level 1 (demo)', 'Tried to open another partner’s orders', 'Partner', 'Denied'], ['System Administrator (demo)', 'Requested role grant', 'HQ', 'Pending approval'],
      ['Retail Cashier (demo)', 'Closed shift Outlet Kemang', 'Outlet', 'Recorded'], ['ESSENCE AI (mock)', 'Drafted order — not submitted', 'Own', 'Draft only'],
    ].map(([actor, event, scope, r], i) => ({ time: `${DAY(i)} 0${8 + i}:1${i}`, actor, event, scope, status: st(r, r === 'Denied' ? 'warn' : r === 'Recorded' ? 'success' : 'neutral') })),
  }),
  arap: () => ({
    title: 'Receivables & payables', columns: [c('doc', 'Document'), c('party', 'Party'), c('kind', 'Type'), c('due', 'Due'), c('amount', 'Amount', true), c('status', 'Status')],
    rows: [
      ['Distributor Utama — Bandung (demo)', 'Receivable', 32_000_000], ['Agen Level 1 — Surabaya (demo)', 'Receivable', 9_600_000], ['Distributor Berkembang — Medan (demo)', 'Receivable', 21_000_000],
      ['Packaging vendor (demo)', 'Payable', 14_500_000], ['Maklon partner A (demo)', 'Payable', 42_000_000], ['Courier A (demo)', 'Payable', 3_100_000],
    ].map(([party, kind, amt], i) => ({ doc: `DEMO-${kind === 'Receivable' ? 'INV' : 'BILL'}-${310 + i}`, party, kind, due: DAY(i * 3), amount: money(amt), status: st(i % 3 === 0 ? 'Overdue' : 'Open', i % 3 === 0 ? 'warn' : 'neutral') })),
  }),
  recon: () => ({
    title: 'Bank & settlement reconciliation', columns: [c('id', 'Item'), c('source', 'Source'), c('date', 'Date'), c('amount', 'Amount', true), c('status', 'Match')],
    rows: ['Virtual account', 'E-wallet', 'QRIS', 'Marketplace settlement', 'Bank transfer', 'Card', 'Marketplace settlement'].map((source, i) => ({
      id: `DEMO-RC-${120 + i}`, source, date: DAY(i), amount: money(P(i).price * (i + 2)), status: i % 2 ? st('Matched', 'success') : st('Unmatched', 'warn') })),
  }),
  payoutReview: () => ({
    title: 'Dropship payouts to prepare', columns: [c('id', 'Request'), c('seller', 'Seller'), c('period', 'Period'), c('amount', 'Amount', true), c('status', 'Status')],
    rows: ['Sekar', 'Nadia', 'Laras', 'Putri', 'Dewi', 'Intan'].map((n, i) => ({ id: `DEMO-PR-${51 + i}`, seller: `${n} (demo dropship)`, period: 'Dec 2026', amount: money((i + 3) * 187_500), status: i < 2 ? st('Ready for Owner', 'warn') : st('Collecting', 'neutral') })),
  }),
  segments: () => ({
    title: 'Customer segments (illustrative)', columns: [c('name', 'Segment'), c('rule', 'Rule'), c('size', 'Customers', true), c('status', 'Status')],
    rows: [['Ritual lovers', 'Bought ≥ 1 bundle'], ['Scent explorers', 'Bought Body Mist'], ['Hair care', 'Shampoo or Conditioner'], ['Lapsed 90 days', 'No order in 90 days'], ['Partner-acquired', 'First order via partner'], ['VIP', 'Lifetime value top 5%']]
      .map(([name, rule], i) => ({ name, rule, size: 40 + i * 23, status: st('Draft segment') })),
  }),
  creatives: () => ({
    title: 'Creatives awaiting review', columns: [c('id', 'Creative'), c('campaign', 'Campaign'), c('format', 'Format'), c('owner', 'Owner'), c('status', 'Status')],
    rows: [['Valentine Ritual', 'Reel 30s'], ['Valentine Ritual', 'Carousel'], ['Bundle Love Week', 'Story'], ['Ramadan Glow', 'Banner'], ['Partner Launch Kit', 'PDF one-pager']]
      .map(([campaign, format], i) => ({ id: `DEMO-CR-${41 + i}`, campaign: `${campaign} (demo)`, format, owner: 'Content team (demo)', status: i < 4 ? st('Needs review', 'warn') : st('Approved (demo)', 'success') })),
  }),
  accounts: () => ({
    title: 'Accounts & role assignments', columns: [c('user', 'Account'), c('roles', 'Roles'), c('portal', 'Portals'), c('last', 'Last active'), c('status', 'Status')],
    rows: [
      ['owner@demo', 'Owner / CEO', 'All'], ['finance@demo', 'Finance Manager', 'Management'], ['ops@demo', 'Operations Manager · Warehouse Supervisor', 'Operations'],
      ['gudang1@demo', 'Inventory Staff', 'Operations'], ['dist.bdg@demo', 'Distributor Utama', 'Distributor'], ['agen.sby@demo', 'Agen Level 1', 'Agent & Seller'],
      ['kasir.kemang@demo', 'Retail Cashier', 'Commerce'], ['spv.kemang@demo', 'Outlet Supervisor (requested)', 'Commerce'],
    ].map(([user, roles, portal], i) => ({ user, roles, portal, last: DAY(i), status: i === 7 ? st('Grant pending', 'warn') : st('Active (demo)', 'success') })),
  }),
  access: () => ({
    title: 'Portal access requests', columns: [c('id', 'Request'), c('user', 'Account'), c('portal', 'Portal'), c('role', 'Role'), c('status', 'Status')],
    rows: [['spv.kemang@demo', 'Commerce', 'Outlet Supervisor'], ['ops@demo', 'Commerce', 'E-Commerce Admin'], ['agen.sby@demo', 'Distributor', 'Distributor Berkembang']]
      .map(([user, portal, role], i) => ({ id: `DEMO-AC-${11 + i}`, user, portal, role, status: st(i === 2 ? 'Rejected (demo)' : 'Waiting for Owner', i === 2 ? 'neutral' : 'warn') })),
  }),
  integrations: () => ({
    title: 'Integration registry', columns: [c('name', 'Integration'), c('purpose', 'Purpose'), c('owner', 'Owner'), c('status', 'Status')],
    rows: [['Payment gateway', 'Collect payments'], ['Marketplace APIs', 'Sync orders & stock'], ['Courier APIs', 'Shipping labels & tracking'], ['WhatsApp Business', 'Customer messages'], ['AI model & tools', 'Copilot'], ['Accounting / GL', 'Ledger export']]
      .map(([name, purpose]) => ({ name, purpose, owner: 'System Administrator', status: st('Not connected', 'warn') })),
  }),
  receiving: () => ({
    title: 'Inbound receipts', columns: [c('id', 'Receipt'), c('po', 'PO'), c('sku', 'SKU'), c('expected', 'Expected', true), c('received', 'Received', true), c('status', 'Status')],
    rows: [0, 1, 2, 3, 4, 5].map((i) => { const exp = 120 + i * 40; const rec = i === 2 ? exp - 12 : i > 3 ? 0 : exp; return { id: `DEMO-GR-${601 + i}`, po: `DEMO-PO-${2001 + (i % 3)}`, sku: P(i).sku, expected: exp, received: rec, status: rec === 0 ? st('Arriving', 'neutral') : rec < exp ? st('Short — check', 'warn') : st('Complete', 'success') }; }),
  }),
  opname: () => ({
    title: 'Stock count sheet', columns: [c('sku', 'SKU'), c('name', 'Product'), c('system', 'System qty', true), c('counted', 'Counted', true), c('status', 'Variance')],
    rows: PRODUCTS.map((p, i) => { const sys = 60 + i * 11; const cnt = i % 4 === 1 ? sys - 2 : sys; return { sku: p.sku, name: p.name, system: sys, counted: i > 6 ? '—' : cnt, status: i > 6 ? st('Not counted') : cnt === sys ? st('OK', 'success') : st(`−${sys - cnt}`, 'warn') }; }),
  }),
  picking: () => ({
    title: 'Pick & pack queue', columns: [c('id', 'Pick list'), c('order', 'Order'), c('items', 'Items', true), c('bin', 'Bin'), c('status', 'Status')],
    rows: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ id: `DEMO-PK-${801 + i}`, order: `DEMO-ORD-${1001 + i}`, items: 1 + (i % 3), bin: `A-${String(i + 1).padStart(2, '0')}`, status: [st('To pick', 'neutral'), st('Picked', 'gold'), st('Packed', 'success')][i % 3] })),
  }),
  dispatch: () => ({
    title: 'Dispatch & handover', columns: [c('awb', 'AWB'), c('order', 'Order'), c('courier', 'Courier'), c('dest', 'Destination'), c('status', 'Status')],
    rows: ['Jakarta', 'Bandung', 'Surabaya', 'Denpasar', 'Medan', 'Makassar'].map((d, i) => ({ awb: `DEMO${770100 + i * 13}`, order: `DEMO-ORD-${1011 + i}`, courier: ['Courier A', 'Courier B', 'Courier C'][i % 3], dest: d, status: [st('Awaiting pickup', 'warn'), st('Handed over', 'gold'), st('Delivered', 'success')][i % 3] })),
  }),
  exceptions: () => ({
    title: 'Stock exceptions', columns: [c('id', 'Exception'), c('sku', 'SKU'), c('type', 'Type'), c('qty', 'Qty', true), c('status', 'Status')],
    rows: [['Short receipt'], ['Damaged in storage'], ['Count variance'], ['Expiry < 90 days'], ['QC hold']].map(([type], i) => ({ id: `DEMO-EX-${301 + i}`, sku: P(i * 2).sku, type, qty: 2 + i * 3, status: i < 3 ? st('Needs decision', 'warn') : st('Monitoring') })),
  }),
  tasks: (ctx) => ({
    title: 'My tasks', columns: [c('id', 'Task'), c('what', 'What'), c('where', 'Where'), c('due', 'Due'), c('status', 'Status')],
    rows: (ctx.seedTasks === 'qc'
      ? [['QC check — Body Lotion batch L-2701', 'QC bench'], ['Pack 3 parcels', 'Packing table'], ['Handover to Courier A', 'Dock 1'], ['Inspect return DEMO-RT-4', 'Returns bay']]
      : [['Receive DEMO-PO-2002', 'Dock 2'], ['Count aisle A', 'Aisle A'], ['Move 24 Body Mist to bin B-03', 'Aisle B'], ['Pick DEMO-PK-801', 'A-01'], ['Check expiry — Body Scrub', 'Aisle C'], ['Label returns', 'Returns bay']])
      .map(([what, where], i) => ({ id: `DEMO-TK-${91 + i}`, what, where, due: `Today ${9 + i}:00`, status: i === 0 ? st('In progress', 'gold') : st('To do') })),
  }),
  movement: () => ({
    title: 'Stock movements', columns: [c('id', 'Movement'), c('sku', 'SKU'), c('from', 'From'), c('to', 'To'), c('qty', 'Qty', true), c('status', 'Status')],
    rows: [0, 1, 2, 3, 4].map((i) => ({ id: `DEMO-MV-${501 + i}`, sku: P(i).sku, from: ['Receiving', 'A-02', 'B-01', 'A-05', 'Returns'][i], to: ['A-02', 'Picking', 'B-03', 'QC hold', 'A-01'][i], qty: 6 + i * 6, status: i === 3 ? st('Needs approval', 'warn') : st('Done (demo)', 'success') })),
  }),
  batches: () => ({
    title: 'Batch & expiry', columns: [c('batch', 'Batch'), c('sku', 'SKU'), c('qty', 'Qty', true), c('expiry', 'Expiry'), c('status', 'Status')],
    rows: PRODUCTS.slice(0, 6).map((p, i) => ({ batch: `L-27${String(i + 1).padStart(2, '0')}`, sku: p.sku, qty: 40 + i * 15, expiry: i === 1 || i === 4 ? 'Mar 2027' : 'Dec 2028', status: i === 1 || i === 4 ? st('Expiring soon', 'warn') : st('OK', 'success') })),
  }),
  qc: () => ({
    title: 'Quality checks', columns: [c('id', 'Check'), c('batch', 'Batch'), c('sku', 'SKU'), c('check', 'Check type'), c('status', 'Result')],
    rows: [0, 1, 2, 3, 4].map((i) => ({ id: `DEMO-QC-${201 + i}`, batch: `L-27${String(i + 1).padStart(2, '0')}`, sku: P(i).sku, check: ['Seal & label', 'Scent', 'Volume', 'Packaging', 'Seal & label'][i], status: i === 2 ? st('Hold', 'warn') : i > 2 ? st('To check') : st('Pass', 'success') })),
  }),
  returns: () => ({
    title: 'Returns to inspect', columns: [c('id', 'Return'), c('order', 'Order'), c('sku', 'SKU'), c('reason', 'Reason'), c('status', 'Status')],
    rows: [['Leaking cap'], ['Wrong item'], ['Changed mind']].map(([reason], i) => ({ id: `DEMO-RT-${3 + i}`, order: `DEMO-ORD-${1004 + i}`, sku: P(i + 2).sku, reason, status: i === 0 ? st('Inspect', 'warn') : st('Waiting') })),
  }),
  partnerOrders: (ctx) => ({
    title: 'My recent orders to ESSENCE', columns: [c('id', 'Order'), c('date', 'Date'), c('items', 'Units', true), c('value', 'Value', true), c('status', 'Status')],
    rows: [0, 1, 2, 3].map((i) => ({ id: `DEMO-${ctx.prefix ?? 'PO'}-${41 + i}`, date: DAY(i * 4), items: 24 + i * 12, value: money((24 + i * 12) * 98_000), status: [st('Awaiting HQ confirmation', 'warn'), st('Shipped', 'gold'), st('Received', 'success'), st('Received', 'success')][i] })),
  }),
  dsOrders: () => ({
    title: 'My customer orders', columns: [c('id', 'Order'), c('customer', 'Customer'), c('product', 'Product'), c('commission', 'Commission', true), c('status', 'Status')],
    rows: [0, 1, 2, 3].map((i) => ({ id: `DEMO-DS-${3001 + i}`, customer: `${['Ayu', 'Maya', 'Rani', 'Citra'][i]} (demo)`, product: P(i + 5).name, commission: money(P(i + 5).price * 0.15), status: [st('Pending', 'warn'), st('Shipped', 'gold'), st('Available', 'success'), st('Available', 'success')][i] })),
  }),
  shift: () => ({
    title: 'Shift closing', columns: [c('id', 'Shift'), c('cashier', 'Cashier'), c('tx', 'Transactions', true), c('expected', 'Expected cash', true), c('status', 'Status')],
    rows: [['Morning', 'Kasir A (demo)'], ['Evening', 'Kasir B (demo)'], ['Morning (yesterday)', 'Kasir A (demo)']].map(([s, who], i) => ({ id: `DEMO-SH-${s}`, cashier: who, tx: 24 - i * 5, expected: money(4_200_000 - i * 700_000), status: i === 2 ? st('Closed (demo)', 'success') : i === 1 ? st('Awaiting supervisor', 'warn') : st('Open') })),
  }),
  posTx: () => ({
    title: 'POS transactions — Outlet Kemang (demo)', columns: [c('id', 'Receipt'), c('time', 'Time'), c('items', 'Items'), c('total', 'Total', true), c('status', 'Status')],
    rows: [0, 1, 2, 3, 4, 5].map((i) => ({ id: `DEMO-RC-K${101 + i}`, time: `${10 + i}:${i}5`, items: P(i * 2).name, total: money(P(i * 2).price), status: i === 4 ? st('Refund requested', 'warn') : st('Paid (demo)', 'success') })),
  }),
  outletStock: () => ({
    title: 'Stock availability — Outlet Kemang (demo)', columns: [c('sku', 'SKU'), c('name', 'Product'), c('onHand', 'On shelf', true), c('min', 'Min', true), c('status', 'Status')],
    rows: PRODUCTS.map((p, i) => { const on = [12, 3, 8, 2, 15, 9, 1, 6, 4][i]; return { sku: p.sku, name: p.name, onHand: on, min: 4, status: on < 4 ? st('Low', 'warn') : st('OK', 'success') }; }),
  }),
  outletReturns: () => ({
    title: 'Returns & exceptions — Outlet Kemang (demo)', columns: [c('id', 'Case'), c('receipt', 'Receipt'), c('type', 'Type'), c('amount', 'Amount', true), c('status', 'Status')],
    rows: [['Refund — damaged'], ['Refund — wrong scent'], ['Void — duplicate scan'], ['Cash variance']].map(([type], i) => ({ id: `DEMO-RF-${12 + i}`, receipt: `DEMO-RC-K${105 - i}`, type, amount: money([349_000, 145_000, 160_000, 20_000][i]), status: i < 2 ? st('Needs your approval', 'warn') : st('Logged') })),
  }),
};

export const ROLE_DATASET_NAMES = Object.keys(ROLE_DATASETS);

/** Dataset by name: role datasets first, then the shared Batch 1 ones. */
export function roleDataset(name, ctx = {}) {
  if (ROLE_DATASETS[name]) return ROLE_DATASETS[name](ctx);
  if (DATASET_NAMES.includes(name)) return baseDataset(name, ctx);
  throw new Error(`Unknown role dataset: ${name}`);
}

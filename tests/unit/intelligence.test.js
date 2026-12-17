import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annualTarget, quarterTargets, planningPnl, balanceSheetStatus, validateJournal, agingSummary, reconcile, nextApprovalState } from '../../src/modules/intelligence/logic/finance.js';
import { consentFor, consentState, eligibleAudience, splitProfiles, searchCustomers, pointsFor, loyaltyTier, rfmSegment } from '../../src/modules/intelligence/logic/crm.js';
import { roas, checkCampaign, campaignsInMonth } from '../../src/modules/intelligence/logic/marketing.js';
import { scenarioSeries, splitByMix, freshness, filterAlerts } from '../../src/modules/intelligence/logic/executive.js';
import { validateKpi, safeStatus } from '../../src/modules/intelligence/logic/dataStatus.js';
import * as D from '../../src/modules/intelligence/data/mock.js';

test('2027 net revenue target is Rp2 billion', () => {
  assert.equal(annualTarget(), 2_000_000_000);
  assert.deepEqual(quarterTargets().map((q) => q.value / 1e6), [190, 360, 540, 910]);
});

test('planning P&L never invents profit without COGS', () => {
  const p = planningPnl();
  assert.equal(p.opexPct, 25);
  assert.equal(p.opexTotal, 500_000_000);
  assert.equal(p.cogs.amount, null);
  assert.equal(p.grossProfit.amount, null);
  assert.equal(p.operatingResult.status, 'missing');
  const s = planningPnl({ cogsPct: 40 });
  assert.equal(s.operatingResult.amount, 2e9 - 8e8 - 5e8);
  assert.equal(s.operatingResult.status, 'scenario');
});

test('opex overrides clamp to NB ranges', () => {
  const p = planningPnl({ overrides: { sales_labor: 9, overhead: 4, production_labor: 20 } });
  assert.deepEqual(p.opex.map((o) => o.pct), [12, 5, 4, 4]);
});

test('balance sheet is invalid without actuals', () => {
  assert.equal(balanceSheetStatus({}).valid, false);
  assert.equal(balanceSheetStatus({ assets: { status: 'demo', amount: 1 } }).valid, false);
});

test('journal double entry', () => {
  for (const j of D.JOURNALS) assert.equal(validateJournal(j.lines).balanced, true, j.id);
  const bad = validateJournal([{ account: '1101', debit: 100, credit: 0 }, { account: '4101', debit: 0, credit: 90 }]);
  assert.equal(bad.balanced, false);
  assert.equal(bad.postable, false);
});

test('AR aging and reconciliation', () => {
  const a = agingSummary(D.RECEIVABLES, D.DEMO_AS_OF);
  assert.equal(a.Current, 30_000_000);
  assert.equal(a['31–60'], 5_593_000);
  assert.equal(a['61–90'], 1_920_000);
  const r = reconcile(D.BANK_LINES, D.LEDGER_LINES);
  assert.deepEqual(r.results.map((x) => x.state), ['matched', 'suggested', 'exception']);
});

test('approval state machine does not execute', () => {
  assert.deepEqual(nextApprovalState('submitted', 'approve'), { ok: true, state: 'approved', executed: false });
  assert.equal(nextApprovalState('draft', 'approve').ok, false);
});

test('consent and opt-out', () => {
  const by = (id) => D.CUSTOMERS.find((c) => c.id === id);
  assert.equal(consentFor(by('C-1005'), 'whatsapp'), false);
  assert.equal(consentFor(by('C-1004'), 'email'), false, 'later opt-out wins');
  assert.equal(consentState(by('C-1004')), 'opted_out');
  assert.equal(consentState(by('C-1006')), 'granted');
  assert.deepEqual(eligibleAudience([by('C-1001'), by('C-1004'), by('C-1006')], 'email').eligible, ['C-1001']);
  const s = splitProfiles(D.CUSTOMERS);
  assert.equal(s.consumers.length, 7);
  assert.equal(s.partners.length, 4, 'B2B partners kept separate');
  assert.equal(searchCustomers(s.consumers, 'denpasar')[0].id, 'C-1004');
  assert.deepEqual(searchCustomers(s.consumers, '', { segment: 'vip' }).map((c) => c.id), ['C-1001', 'C-1005']);
});

test('Batch 4 consent history agrees with the Batch 3 consent flag', () => {
  for (const c of D.CUSTOMERS.filter((x) => x.type === 'consumer')) assert.equal(consentState(c) === 'granted', c.b3Consent, c.id);
});

test('loyalty and segmentation', () => {
  assert.equal(pointsFor(4_890_000), 489);
  assert.equal(loyaltyTier(489).id, 'petal');
  assert.equal(loyaltyTier(1500).id, 'rose');
  assert.equal(rfmSegment({ orders: 7, daysSinceLast: 14 }), 'vip');
  assert.equal(rfmSegment({ orders: 2, daysSinceLast: 210 }), 'dormant');
});

test('ROAS requires actual spend and revenue', () => {
  assert.equal(roas({ spend: 1e6, spendStatus: 'demo', attributedRevenue: 5e6, revenueStatus: 'demo' }).value, null);
  assert.equal(roas({ spend: 1e6, spendStatus: 'actual', attributedRevenue: 5e6, revenueStatus: 'actual' }).value, 5);
});

test('campaign checks: stacking, consent, never publishes', () => {
  const ctx = { customers: D.CUSTOMERS, stock: D.STOCK_SNAPSHOT, skus: [{ id: 'YLS-RIT-CMP' }, { id: 'YLS-LOT-100' }] };
  const ok = checkCampaign(D.CAMPAIGNS[1], ctx);
  assert.equal(ok.ok, true);
  assert.equal(ok.canPublish, false);
  assert.deepEqual(ok.audience.excluded, ['C-1004']);
  const bad = checkCampaign(D.CAMPAIGNS[3], ctx);
  assert.ok(bad.blocking.some((b) => b.includes('cannot stack')));
  assert.ok(bad.blocking.some((b) => b.includes('consent')));
  assert.equal(campaignsInMonth(D.CAMPAIGNS, '2027-04').length, 1);
});

test('executive scenarios and KPI contract', () => {
  assert.equal(scenarioSeries('base').total, 2e9);
  assert.equal(scenarioSeries('conservative').total, 1.6e9);
  assert.equal(scenarioSeries('base', { delayMonths: 1 }).total, 1.63e9);
  assert.equal(splitByMix(2e9, D.CHANNEL_MIX)[0].value, 7e8);
  assert.throws(() => splitByMix(1, [{ share: 50 }]));
  assert.equal(freshness(null, '2027-01-01').state, 'no_source');
  assert.equal(filterAlerts(D.ALERTS, { severity: 'high' }).length, 2);
  assert.deepEqual(validateKpi({ label: 'x', period: '2027', unit: 'IDR', source: 'plan', status: 'planning', value: 1 }), []);
  assert.ok(validateKpi({ label: 'x', value: 1 }).length > 0);
  assert.equal(safeStatus('actual'), 'unverified');
});

import { parseHash, hrefFor } from '../../src/app/router.js';
import { search } from '../../src/app/search.js';
import { respond, suggestions } from '../../src/app/ai-mock.js';
import { findPortal } from '../../src/data/portals.js';
import { findProduct } from '../../src/data/catalog.js';
import { findTier } from '../../src/data/partners.js';
import { WORKSPACES } from '../../src/modules/intelligence/workspaces.js';

test('Batch 4 workspaces live inside the Management portal only', () => {
  const mgmt = findPortal('management');
  const ws = mgmt.modules.filter((m) => m.kind === 'workspace').map((m) => m.id);
  assert.deepEqual(ws, ['finance', 'crm', 'marketing', 'executive']);
  for (const id of ['operations', 'distributor', 'agent', 'dropship', 'commerce']) assert.ok(!findPortal(id).modules.some((m) => m.kind === 'workspace'), id);
  for (const w of Object.values(WORKSPACES)) assert.equal(w.pages[0].id, 'overview');
});

test('router resolves workspace sub-pages and rejects unknown ones', () => {
  assert.equal(parseHash('#/management/finance/ledger').page.id, 'ledger');
  const r = parseHash('#/management/crm');
  assert.ok(r.redirect);
  assert.equal(r.page.id, 'overview');
  assert.equal(parseHash('#/management/finance/nope').notFound, 'finance/nope');
  assert.equal(parseHash('#/operations/inventory').page, undefined, 'Batch 1–3 routes unchanged');
  assert.equal(hrefFor('management', 'finance', 'pnl'), '#/management/finance/pnl');
  assert.equal(hrefFor('management', 'revenue'), '#/management/revenue');
});

test('search reaches Batch 4 sub-pages', () => {
  assert.ok(search('reconciliation').some((r) => r.href === '#/management/finance/reconciliation'));
  assert.ok(search('consent').some((r) => r.href === '#/management/crm/consent'));
  assert.ok(search('campaign approvals').some((r) => r.href === '#/management/marketing/approvals'));
});

test('mock data references the shared Batch 1 catalog and partner tiers', () => {
  for (const c of D.CUSTOMERS) if (c.favoriteSku) assert.ok(findProduct(c.favoriteSku), c.favoriteSku);
  for (const c of D.CAMPAIGNS) for (const s of c.skus) assert.ok(findProduct(s), s);
  for (const s of Object.keys(D.STOCK_SNAPSHOT)) assert.ok(findProduct(s), s);
  assert.ok(findTier(D.CUSTOMERS.find((c) => c.tierId).tierId));
});

test('AI copilot: Batch 4 topics answered, sensitive actions only drafted', () => {
  const ctx = { portal: findPortal('management') };
  assert.match(respond('Ringkasan laba rugi', ctx).text, /MISSING/);
  assert.match(respond('neraca', ctx).text, /not fabricate/);
  assert.match(respond('Segmentasi pelanggan', ctx).text, /consent/i);
  assert.match(respond('campaign checks', ctx).text, /ROAS is not calculated/);
  for (const q of ['post journal', 'send message to dormant customers', 'launch campaign']) {
    const r = respond(q, ctx);
    assert.ok(r.approval, q);
    assert.match(r.approval.note, /disabled/i, q);
  }
  assert.equal(respond('refund customer', { portal: findPortal('agent') }).intent, 'payment', 'Batch 1 payment guard keeps priority');
  assert.ok(suggestions('management', 'finance').includes('Post journal'));
  assert.deepEqual(suggestions('management'), suggestions('management', 'revenue'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, RESOURCES, SCOPES, ACTIONS, APPROVERS, assignedRoles, defaultRoleFor, findRole } from '../../src/data/roles.js';
import { PORTALS, findPortal } from '../../src/data/portals.js';
import { findTier } from '../../src/data/partners.js';
import { roleDataset } from '../../src/data/role-demo.js';
import { decide, matrixCell, summarize, ENFORCEMENT } from '../../src/app/policy.js';
import { modulesFor, getRole, setRole } from '../../src/app/role-context.js';
import { quote } from '../../src/app/quote.js';
import { respond, suggestions, detectIntent } from '../../src/app/ai-mock.js';
import { parseHash } from '../../src/app/router.js';

const NB_ROLES = {
  management: ['Owner / CEO', 'Finance Manager', 'Marketing Manager', 'System Administrator'],
  operations: ['Operations Manager', 'Warehouse Supervisor', 'Inventory Staff', 'QC & Fulfillment Staff'],
  distributor: ['Distributor Utama', 'Distributor Berkembang'],
  agent: ['Agen Level 1', 'Agen Level 2', 'Reseller Stok'],
  dropship: ['Dropship Reseller'],
  commerce: ['Retail Cashier', 'Outlet Supervisor', 'E-Commerce Admin'],
};

test('17 role templates, exactly as proposed in NB, in NB order per portal', () => {
  assert.equal(ROLES.length, 17);
  assert.equal(new Set(ROLES.map((r) => r.id)).size, 17);
  for (const p of PORTALS) assert.deepEqual(ROLES.filter((r) => r.portal === p.id).map((r) => r.name), NB_ROLES[p.id]);
});

test('every role has a complete, well-formed template', () => {
  for (const r of ROLES) {
    const portal = findPortal(r.portal);
    assert.ok(portal, r.id);
    assert.ok(SCOPES[r.scope], `${r.id} scope`);
    const mods = modulesFor(portal, r);
    assert.equal(mods.length, r.modules.length, `${r.id}: every module ref resolves`);
    assert.equal(mods[0].id, 'overview', `${r.id}: first module is the dashboard`);
    assert.equal(new Set(mods.map((m) => m.id)).size, mods.length, `${r.id}: unique module ids`);
    assert.equal(r.metrics.length, 4);
    assert.equal(r.quick.length, 4);
    assert.ok(r.ai.length >= 3);
    for (const m of mods.filter((x) => x.kind === 'role-workspace')) {
      assert.ok(RESOURCES[m.resource], `${r.id}/${m.id} resource`);
      assert.ok(roleDataset(m.dataset, { seedTasks: m.seedTasks }).rows.length > 0, `${r.id}/${m.id} dataset`);
    }
    assert.ok(roleDataset(r.queue, {}).rows.length > 0, `${r.id} queue`);
    for (const pol of r.policies) {
      assert.ok(RESOURCES[pol.resource], `${r.id} policy resource ${pol.resource}`);
      assert.ok(SCOPES[pol.scope]);
      assert.ok(pol.actions.every((a) => ACTIONS.includes(a)));
      assert.ok(pol.approval.every((a) => pol.actions.includes(a)), `${r.id}/${pol.resource}: approval ⊆ actions`);
    }
    assert.equal(new Set(r.policies.map((x) => x.resource)).size, r.policies.length, `${r.id}: one policy per resource`);
    for (const q of r.quick) assert.ok(RESOURCES[q.resource] && ACTIONS.includes(q.action));
  }
});

test('policy preview is deny-by-default and labelled as not enforced', () => {
  assert.equal(ENFORCEMENT, 'client-preview-only');
  const admin = findRole('system-admin');
  assert.equal(decide(admin, 'finance', 'view').effect, 'deny');
  assert.equal(decide(admin, 'customers', 'view').effect, 'deny');
  assert.equal(decide(undefined, 'plan', 'view').effect, 'deny');
  assert.equal(decide(findRole('owner-ceo'), 'plan', 'view').effect, 'allow');
  assert.equal(decide(findRole('dropship-reseller'), 'payouts', 'create').effect, 'approval');
  assert.match(decide(findRole('dropship-reseller'), 'payouts', 'create').approver, /Finance/);
});

test('money, price and access changes are never direct: create/edit is always approval-gated', () => {
  for (const r of ROLES) {
    for (const res of ['payouts', 'pricing', 'users', 'integrations']) {
      for (const a of ['create', 'edit']) assert.notEqual(decide(r, res, a).effect, 'allow', `${r.name} ${a} ${res}`);
    }
  }
});

test('partner and seller roles never get head-office scope (no access to other partners’ data)', () => {
  for (const r of ROLES.filter((x) => ['distributor', 'agent', 'dropship'].includes(x.portal))) {
    assert.ok(['partner', 'own'].includes(r.scope), r.id);
    for (const pol of r.policies) assert.ok(['partner', 'own'].includes(pol.scope), `${r.id}/${pol.resource}`);
    assert.equal(decide(r, 'partner_orders', 'approve').effect, 'deny');
  }
});

test('partner tiers follow NB: 40/35/30/25/20% discount, dropship 15% commission without stock', () => {
  const expect = { 'distributor-utama': [0.4, 50e6], 'distributor-berkembang': [0.35, 30e6], 'agen-level-1': [0.3, 10e6], 'agen-level-2': [0.25, 5e6], 'reseller-stok': [0.2, 2e6], 'dropship-reseller': [0.15, 0] };
  for (const [id, [rate, min]] of Object.entries(expect)) {
    const t = findTier(findRole(id).tier);
    assert.equal(t.rate, rate, id);
    assert.equal(t.minPurchase, min, id);
  }
  assert.equal(findTier('dropship').kind, 'commission');
  assert.equal(decide(findRole('dropship-reseller'), 'partner_orders', 'create').effect, 'deny', 'dropship holds no stock');
});

test('partner catalog is re-priced for the role’s own tier', () => {
  const dist = findPortal('distributor');
  assert.equal(modulesFor(dist, findRole('distributor-berkembang')).find((m) => m.id === 'catalog').price, 'dist-berkembang');
  assert.equal(modulesFor(findPortal('agent'), findRole('agen-level-2')).find((m) => m.id === 'catalog').price, 'agen-2');
});

test('draft quote never stacks discount, commission and promo; one attribution path', () => {
  const lotion = 'YLS-LOT-100';
  const retail = quote({ sku: lotion, qty: 2, promo: 'demo10' });
  assert.equal(retail.payable, 288000);
  assert.equal(retail.promoAmount, 32000);
  const agent = quote({ tierId: 'agen-1', sku: lotion, qty: 2, promo: 'DEMO10' });
  assert.equal(agent.payable, 224000);
  assert.equal(agent.promoAmount, 0);
  assert.equal(agent.warnings.length, 1);
  const ds = quote({ tierId: 'dropship', sku: lotion, qty: 1, promo: 'DEMO10' });
  assert.equal(ds.payable, 160000);
  assert.equal(ds.commission, 24000);
  assert.equal(ds.discount + ds.promoAmount, 0);
  assert.match(ds.attribution, /single attribution/);
  assert.equal(quote({ sku: lotion, qty: 0 }), null);
  assert.equal(quote({ sku: lotion, qty: 1000 }).qty, 999);
});

test('demo account holds every role; switching only accepts assigned roles in the same portal', () => {
  for (const p of PORTALS) assert.ok(assignedRoles(p.id).length >= 1);
  assert.equal(defaultRoleFor('commerce').id, 'retail-cashier');
  assert.equal(getRole('commerce').id, 'retail-cashier');
  assert.equal(setRole('commerce', 'owner-ceo').id, 'retail-cashier', 'cross-portal role is refused');
  assert.equal(setRole('commerce', 'nope').id, 'retail-cashier');
});

test('router reads ?role= and accepts a role-aware module resolver', () => {
  const r = parseHash('#/commerce/shift?role=retail-cashier', (portal, id) => modulesFor(portal, findRole('retail-cashier')).find((m) => m.id === id));
  assert.equal(r.roleId, 'retail-cashier');
  assert.equal(r.module.name, 'Shift Closing');
  assert.equal(parseHash('#/commerce/overview').roleId, null);
});

test('AI copilot is role-aware: prompts, access answer and permission row on drafts', () => {
  const cashier = findRole('retail-cashier');
  assert.deepEqual(suggestions('commerce', undefined, cashier), cashier.ai);
  assert.equal(detectIntent('What can I access?'), 'access');
  const a = respond('What can I access?', { portal: findPortal('commerce'), role: cashier });
  assert.match(a.text, /Retail Cashier/);
  assert.match(a.text, /server/);
  const pay = respond('Request payout', { portal: findPortal('dropship'), role: findRole('dropship-reseller') });
  assert.ok(pay.approval.rows.some(([k, v]) => k === 'Your permission' && /Finance/.test(v)));
  const order = respond('Create order', { portal: findPortal('distributor'), role: findRole('distributor-berkembang') });
  assert.ok(order.approval.rows.some(([k, v]) => k === 'Price basis' && v === 'Distributor Berkembang'));
});

test('role matrix helpers', () => {
  assert.equal(matrixCell(findRole('dropship-reseller'), 'payouts'), 'V C*');
  assert.equal(matrixCell(findRole('system-admin'), 'finance'), '');
  const s = summarize(findRole('owner-ceo'));
  assert.ok(s.allow > 0 && s.approval > 0);
  assert.ok(Object.values(APPROVERS).length >= Object.keys(RESOURCES).length);
});

test('Batch 5 F14/F15 platform menus: Owner and System Administrator get both, Finance Manager gets Launch read-only', () => {
  const mgmt = findPortal('management');
  const ids = (id) => modulesFor(mgmt, findRole(id)).map((m) => m.id);
  for (const id of ['owner-ceo', 'system-admin']) for (const m of ['integration', 'launch']) assert.ok(ids(id).includes(m), `${id} ${m}`);
  assert.ok(ids('finance-manager').includes('launch'));
  assert.ok(!ids('finance-manager').includes('integration'));
  assert.equal(decide(findRole('finance-manager'), 'launch', 'edit').effect, 'deny');
  assert.equal(decide(findRole('system-admin'), 'launch', 'edit').effect, 'approval');
});

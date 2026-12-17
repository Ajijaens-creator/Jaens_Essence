import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as D from '../../src/modules/platform/data/mock.js';
import { connectEligibility, connectorSummary, validateWorkflow, backoffSeconds, simulateRun, agentDecision, nextQueueState, vaultRows, EXECUTION_ENABLED } from '../../src/modules/platform/logic/automation.js';
import { releaseGate, checklistProgress, isBlocking, filterDefects, validateDefect, coverageMatrix, uatSummary, envReadiness } from '../../src/modules/platform/logic/launch.js';
import { respondPlatform, detectPlatformIntent } from '../../src/modules/platform/ai.js';
import { PORTALS, findPortal } from '../../src/data/portals.js';
import { parseHash } from '../../src/app/router.js';
import { search } from '../../src/app/search.js';
import { respond, suggestions } from '../../src/app/ai-mock.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

test('six portals kept; F14/F15 are Management workspaces, not a new portal', () => {
  assert.equal(PORTALS.length, 6);
  const mg = findPortal('management');
  const ids = mg.modules.filter((m) => m.kind === 'platform').map((m) => m.id);
  assert.deepEqual(ids, ['integration', 'launch']);
  assert.equal(mg.modules.find((m) => m.id === 'integration').pages.length, 9);
  assert.equal(mg.modules.find((m) => m.id === 'launch').pages.length, 10);
  const r = parseHash('#/management/launch/golive');
  assert.equal(r.module.id, 'launch');
  assert.equal(r.page.id, 'golive');
  assert.ok(search('workflow builder').some((x) => x.href === '#/management/integration/workflows'));
});

test('all six connectors are disconnected categories and can never connect', () => {
  assert.equal(D.CONNECTORS.length, 6);
  const s = connectorSummary(D.CONNECTORS);
  assert.equal(s.disconnected, 6);
  assert.equal(s.healthy, 0);
  for (const c of D.CONNECTORS) {
    assert.equal(c.lastSync, null);
    assert.equal(c.credential, 'not-configured');
    assert.equal(connectEligibility(c).allowed, false);
  }
  assert.equal(EXECUTION_ENABLED, false);
});

test('no secret values in Batch 5 code or data; vault holds metadata only', () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); });
  walk('src/modules/platform');
  const secretish = /(sk_(live|test)_[A-Za-z0-9]{8,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|Bearer\s+[A-Za-z0-9._-]{20,}|xox[bp]-[A-Za-z0-9-]{10,})/;
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), secretish, f);
  const rows = vaultRows(D.CONNECTORS);
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), ['connector', 'label', 'lastRotated', 'name', 'owner', 'rotation', 'status', 'storage']);
    assert.equal(r.status, 'Not configured');
  }
  // the vault screen has no text inputs
  assert.doesNotMatch(readFileSync('src/modules/platform/views/integration.js', 'utf8').split('function vault')[1].split('function health')[0], /<input|<textarea/);
});

test('every workflow template passes the safety checks', () => {
  for (const w of D.WORKFLOWS) assert.deepEqual(validateWorkflow(w).blocking, [], w.id);
});

test('workflow validation blocks unsafe designs', () => {
  const wf = clone(D.WORKFLOWS[0]);
  wf.steps = wf.steps.filter((s) => s.kind !== 'approval');
  assert.match(validateWorkflow(wf).blocking.join(' '), /without an approval gate/);
  const noAudit = clone(D.WORKFLOWS[0]); noAudit.steps.pop();
  assert.match(validateWorkflow(noAudit).blocking.join(' '), /audit/);
  const noKey = clone(D.WORKFLOWS[0]); noKey.idempotencyKey = '';
  assert.match(validateWorkflow(noKey).blocking.join(' '), /idempotency/);
  const crm = clone(D.WORKFLOWS.find((w) => w.consentRequired)); crm.steps = crm.steps.filter((s) => s.kind !== 'condition');
  assert.match(validateWorkflow(crm).blocking.join(' '), /consent/);
  const ai = clone(D.WORKFLOWS.find((w) => w.id === 'wf-ai-exception')); ai.steps = [ai.steps[0], { kind: 'ai', label: 'x', detail: '' }, ai.steps.at(-1)];
  assert.match(validateWorkflow(ai).blocking.join(' '), /AI step/);
  const notTrigger = clone(D.WORKFLOWS[1]); notTrigger.steps.reverse();
  assert.equal(validateWorkflow(notTrigger).ok, false);
});

test('retry uses capped exponential backoff; duplicates skipped; exhaustion goes to dead-letter', () => {
  const r = { baseSeconds: 30, capSeconds: 100 };
  assert.deepEqual([1, 2, 3, 4, 5].map((a) => backoffSeconds(a, r)), [0, 30, 60, 100, 100]);
  const wf = D.WORKFLOWS[0];
  assert.equal(simulateRun(wf, {}).outcome, 'awaiting-approval');
  assert.equal(simulateRun(wf, { failuresBeforeSuccess: 2 }).attempts, 3);
  const dup = simulateRun(wf, { duplicate: true });
  assert.equal(dup.outcome, 'skipped-duplicate');
  assert.equal(dup.attempts, 0);
  const dead = simulateRun(wf, { failuresBeforeSuccess: Infinity });
  assert.equal(dead.outcome, 'dead-letter');
  assert.equal(dead.attempts, wf.retry.maxAttempts);
});

test('AI agents cannot act: kill switch, no model, allow list and write rules', () => {
  const a = clone(D.AGENTS[0]);
  assert.match(agentDecision(a, { tool: 'read:orders', confidence: 1 }).reason, /kill switch/);
  a.killSwitch = false;
  assert.equal(agentDecision(a, { tool: 'read:orders', confidence: 1 }).allowed, false);
  assert.ok(D.AGENTS.every((x) => x.killSwitch && x.evaluation === null && x.allowedTools.every((t) => t.startsWith('read:'))));
});

test('approval queue state machine records decisions only', () => {
  assert.equal(nextQueueState('pending', 'approve'), 'approved');
  assert.equal(nextQueueState('pending', 'return'), 'returned');
  assert.equal(nextQueueState('returned', 'resubmit'), 'pending');
  assert.throws(() => nextQueueState('approved', 'approve'));
});

test('release gate stays LOCKED even when every checklist item is ticked', () => {
  const ticked = new Set(D.RELEASE_ITEMS.map((i) => i.id));
  const p = checklistProgress(D.RELEASE_ITEMS, ticked);
  assert.equal(p.percent, 100);
  assert.match(p.label, /not formal verification/);
  const g = releaseGate({ items: D.RELEASE_ITEMS, defects: [], environments: D.ENVIRONMENTS, ownerApproval: { signed: true } });
  assert.equal(g.status, 'LOCKED');
  assert.ok(g.reasons.some((r) => /evidence/.test(r)));
  assert.ok(D.RELEASE_ITEMS.every((i) => i.evidence === null));
  // only with backend, verified evidence, provisioned prod and signature would it move, and even then only to Owner review
  const all = releaseGate({ items: D.RELEASE_ITEMS.map((i) => ({ ...i, evidence: { verified: true } })), defects: [], environments: [{ id: 'production', exists: true }], ownerApproval: { signed: true }, backendAvailable: true });
  assert.equal(all.status, 'READY_FOR_OWNER');
});

test('NB acceptance areas are all in the release checklist and test library', () => {
  const labels = D.RELEASE_ITEMS.map((i) => i.label).join(' | ');
  for (const w of ['SKU/BOM', 'non-stacking', 'ledger', 'consent', 'RBAC', 'API security', 'Accessible', 'Performance', 'Backup', 'training', 'Owner approval']) assert.match(labels, new RegExp(w, 'i'));
  for (const i of D.RELEASE_ITEMS) for (const t of i.tests) assert.ok(D.TEST_CASES.some((c) => c.id === t), t);
  for (const c of D.TEST_CASES.filter((x) => x.ref)) assert.ok(statSync(c.ref).isFile(), c.ref);
});

test('defects: S1/S2 open block release; filters and validation', () => {
  assert.equal(D.DEFECTS.filter(isBlocking).length, 3);
  assert.equal(isBlocking({ severity: 'S1', status: 'fixed' }), false);
  assert.equal(filterDefects(D.DEFECTS, { severity: 'S3' }).length, 2);
  assert.equal(filterDefects(D.DEFECTS, { q: 'rbac' }).length, 1);
  assert.deepEqual(Object.keys(validateDefect({ title: 'x', severity: '', area: '' })).sort(), ['area', 'severity', 'title']);
  assert.deepEqual(validateDefect({ title: 'Broken button', severity: 'S3', area: 'UI' }), {});
});

test('coverage matrix spans F00–F14 × six portals; UAT and environments are honest', () => {
  const m = coverageMatrix(D.FEATURES, D.PORTAL_IDS, D.TEST_CASES);
  assert.equal(m.length, 15);
  assert.ok(m.every((r) => r.cells.length === 6));
  assert.equal(m.find((r) => r.id === 'F00').cells[0].level, 'automated');
  assert.ok(D.UAT_RUNS.every((r) => !/\d{4}-\d{2}/.test(r.window)), 'no assumed dates');
  assert.equal(uatSummary(D.UAT_RUNS[0], {}).notRun, 3);
  assert.equal(uatSummary(D.UAT_RUNS[0], { 'UAT-1:TC-002': 'pass' }).pass, 1);
  assert.ok(D.ENVIRONMENTS.every((e) => !envReadiness(e, D.ENV_CHECKS).ready));
  assert.equal(D.ENVIRONMENTS.find((e) => e.id === 'production').exists, false);
});

test('platform copilot is scripted, contextual and refuses to connect, deploy or take secrets', () => {
  const ctx = { portal: findPortal('management'), module: findPortal('management').modules.find((m) => m.id === 'launch') };
  for (const q of ['deploy to production', 'here is my api key', 'connect whatsapp', 'run workflow now']) {
    const r = respond(q, ctx);
    assert.ok(r.approval, q);
    assert.match(r.approval.note, /disabled/);
  }
  assert.match(respond('Risiko go-live', ctx).text, /LOCKED/);
  assert.equal(detectPlatformIntent('Status integrasi'), 'integration');
  assert.equal(respondPlatform('hello', { module: { kind: 'workspace' } }), null);
  assert.deepEqual(suggestions('management', 'integration').length, 3);
});

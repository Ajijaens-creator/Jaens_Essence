/**
 * F14 deterministic rules for the Integration & Automation preview.
 * Pure functions, no I/O. Nothing here calls a connector: "execution" is always simulated.
 */

export const EXECUTION_ENABLED = false; // Batch 5 is UI only. Real execution needs a backend and Owner approval.

export const STATUS_META = {
  disconnected: { label: 'Disconnected', tone: 'neutral', note: 'No credentials, no traffic. Expected in Batch 5.' },
  healthy: { label: 'Healthy', tone: 'success', note: 'Preview style only: no connector can be healthy without a backend.' },
  degraded: { label: 'Degraded', tone: 'warn', note: 'Preview style only.' },
  error: { label: 'Error', tone: 'warn', note: 'Preview style only.' },
};

/** Whether a connector may be connected from this UI. Always false in Batch 5, with the reasons. */
export function connectEligibility(connector) {
  const reasons = ['No backend or secret manager exists to hold credentials', 'Owner approval for production integrations not recorded'];
  if (connector.vendor === 'Not selected') reasons.unshift('Vendor not selected');
  if (connector.environment === 'Not provisioned') reasons.push('Target environment not provisioned');
  return { allowed: false, reasons };
}

export function connectorSummary(connectors) {
  const by = (s) => connectors.filter((c) => c.status === s).length;
  return { total: connectors.length, disconnected: by('disconnected'), healthy: by('healthy'), errors: connectors.reduce((s, c) => s + c.errorQueue, 0) };
}

/**
 * Validate a workflow's step order and safety controls.
 * Blocking: must start with a trigger; any external action needs an approval gate before it;
 * every workflow ends with an audit step; external actions need an idempotency key and bounded retry;
 * messaging needs a consent condition.
 */
export function validateWorkflow(wf) {
  const blocking = [];
  const warnings = [];
  const steps = wf.steps ?? [];
  if (!steps.length || steps[0].kind !== 'trigger') blocking.push('Workflow must start with a trigger.');
  steps.forEach((s, i) => {
    if (s.kind === 'action' && s.external && !steps.slice(0, i).some((x) => x.kind === 'approval')) blocking.push(`"${s.label}" calls an external system without an approval gate before it.`);
    if (s.kind === 'ai' && !steps.slice(i + 1).some((x) => x.kind === 'approval')) blocking.push(`AI step "${s.label}" has no human approval after it.`);
  });
  if (steps.at(-1)?.kind !== 'audit') blocking.push('Workflow must end with an audit entry.');
  const external = steps.some((s) => s.kind === 'action' && s.external);
  if (external && !wf.idempotencyKey) blocking.push('External action needs an idempotency key.');
  if (wf.retry && (wf.retry.maxAttempts < 1 || wf.retry.maxAttempts > 10)) blocking.push('Retry attempts must be between 1 and 10.');
  if (wf.consentRequired && !steps.some((s) => s.kind === 'condition' && /consent/i.test(`${s.label} ${s.detail}`))) blocking.push('Messaging workflow needs a consent condition.');
  if (external && !steps.some((s) => s.kind === 'verify')) warnings.push('No verification step after the external action.');
  if (!wf.compensation) warnings.push('No compensation (undo) defined.');
  return { ok: blocking.length === 0, blocking, warnings };
}

/** Exponential backoff in seconds for attempt n (1-based), capped. */
export function backoffSeconds(attempt, { baseSeconds, capSeconds }) {
  if (attempt <= 1 || baseSeconds <= 0) return 0;
  return Math.min(capSeconds, baseSeconds * 2 ** (attempt - 2));
}

/**
 * Simulate one run. Deterministic: `failuresBeforeSuccess` attempts fail, then success.
 * Duplicate events (same idempotency key already processed) are skipped without side effects.
 * Exhausted retries go to the dead-letter queue. External steps are always "simulated", never executed.
 */
export function simulateRun(wf, { failuresBeforeSuccess = 0, duplicate = false } = {}) {
  if (duplicate) return { outcome: 'skipped-duplicate', attempts: 0, timeline: [{ attempt: 0, waitSeconds: 0, result: 'Idempotency key seen before: skipped, no side effects' }] };
  const max = Math.max(1, wf.retry?.maxAttempts ?? 1);
  const timeline = [];
  for (let a = 1; a <= max; a++) {
    const wait = backoffSeconds(a, wf.retry ?? { baseSeconds: 0, capSeconds: 0 });
    if (a > failuresBeforeSuccess) {
      timeline.push({ attempt: a, waitSeconds: wait, result: 'Succeeded (simulated). Waiting at approval gate.' });
      return { outcome: 'awaiting-approval', attempts: a, timeline };
    }
    timeline.push({ attempt: a, waitSeconds: wait, result: 'Failed (simulated timeout)' });
  }
  return { outcome: 'dead-letter', attempts: max, timeline: [...timeline, { attempt: max, waitSeconds: 0, result: 'Retries exhausted → dead-letter queue, compensation proposed' }] };
}

export const RUN_OUTCOME = {
  'awaiting-approval': ['Awaiting approval', 'gold'],
  'skipped-duplicate': ['Duplicate skipped', 'neutral'],
  'dead-letter': ['Dead-letter', 'warn'],
};

/** Can an AI agent perform an action? Read-only tools only; writes always need a human; stopped agents do nothing. */
export function agentDecision(agent, { tool, confidence = 0, estimatedCost = 0, spentThisMonth = 0 }) {
  if (agent.killSwitch) return { allowed: false, reason: 'Agent is stopped (kill switch on).' };
  if (!EXECUTION_ENABLED) return { allowed: false, reason: 'No model is connected in Batch 5.' };
  if (!agent.allowedTools.includes(tool)) return { allowed: false, reason: `Tool "${tool}" is not on the allow list.` };
  if (!tool.startsWith('read:')) return { allowed: false, reason: 'Write tools always need human approval.' };
  if (confidence < agent.minConfidence) return { allowed: false, reason: 'Confidence below threshold: route to human.' };
  if (spentThisMonth + estimatedCost > agent.monthlyBudget) return { allowed: false, reason: 'Monthly budget cap reached.' };
  return { allowed: true, reason: 'Read-only suggestion' };
}

/** Approval queue state machine (session only). Approving records a decision; it never executes anything. */
const TRANSITIONS = { pending: { approve: 'approved', return: 'returned', reject: 'rejected' }, returned: { resubmit: 'pending' } };
export function nextQueueState(state, action) {
  const next = TRANSITIONS[state]?.[action];
  if (!next) throw new Error(`Cannot ${action} an item that is ${state}`);
  return next;
}

/** Event outcome labels for the webhook monitor. */
export const EVENT_OUTCOME = {
  simulated: ['Simulated', 'demo', 'Sample payload, not received from a real system'],
  duplicate: ['Duplicate ignored', 'neutral', 'Same idempotency key as an earlier event'],
  'unverified-signature': ['Signature not verified', 'warn', 'Would be rejected: signature check needs a server-side secret'],
  'rejected-schema': ['Schema rejected', 'warn', 'Payload did not match the expected contract'],
};

/** Credential vault rows: metadata only. Values are never accepted, stored or displayed by the frontend. */
export function vaultRows(connectors) {
  return connectors.map((c) => ({ connector: c.id, name: c.name, label: `${c.id.toUpperCase()}_CREDENTIAL`, status: 'Not configured', storage: 'Server-side secret manager (future)', rotation: 'Every 90 days (proposed)', lastRotated: null, owner: c.owner }));
}

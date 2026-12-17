/**
 * F15 deterministic rules for QA, UAT and launch readiness.
 * The release gate is LOCKED in Batch 5 whatever the checklist says: go-live needs verified evidence
 * from a real backend, security validation and a signed Owner approval (NB-JE-OS-B5-001).
 */

export const SEVERITY = {
  S1: { label: 'S1 Critical', tone: 'warn', blocksRelease: true },
  S2: { label: 'S2 Major', tone: 'warn', blocksRelease: true },
  S3: { label: 'S3 Minor', tone: 'gold', blocksRelease: false },
  S4: { label: 'S4 Cosmetic', tone: 'neutral', blocksRelease: false },
};

export const TEST_TYPE = {
  'automated-ui': ['Automated (prototype)', 'success', 'Covered by an automated test of the UI prototype in this repo. Not production evidence.'],
  'manual-uat': ['Manual UAT', 'gold', 'Needs a person to run it in UAT'],
  'backend-required': ['Needs backend', 'neutral', 'Cannot be tested until a backend exists'],
};

export const isBlocking = (d) => SEVERITY[d.severity]?.blocksRelease && d.status !== 'fixed';

export function filterDefects(defects, { severity = 'all', status = 'all', q = '' } = {}) {
  const s = q.trim().toLowerCase();
  return defects.filter((d) => (severity === 'all' || d.severity === severity) && (status === 'all' || d.status === status)
    && (!s || `${d.id} ${d.title} ${d.area} ${d.portal}`.toLowerCase().includes(s)));
}

/** Validate a new defect draft. */
export function validateDefect({ title = '', severity, area = '' }) {
  const errors = {};
  if (title.trim().length < 5) errors.title = 'Describe the issue in at least 5 characters.';
  if (!SEVERITY[severity]) errors.severity = 'Choose a severity.';
  if (!area.trim()) errors.area = 'Choose an area.';
  return errors;
}

/** Self-review progress. Explicitly not verification. */
export function checklistProgress(items, ticked) {
  const done = items.filter((i) => ticked.has(i.id)).length;
  return { done, total: items.length, percent: Math.round((done / items.length) * 100), label: `${done} of ${items.length} self-reviewed · not formal verification` };
}

/**
 * Release gate. Returns LOCKED with every unmet condition. Ticks never unlock it:
 * an item only counts when it has verified evidence, which the prototype cannot produce.
 */
export function releaseGate({ items, defects, environments, ownerApproval = null, backendAvailable = false }) {
  const reasons = [];
  if (!backendAvailable) reasons.push('No backend: real tests, security validation and data checks cannot run.');
  const noEvidence = items.filter((i) => !i.evidence?.verified);
  if (noEvidence.length) reasons.push(`${noEvidence.length} of ${items.length} acceptance items have no verified evidence.`);
  const blocking = defects.filter(isBlocking);
  if (blocking.length) reasons.push(`${blocking.length} open S1/S2 defect(s).`);
  const prod = environments.find((e) => e.id === 'production');
  if (!prod?.exists) reasons.push('Production environment not provisioned.');
  if (!ownerApproval?.signed) reasons.push('No signed Owner go/no-go approval.');
  return { status: reasons.length ? 'LOCKED' : 'READY_FOR_OWNER', reasons };
}

/** Coverage of features × portals from test cases (for the regression matrix). */
export function coverageMatrix(features, portals, cases) {
  return features.map(([id, name]) => ({
    id, name,
    cells: portals.map((p) => {
      const hits = cases.filter((c) => c.feature === id && c.portals.includes(p));
      if (!hits.length) return { portal: p, level: 'none', count: 0 };
      const level = hits.some((c) => c.type === 'automated-ui') ? 'automated' : hits.some((c) => c.type === 'manual-uat') ? 'manual' : 'backend';
      return { portal: p, level, count: hits.length };
    }),
  }));
}

/** UAT practice result labels (session only). */
export const UAT_RESULT = { 'not-run': ['Not run', 'neutral'], pass: ['Practice pass', 'gold'], fail: ['Practice fail', 'warn'], blocked: ['Blocked', 'neutral'] };

export function uatSummary(run, results) {
  const r = run.cases.map((id) => results[`${run.id}:${id}`] ?? 'not-run');
  return { total: r.length, notRun: r.filter((x) => x === 'not-run').length, pass: r.filter((x) => x === 'pass').length, fail: r.filter((x) => x === 'fail').length, blocked: r.filter((x) => x === 'blocked').length };
}

export function envReadiness(env, checks) {
  const ok = checks.filter(([k]) => env.checks[k]).length;
  return { ok, total: checks.length, ready: ok === checks.length };
}

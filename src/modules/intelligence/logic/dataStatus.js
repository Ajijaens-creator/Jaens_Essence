// ESSENCE Batch 4 — data provenance statuses. Every figure shown in F10–F13 carries one of these.
/** @typedef {'actual'|'demo'|'planning'|'scenario'|'unverified'|'missing'} DataStatus */
export const DATA_STATUS = Object.freeze({
  actual: { label: 'ACTUAL', tone: 'sage', note: 'From a verified source system (none connected in Batch 4).' },
  demo: { label: 'DEMO', tone: 'rose', note: 'Sample record for interface preview only.' },
  planning: { label: 'PLANNING', tone: 'gold', note: 'Owner-approved target or assumption, not a result.' },
  scenario: { label: 'SCENARIO', tone: 'gold', note: 'What-if calculation from planning inputs.' },
  unverified: { label: 'UNVERIFIED', tone: 'muted', note: 'Value exists but has not been validated.' },
  missing: { label: 'MISSING', tone: 'muted', note: 'No source data supplied; value intentionally not shown.' },
});

/** Batch 4 has no live source, so anything claiming 'actual' is downgraded to 'unverified'. */
export function safeStatus(status, { liveSourceConnected = false } = {}) {
  if (!DATA_STATUS[status]) return 'missing';
  if (status === 'actual' && !liveSourceConnected) return 'unverified';
  return status;
}

/**
 * KPI card contract (NB F13): period, unit, source and status are mandatory.
 * Returns a list of problems; empty list means the card may render.
 */
export function validateKpi(k) {
  const problems = [];
  for (const f of ['label', 'period', 'unit', 'source', 'status']) if (!k?.[f]) problems.push(`missing ${f}`);
  if (k?.status && !DATA_STATUS[k.status]) problems.push(`unknown status ${k.status}`);
  if (k && k.value == null && k.status !== 'missing') problems.push('null value must use status missing');
  return problems;
}

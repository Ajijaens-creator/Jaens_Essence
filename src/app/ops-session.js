/**
 * In-memory, per-tab session state for the Batch 2 operations demo.
 * Holds approval decisions and activity entries made while clicking through the prototype.
 * Nothing is persisted: a reload resets everything. No network, no storage APIs.
 */
import { AUDIT_LOG } from '../data/operations.js';

const session = { audit: [], decisions: {} };

const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Record a demo activity (session only). */
export function logActivity(area, action, { actor = 'You (demo)', status = 'Session only' } = {}) {
  session.audit.unshift({ at: stamp(), area, actor, action, status, session: true });
}

/** Session entries first, then the seeded audit trail. `area` filters to one module. */
export const auditFor = (area) => [...session.audit, ...AUDIT_LOG].filter((a) => !area || a.area === area);

export const decide = (id, decision) => { session.decisions[id] = decision; };
export const decisionFor = (id) => session.decisions[id];

/** Test helper. */
export const resetSession = () => { session.audit = []; session.decisions = {}; };

/**
 * In-memory session state for Batch 5 demo interactions. Reset on reload; nothing is persisted or sent.
 */
import { AGENTS, QUEUE, DEFECTS, WORKFLOWS } from './mock.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const fresh = () => ({
  agents: clone(AGENTS),
  queue: clone(QUEUE),
  defects: clone(DEFECTS),
  draftWorkflow: clone(WORKFLOWS[0]),
  ticked: new Set(),
  uat: {},
  audit: [],
});

export const platformSession = fresh();

export function resetPlatformSession() { Object.assign(platformSession, fresh()); }

export function logAction(action, target, result = 'Session only, not executed') {
  const d = new Date();
  platformSession.audit.unshift({ at: `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`, actor: 'You (demo)', action, target, result });
}

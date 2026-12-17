/**
 * Batch 5 knowledge for the ESSENCE AI Copilot mock (F14–F15). Scripted, local, no model and no writes.
 * Anything that would connect a system, run a workflow, store a credential or deploy returns a blocked draft.
 */
import { CONNECTORS, WORKFLOWS, TEST_CASES, RELEASE_ITEMS, ENVIRONMENTS } from './data/mock.js';
import { platformSession } from './data/session.js';
import { releaseGate, isBlocking } from './logic/launch.js';
import { connectorSummary } from './logic/automation.js';

const has = (q, words) => words.some((w) => q.includes(w));

const ACTIONS = [
  { id: 'deploy', words: ['deploy', 'go live now', 'go-live now', 'start go-live', 'launch now', 'release now', 'rilis sekarang', 'luncurkan sekarang', 'publish to production', 'naikkan ke produksi'],
    title: 'Production release · blocked', rows: [['Action', 'Deploy / go live'], ['Gate', 'LOCKED'], ['Status', 'Not executed (demo)']],
    note: 'Go-live needs verified evidence, security validation, provisioned production and a signed Owner approval in a future scope.' },
  { id: 'secret', words: ['api key', 'apikey', 'secret', 'token', 'password', 'kata sandi', 'credential', 'kredensial'],
    title: 'Credential request · refused', rows: [['Action', 'Store or show a credential'], ['Policy', 'Never in the frontend or chat'], ['Status', 'Nothing stored']],
    note: 'Do not paste keys here. Credentials will live only in a server-side secret manager.' },
  { id: 'connect', words: ['connect', 'hubungkan', 'sambungkan', 'integrate now', 'aktifkan integrasi', 'sync now'],
    title: 'Connect integration · requires approval', rows: [['Action', 'Connect external system'], ['Vendor', 'Not selected'], ['Status', 'Not connected (demo)']],
    note: 'Connecting needs a selected vendor, a backend with a secret manager and Owner approval.' },
  { id: 'run', words: ['run workflow', 'jalankan workflow', 'execute', 'eksekusi', 'activate workflow', 'aktifkan workflow', 'send whatsapp', 'kirim wa'],
    title: 'Workflow execution · requires approval', rows: [['Action', 'Run automation'], ['Mode', 'Simulation only'], ['Status', 'Not executed (demo)']],
    note: 'Use the Workflow Builder simulator. Real execution is locked in Batch 5.' },
];

const TOPICS = [
  { id: 'integration', words: ['integrasi', 'integration', 'connector', 'konektor', 'marketplace', 'payment gateway', 'shipping', 'whatsapp', 'holding'] },
  { id: 'workflow', words: ['workflow', 'otomasi', 'automation', 'retry', 'idempoten', 'dead-letter', 'dead letter', 'approval', 'persetujuan', 'exception'] },
  { id: 'agent', words: ['agent', 'agen ai', 'kill switch', 'prompt', 'model'] },
  { id: 'uat', words: ['uat', 'test', 'uji', 'readiness', 'kesiapan', 'qa', 'defect', 'bug', 'cacat'] },
  { id: 'golive', words: ['risiko', 'risk', 'launch', 'release', 'gate', 'checklist', 'rollback', 'monitor'] },
];

export function detectPlatformIntent(query) {
  const q = ` ${String(query).toLowerCase()} `;
  return ACTIONS.find((a) => has(q, a.words))?.id ?? TOPICS.find((t) => has(q, t.words))?.id ?? null;
}

/** Response for Batch 5 topics when the user is in a platform workspace; null otherwise. */
export function respondPlatform(query, ctx = {}) {
  if (ctx.module?.kind !== 'platform') return null;
  const intent = detectPlatformIntent(query);
  const action = ACTIONS.find((a) => a.id === intent);
  if (action) return { intent, text: `I can't do that. ${action.note}`, approval: { title: action.title, rows: action.rows, note: 'Approve is disabled: nothing will be connected, stored, executed or deployed.' } };
  const gate = releaseGate({ items: RELEASE_ITEMS, defects: platformSession.defects, environments: ENVIRONMENTS });
  switch (intent) {
    case 'integration': {
      const s = connectorSummary(CONNECTORS);
      return { intent, text: `DEMO: ${s.total} connector categories, ${s.disconnected} disconnected: ${CONNECTORS.map((c) => c.name).join(', ')}. No vendor is selected and no credential is stored. Each card lists scope, owner and contract gaps.` };
    }
    case 'workflow':
      return { intent, text: `DEMO: ${WORKFLOWS.length} workflow templates. Each runs trigger → conditions → rules → optional AI suggestion → human approval → action → verification → audit. External actions need an idempotency key; failures retry with capped backoff and then go to the dead-letter queue. Everything here is simulated.` };
    case 'agent':
      return { intent, text: `DEMO: ${platformSession.agents.length} proposed agents, all idle because no model is connected. Agents may only use read tools on their allow list; low confidence routes to a person; every agent has a budget cap and a kill switch.` };
    case 'uat': {
      const auto = TEST_CASES.filter((t) => t.type === 'automated-ui').length;
      return { intent, text: `DEMO: ${TEST_CASES.length} test cases; ${auto} have automated checks of the UI prototype (not production evidence), the rest need manual UAT or a backend. ${platformSession.defects.filter(isBlocking).length} open S1/S2 defects block release. No formal UAT has been executed.` };
    }
    case 'golive':
      return { intent, text: `Release gate: ${gate.status}.\n${gate.reasons.map((r) => `• ${r}`).join('\n')}\nChecklist ticks never unlock it.` };
    default:
      return { intent: 'platform-fallback', text: 'DEMO: I can explain connectors, workflows, AI agents, UAT, defects and the release gate. I cannot connect systems, run automations, store credentials or deploy.' };
  }
}

export const PLATFORM_SUGGESTIONS = {
  integration: ['Status integrasi', 'How do retries work?', 'Connect WhatsApp'],
  launch: ['UAT readiness', 'Risiko go-live', 'Deploy to production'],
};

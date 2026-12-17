/**
 * Batch 5 (F14–F15) typed demo data. Everything here is SYNTHETIC.
 * - Connector names are proposed integration CATEGORIES, not selected vendors (NB-JE-OS-B5-001).
 * - No credential values exist anywhere in this file or in the frontend. The vault only lists metadata.
 * - Test, UAT and defect records describe what must be verified later; none of them is evidence.
 */

/** Fixed demo clock so screens and tests are deterministic. */
export const DEMO_NOW = '2027-03-05T10:00:00+07:00';

/**
 * @typedef {'disconnected'|'healthy'|'degraded'|'error'} ConnectorStatus
 * @typedef {{ id:string, name:string, category:string, purpose:string, environment:string, owner:string,
 *   scopes:string[], status:ConnectorStatus, lastSync:null|string, errorQueue:number, credential:'not-configured',
 *   vendor:string, dataIn:string[], dataOut:string[], contractGaps:string[] }} Connector
 */
/** @type {Connector[]} */
export const CONNECTORS = [
  { id: 'payment', name: 'Payment Gateway', category: 'Payments', purpose: 'Payment status and settlement data for invoice matching (F10).', environment: 'Sandbox (planned)', owner: 'Finance Lead',
    scopes: ['read:payments', 'read:settlements'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Not selected',
    dataIn: ['Payment status', 'Settlement report'], dataOut: [], contractGaps: ['Vendor not selected', 'Webhook signature scheme', 'Refund API excluded from scope (no money movement)'] },
  { id: 'shipping', name: 'Shipping & Logistics', category: 'Logistics', purpose: 'Create shipment drafts and receive tracking events for paid orders (F04/F05).', environment: 'Sandbox (planned)', owner: 'Operations Lead',
    scopes: ['write:shipment-draft', 'read:tracking'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Not selected',
    dataIn: ['Tracking status', 'Proof of delivery'], dataOut: ['Shipment draft (after approval)'], contractGaps: ['Courier/aggregator not selected', 'Address data retention', 'Rate card source'] },
  { id: 'marketplace', name: 'Marketplace', category: 'Sales channel', purpose: 'Import marketplace orders and push stock levels for the 9 SKUs (F06).', environment: 'Sandbox (planned)', owner: 'Commerce Lead',
    scopes: ['read:orders', 'write:stock-level'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Not selected',
    dataIn: ['Orders', 'Cancellations'], dataOut: ['Available stock (after approval)'], contractGaps: ['Which marketplaces', 'SKU mapping table', 'Price sync excluded (Owner decision)'] },
  { id: 'whatsapp', name: 'WhatsApp Business', category: 'Messaging', purpose: 'Consent-based order notifications and service replies (F11). Never bulk marketing without consent.', environment: 'Sandbox (planned)', owner: 'CRM Lead',
    scopes: ['send:template-message (consented only)', 'read:delivery-status'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Not selected',
    dataIn: ['Delivery status', 'Opt-out replies'], dataOut: ['Approved template messages'], contractGaps: ['Business verification', 'Template approval process', 'Opt-out sync into consent records'] },
  { id: 'holding', name: 'JAENS Holding OS', category: 'Group reporting', purpose: 'Send approved monthly summaries to the holding group (F13).', environment: 'Not provisioned', owner: 'Owner / Director',
    scopes: ['write:monthly-summary'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Internal (JAENS)',
    dataIn: [], dataOut: ['Approved monthly summary'], contractGaps: ['Holding OS API does not exist yet', 'Report schema', 'Who signs off before sending'] },
  { id: 'ai', name: 'AI Model Provider', category: 'AI orchestration', purpose: 'Model access for ESSENCE AI suggestions. Suggestions only; no autonomous actions.', environment: 'Not provisioned', owner: 'Owner / Director',
    scopes: ['invoke:model (server-side only)'], status: 'disconnected', lastSync: null, errorQueue: 0, credential: 'not-configured', vendor: 'Not selected',
    dataIn: ['Model responses'], dataOut: ['Redacted prompts (no secrets, minimal personal data)'], contractGaps: ['Provider and data-processing terms', 'Budget cap', 'Evaluation set'] },
];

/**
 * @typedef {{ kind:'trigger'|'condition'|'rule'|'ai'|'approval'|'action'|'verify'|'audit', label:string, detail:string, external?:boolean }} Step
 * @typedef {{ id:string, name:string, owner:string, connectors:string[], consentRequired:boolean, idempotencyKey:string,
 *   retry:{ maxAttempts:number, baseSeconds:number, capSeconds:number }, compensation:string, steps:Step[] }} Workflow
 */
const S = (kind, label, detail, external = false) => ({ kind, label, detail, ...(external ? { external } : {}) });

/** @type {Workflow[]} */
export const WORKFLOWS = [
  { id: 'wf-paid-fulfil', name: 'Paid order → fulfillment', owner: 'Operations Lead', connectors: ['payment', 'shipping'], consentRequired: false,
    idempotencyKey: 'order_id + payment_id', retry: { maxAttempts: 5, baseSeconds: 30, capSeconds: 900 }, compensation: 'Cancel shipment draft and release reserved stock',
    steps: [S('trigger', 'Payment confirmed', 'payment.settled event for an order'), S('condition', 'Order is paid in full', 'amount_paid ≥ order_total, currency IDR'),
      S('rule', 'Reserve stock by BOM', 'Ritual bundles reserve component SKUs (Batch 2 BOM)'), S('approval', 'Operations approves', 'Ops Lead confirms pick list'),
      S('action', 'Create shipment draft', 'Shipping connector, draft only', true), S('verify', 'Tracking number received', 'Within 24 h or raise exception'), S('audit', 'Write audit entry', 'Who, what, when, idempotency key')] },
  { id: 'wf-low-stock', name: 'Low stock → replenishment draft', owner: 'Operations Lead', connectors: [], consentRequired: false,
    idempotencyKey: 'sku + reorder_week', retry: { maxAttempts: 3, baseSeconds: 60, capSeconds: 600 }, compensation: 'Discard draft purchase order',
    steps: [S('trigger', 'Stock below reorder point', 'Nightly stock snapshot'), S('rule', 'Compute reorder qty', 'Lead time × average daily sales + safety stock'),
      S('ai', 'AI suggests supplier note', 'Suggestion only, shows confidence and source'), S('approval', 'Owner approves PO draft', 'Purchases above Rp5 jt need Owner'),
      S('action', 'Save PO draft', 'Internal record, not sent to supplier'), S('audit', 'Write audit entry', 'Includes AI suggestion and who accepted it')] },
  { id: 'wf-payment-match', name: 'Payment matching → invoice', owner: 'Finance Lead', connectors: ['payment'], consentRequired: false,
    idempotencyKey: 'bank_ref + amount', retry: { maxAttempts: 5, baseSeconds: 30, capSeconds: 900 }, compensation: 'Unmatch and return to reconciliation queue',
    steps: [S('trigger', 'Settlement line received', 'From payment gateway report'), S('rule', 'Deterministic match', 'Exact amount + reference, else suggest'),
      S('ai', 'AI explains near-matches', 'Never auto-confirms'), S('approval', 'Finance confirms match', 'Every match confirmed by a person'),
      S('action', 'Mark invoice paid (ledger draft)', 'Ledger posting stays locked until backend'), S('verify', 'Reconciliation balanced', 'Bank total = matched total'), S('audit', 'Write audit entry', 'Before/after values')] },
  { id: 'wf-crm-outreach', name: 'Consent-based CRM outreach', owner: 'CRM Lead', connectors: ['whatsapp'], consentRequired: true,
    idempotencyKey: 'customer_id + campaign_id + channel', retry: { maxAttempts: 3, baseSeconds: 120, capSeconds: 1800 }, compensation: 'Suppress follow-ups; log opt-out',
    steps: [S('trigger', 'Customer enters segment', 'e.g. dormant 90 days'), S('condition', 'Channel consent = granted', 'Opted-out or unknown consent is excluded'),
      S('ai', 'AI drafts message', 'Template-based, no price promises'), S('approval', 'CRM Lead approves wording', 'Plus quiet hours check'),
      S('action', 'Send WhatsApp template', 'Consented recipients only', true), S('verify', 'Delivery status', 'Opt-out reply updates consent'), S('audit', 'Write audit entry', 'Recipient count, template id')] },
  { id: 'wf-ai-exception', name: 'AI exception → human approval', owner: 'Owner / Director', connectors: ['ai'], consentRequired: false,
    idempotencyKey: 'exception_id', retry: { maxAttempts: 1, baseSeconds: 0, capSeconds: 0 }, compensation: 'None needed: nothing executes without approval',
    steps: [S('trigger', 'AI confidence below threshold', 'or policy flag raised'), S('rule', 'Route by risk', 'Finance → Finance Lead, pricing → Owner'),
      S('approval', 'Human decides', 'Approve, return or reject with reason'), S('audit', 'Write audit entry', 'AI input, output, prompt version, decision')] },
];

/**
 * @typedef {{ id:string, name:string, purpose:string, capabilities:string[], allowedTools:string[], dataScope:string,
 *   minConfidence:number, approval:string, rateLimit:string, monthlyBudget:number, prompts:{version:string, date:string, note:string}[],
 *   evaluation:null|number, killSwitch:boolean }} Agent
 */
/** @type {Agent[]} killSwitch true = agent is stopped. All start stopped because no model is connected. */
export const AGENTS = [
  { id: 'ag-ops', name: 'Ops Exception Agent', purpose: 'Explains stuck orders and suggests the next step.', capabilities: ['Summarise order timeline', 'Suggest next action'],
    allowedTools: ['read:orders', 'read:stock'], dataScope: 'Operations portal, no customer contact data', minConfidence: 0.8, approval: 'Operations Lead approves any action',
    rateLimit: '60 calls / hour', monthlyBudget: 500_000, prompts: [{ version: 'v0.2', date: '2027-02-20', note: 'Added stock reservation context' }, { version: 'v0.1', date: '2027-02-01', note: 'Initial draft' }], evaluation: null, killSwitch: true },
  { id: 'ag-fin', name: 'Finance Matching Assistant', purpose: 'Explains near-match bank lines; never confirms them.', capabilities: ['Explain match candidates', 'Flag duplicates'],
    allowedTools: ['read:bank-lines', 'read:invoices'], dataScope: 'Finance workspace only', minConfidence: 0.9, approval: 'Finance Lead confirms every match',
    rateLimit: '120 calls / hour', monthlyBudget: 750_000, prompts: [{ version: 'v0.1', date: '2027-02-10', note: 'Initial draft' }], evaluation: null, killSwitch: true },
  { id: 'ag-crm', name: 'CRM Draft Writer', purpose: 'Drafts consent-checked customer messages for review.', capabilities: ['Draft message', 'Suggest segment'],
    allowedTools: ['read:segments', 'read:consent'], dataScope: 'Consumers with recorded consent; partners excluded', minConfidence: 0.75, approval: 'CRM Lead approves every message',
    rateLimit: '30 calls / hour', monthlyBudget: 400_000, prompts: [{ version: 'v0.3', date: '2027-02-25', note: 'Removed price promises' }, { version: 'v0.2', date: '2027-02-12', note: 'Tone guide' }], evaluation: null, killSwitch: true },
  { id: 'ag-qa', name: 'QA Test Assistant', purpose: 'Suggests test cases and summarises UAT notes.', capabilities: ['Suggest test cases', 'Summarise defects'],
    allowedTools: ['read:test-cases', 'read:defects'], dataScope: 'QA workspace only', minConfidence: 0.7, approval: 'QA Lead accepts suggestions',
    rateLimit: '60 calls / hour', monthlyBudget: 250_000, prompts: [{ version: 'v0.1', date: '2027-03-01', note: 'Initial draft' }], evaluation: null, killSwitch: true },
];

/** @typedef {{ id:string, at:string, source:string, type:string, key:string, outcome:'simulated'|'duplicate'|'unverified-signature'|'rejected-schema' }} EventRecord */
/** @type {EventRecord[]} */
export const EVENTS = [
  { id: 'EVT-DEMO-01', at: '2027-03-05 09:40', source: 'payment', type: 'payment.settled', key: 'ORD-DEMO-1041:PAY-DEMO-77', outcome: 'simulated' },
  { id: 'EVT-DEMO-02', at: '2027-03-05 09:41', source: 'payment', type: 'payment.settled', key: 'ORD-DEMO-1041:PAY-DEMO-77', outcome: 'duplicate' },
  { id: 'EVT-DEMO-03', at: '2027-03-05 09:44', source: 'marketplace', type: 'order.created', key: 'MP-DEMO-5520', outcome: 'simulated' },
  { id: 'EVT-DEMO-04', at: '2027-03-05 09:47', source: 'shipping', type: 'shipment.updated', key: 'SHP-DEMO-301', outcome: 'unverified-signature' },
  { id: 'EVT-DEMO-05', at: '2027-03-05 09:52', source: 'whatsapp', type: 'message.reply', key: 'WA-DEMO-88', outcome: 'simulated' },
  { id: 'EVT-DEMO-06', at: '2027-03-05 09:55', source: 'marketplace', type: 'order.cancelled', key: 'MP-DEMO-5521', outcome: 'rejected-schema' },
];

/** Run scenarios used by the simulator: how many attempts fail before success (Infinity = never succeeds). */
export const RUN_SCENARIOS = [
  { id: 'RUN-DEMO-101', workflow: 'wf-paid-fulfil', failuresBeforeSuccess: 0, duplicate: false, startedAt: '2027-03-05 09:40' },
  { id: 'RUN-DEMO-102', workflow: 'wf-paid-fulfil', failuresBeforeSuccess: 0, duplicate: true, startedAt: '2027-03-05 09:41' },
  { id: 'RUN-DEMO-103', workflow: 'wf-payment-match', failuresBeforeSuccess: 2, duplicate: false, startedAt: '2027-03-05 09:45' },
  { id: 'RUN-DEMO-104', workflow: 'wf-crm-outreach', failuresBeforeSuccess: Infinity, duplicate: false, startedAt: '2027-03-05 09:50' },
  { id: 'RUN-DEMO-105', workflow: 'wf-low-stock', failuresBeforeSuccess: 0, duplicate: false, startedAt: '2027-03-05 09:58' },
];

/** @typedef {{ id:string, kind:'approval'|'exception', workflow:string, summary:string, risk:'low'|'medium'|'high', from:string, approver:string, state:'pending'|'approved'|'returned'|'rejected' }} QueueItem */
/** @type {QueueItem[]} */
export const QUEUE = [
  { id: 'APR-DEMO-01', kind: 'approval', workflow: 'wf-paid-fulfil', summary: 'Shipment draft for ORD-DEMO-1041 (Complete Ritual × 2)', risk: 'low', from: 'Rule engine', approver: 'Operations Lead', state: 'pending' },
  { id: 'APR-DEMO-02', kind: 'approval', workflow: 'wf-low-stock', summary: 'PO draft: Body Mist 200 pcs (above Rp5 jt)', risk: 'medium', from: 'Rule engine + AI note', approver: 'Owner / Director', state: 'pending' },
  { id: 'EXC-DEMO-03', kind: 'exception', workflow: 'wf-payment-match', summary: 'Bank line Rp1.250.000 has two possible invoices', risk: 'medium', from: 'Finance Matching Assistant (confidence 0.62)', approver: 'Finance Lead', state: 'pending' },
  { id: 'EXC-DEMO-04', kind: 'exception', workflow: 'wf-crm-outreach', summary: '14 recipients excluded: consent unknown or opted out', risk: 'high', from: 'Consent rule', approver: 'CRM Lead', state: 'pending' },
  { id: 'EXC-DEMO-05', kind: 'exception', workflow: 'wf-crm-outreach', summary: 'Dead-letter: message send failed after 3 attempts', risk: 'high', from: 'Retry policy', approver: 'CRM Lead', state: 'pending' },
];

/* ------------------------------ F15 ------------------------------ */

export const FEATURES = [
  ['F00', 'Shell & navigation'], ['F01', 'Portals & roles'], ['F02', 'AI Copilot preview'], ['F03', 'Product & BOM'], ['F04', 'Inventory & warehouse'],
  ['F05', 'Orders & fulfilment'], ['F06', 'Commerce & channels'], ['F07', 'Distributor'], ['F08', 'Agent & seller'], ['F09', 'Dropship & referrals'],
  ['F10', 'Finance & accounting'], ['F11', 'CRM & loyalty'], ['F12', 'Marketing & campaign'], ['F13', 'Executive command'], ['F14', 'Integration & automation'],
];
export const PORTAL_IDS = ['management', 'operations', 'distributor', 'agent', 'dropship', 'commerce'];

/**
 * @typedef {{ id:string, title:string, area:string, feature:string, portals:string[], type:'automated-ui'|'manual-uat'|'backend-required',
 *   priority:'P1'|'P2'|'P3', ref?:string }} TestCase
 * type 'automated-ui' = covered by an automated test of the UI prototype logic in this repo (not production evidence).
 */
/** @type {TestCase[]} */
export const TEST_CASES = [
  { id: 'TC-001', title: 'Every portal and page renders without errors or overflow', area: 'Navigation', feature: 'F00', portals: PORTAL_IDS, type: 'automated-ui', priority: 'P1', ref: 'tests/e2e/smoke.spec.js' },
  { id: 'TC-002', title: 'Ritual bundles consume component SKUs by BOM', area: 'SKU / BOM inventory', feature: 'F03', portals: ['operations'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/operations.test.js' },
  { id: 'TC-003', title: 'Stock movements post to the right warehouse and never go negative', area: 'SKU / BOM inventory', feature: 'F04', portals: ['operations'], type: 'backend-required', priority: 'P1' },
  { id: 'TC-004', title: 'Partner tier price applied by tier and quantity', area: 'Partner pricing', feature: 'F07', portals: ['distributor', 'agent'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/sales.test.js' },
  { id: 'TC-005', title: 'Wholesale discount and dropship commission never stack', area: 'Partner pricing', feature: 'F09', portals: ['dropship', 'agent'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/sales.test.js' },
  { id: 'TC-006', title: 'Journals balance (debits = credits) before submit', area: 'Ledger integrity', feature: 'F10', portals: ['management'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/intelligence.test.js' },
  { id: 'TC-007', title: 'Posted ledger cannot be edited, only reversed', area: 'Ledger integrity', feature: 'F10', portals: ['management'], type: 'backend-required', priority: 'P1' },
  { id: 'TC-008', title: 'Bank reconciliation balances against real bank feed', area: 'Reconciliation', feature: 'F10', portals: ['management'], type: 'backend-required', priority: 'P1' },
  { id: 'TC-009', title: 'Opted-out customers excluded from every outbound channel', area: 'CRM consent', feature: 'F11', portals: ['management', 'commerce'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/intelligence.test.js' },
  { id: 'TC-010', title: 'Role can only reach permitted portals and actions (server enforced)', area: 'RBAC', feature: 'F01', portals: PORTAL_IDS, type: 'backend-required', priority: 'P1' },
  { id: 'TC-011', title: 'No secrets in frontend bundle; API keys server-side only', area: 'API security', feature: 'F14', portals: ['management'], type: 'automated-ui', priority: 'P1', ref: 'tests/unit/platform.test.js' },
  { id: 'TC-012', title: 'Webhook signatures verified and duplicates ignored (idempotency)', area: 'API security', feature: 'F14', portals: ['management'], type: 'backend-required', priority: 'P1' },
  { id: 'TC-013', title: 'Keyboard navigation, focus order and dialogs usable without a mouse', area: 'Accessibility', feature: 'F00', portals: PORTAL_IDS, type: 'manual-uat', priority: 'P2' },
  { id: 'TC-014', title: 'Key pages load under agreed time on mid-range phone', area: 'Performance', feature: 'F00', portals: PORTAL_IDS, type: 'backend-required', priority: 'P2' },
  { id: 'TC-015', title: 'Backup restored to a clean environment and verified', area: 'Backup / restore', feature: 'F14', portals: [], type: 'backend-required', priority: 'P1' },
  { id: 'TC-016', title: 'Each portal role completes its training scenario', area: 'Operational training', feature: 'F01', portals: PORTAL_IDS, type: 'manual-uat', priority: 'P2' },
  { id: 'TC-017', title: 'AI never executes payments, messages or postings without approval', area: 'AI guardrails', feature: 'F02', portals: PORTAL_IDS, type: 'automated-ui', priority: 'P1', ref: 'tests/unit/app.test.js' },
  { id: 'TC-018', title: 'Campaign checks block stacking, missing stock and no-consent audiences', area: 'Marketing governance', feature: 'F12', portals: ['management'], type: 'automated-ui', priority: 'P2', ref: 'tests/unit/intelligence.test.js' },
  { id: 'TC-019', title: 'Executive KPIs always show period, unit, source and status', area: 'Data provenance', feature: 'F13', portals: ['management'], type: 'automated-ui', priority: 'P2', ref: 'tests/unit/intelligence.test.js' },
  { id: 'TC-020', title: 'Marketplace order imported once and mapped to the right SKU', area: 'Integration', feature: 'F06', portals: ['commerce'], type: 'backend-required', priority: 'P1' },
];

/** @typedef {{ id:string, name:string, cycle:string, window:string, testers:string, cases:string[] }} UatRun */
/** @type {UatRun[]} Dates are not set: no release date is assumed. */
export const UAT_RUNS = [
  { id: 'UAT-1', name: 'Core operations', cycle: 'Cycle 1 (planned)', window: 'To be scheduled', testers: 'Operations Lead, Warehouse staff', cases: ['TC-002', 'TC-003', 'TC-013'] },
  { id: 'UAT-2', name: 'Partner pricing & orders', cycle: 'Cycle 1 (planned)', window: 'To be scheduled', testers: 'Distributor, Agent and Dropship pilots', cases: ['TC-004', 'TC-005', 'TC-020'] },
  { id: 'UAT-3', name: 'Finance & CRM controls', cycle: 'Cycle 1 (planned)', window: 'To be scheduled', testers: 'Finance Lead, CRM Lead', cases: ['TC-006', 'TC-007', 'TC-008', 'TC-009'] },
  { id: 'UAT-4', name: 'Security & recovery', cycle: 'Cycle 2 (planned)', window: 'Needs backend', testers: 'IT / security reviewer', cases: ['TC-010', 'TC-011', 'TC-012', 'TC-015'] },
];

/** @typedef {{ id:string, title:string, severity:'S1'|'S2'|'S3'|'S4', area:string, portal:string, status:'open'|'in-progress'|'fixed'|'deferred', note:string }} Defect */
/** @type {Defect[]} Sample issues: several reflect real open gaps of the prototype. */
export const DEFECTS = [
  { id: 'DEF-DEMO-01', title: 'No backend: orders, stock and ledger cannot be saved', severity: 'S1', area: 'Platform', portal: 'All', status: 'open', note: 'Expected for UI-only batches; blocks go-live.' },
  { id: 'DEF-DEMO-02', title: 'COGS/HPP not validated, so profit cannot be shown', severity: 'S2', area: 'Ledger integrity', portal: 'Management', status: 'open', note: 'Needs validated BOM costs (Batch 4 open decision).' },
  { id: 'DEF-DEMO-03', title: 'Permissions are shown but not enforced', severity: 'S1', area: 'RBAC', portal: 'All', status: 'open', note: 'Server-side enforcement required.' },
  { id: 'DEF-DEMO-04', title: 'Copilot answers are scripted, not a real model', severity: 'S3', area: 'AI', portal: 'All', status: 'deferred', note: 'By design in prototype.' },
  { id: 'DEF-DEMO-05', title: 'Bahasa Indonesia UI not available yet', severity: 'S3', area: 'Training', portal: 'All', status: 'open', note: 'Affects partner adoption.' },
  { id: 'DEF-DEMO-06', title: 'Long product names wrap awkwardly in POS cart on small phones', severity: 'S4', area: 'UI', portal: 'Commerce', status: 'in-progress', note: 'Sample cosmetic issue.' },
];

/** Release acceptance items (NB-JE-OS-B5-001 F15). evidence is always null in the prototype. */
export const RELEASE_ITEMS = [
  { id: 'R01', label: 'SKU/BOM inventory movements correct', tests: ['TC-002', 'TC-003'] },
  { id: 'R02', label: 'Partner tier pricing and commission non-stacking', tests: ['TC-004', 'TC-005'] },
  { id: 'R03', label: 'Financial ledger integrity and reconciliation', tests: ['TC-006', 'TC-007', 'TC-008'] },
  { id: 'R04', label: 'CRM consent enforced on every channel', tests: ['TC-009'] },
  { id: 'R05', label: 'RBAC enforced server-side', tests: ['TC-010'] },
  { id: 'R06', label: 'API security: secrets isolated, webhooks verified', tests: ['TC-011', 'TC-012'] },
  { id: 'R07', label: 'Accessible UI (keyboard, contrast, screen reader)', tests: ['TC-013'] },
  { id: 'R08', label: 'Performance on target devices', tests: ['TC-014'] },
  { id: 'R09', label: 'Backup and restore rehearsed', tests: ['TC-015'] },
  { id: 'R10', label: 'Operational training completed per role', tests: ['TC-016'] },
  { id: 'R11', label: 'Signed Owner approval recorded', tests: [] },
].map((x) => ({ ...x, evidence: null }));

/** Training per portal role. Progress is planned, not measured. */
export const TRAINING = [
  { role: 'Owner / Director', portal: 'management', modules: ['Dashboards & approvals', 'Go-live decision'], material: 'Outline drafted', completed: null },
  { role: 'Operations Lead', portal: 'operations', modules: ['Stock & BOM', 'Fulfilment workflow', 'Exception queue'], material: 'Outline drafted', completed: null },
  { role: 'Distributor Partner', portal: 'distributor', modules: ['Ordering', 'Tier pricing'], material: 'Not started', completed: null },
  { role: 'Agent / Reseller', portal: 'agent', modules: ['Ordering', 'Commission & tiers'], material: 'Not started', completed: null },
  { role: 'Dropship Seller', portal: 'dropship', modules: ['Referral links', 'Wallet & payouts'], material: 'Not started', completed: null },
  { role: 'Store & Channel Team', portal: 'commerce', modules: ['POS', 'Marketplace orders', 'Customer consent'], material: 'Outline drafted', completed: null },
];

/** Environments. Only the local/preview UI exists today. */
export const ENVIRONMENTS = [
  { id: 'dev', name: 'Local development', exists: true, note: 'Vite dev server, UI only', checks: { frontend: true, backend: false, database: false, secrets: false, monitoring: false, backup: false } },
  { id: 'preview', name: 'Private preview', exists: true, note: 'Static build shared privately for Owner review', checks: { frontend: true, backend: false, database: false, secrets: false, monitoring: false, backup: false } },
  { id: 'staging', name: 'Staging', exists: false, note: 'Not provisioned', checks: { frontend: false, backend: false, database: false, secrets: false, monitoring: false, backup: false } },
  { id: 'production', name: 'Production', exists: false, note: 'Not provisioned · locked', checks: { frontend: false, backend: false, database: false, secrets: false, monitoring: false, backup: false } },
];
export const ENV_CHECKS = [['frontend', 'Frontend build'], ['backend', 'Backend / API'], ['database', 'Database'], ['secrets', 'Secret manager'], ['monitoring', 'Monitoring & alerts'], ['backup', 'Backup & restore']];

/** Proposed post-launch signals and rollback steps (preview only). */
export const MONITORS = [
  { id: 'M1', signal: 'Order error rate', threshold: '> 2% in 15 min', action: 'Page Operations Lead' },
  { id: 'M2', signal: 'Payment webhook failures', threshold: '> 5 in 10 min', action: 'Pause payment workflows' },
  { id: 'M3', signal: 'Stock mismatch vs marketplace', threshold: 'Any SKU off by > 5 units', action: 'Stop stock sync, raise exception' },
  { id: 'M4', signal: 'Outbound message opt-out rate', threshold: '> 3% per campaign', action: 'Stop campaign, review consent' },
  { id: 'M5', signal: 'AI cost vs budget', threshold: '> 80% monthly budget', action: 'Kill switch on non-essential agents' },
];
export const ROLLBACK = [
  'Freeze new orders on the affected channel (banner to partners).',
  'Disable the affected workflows and agents with their kill switch.',
  'Redeploy the last known good version (needs deployment pipeline).',
  'Restore data from the last verified backup if data was corrupted.',
  'Reconcile stock and ledger, then reopen with Owner approval.',
];

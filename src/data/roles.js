/**
 * Role templates for the six portals (NB-JE-OS-ROLE-DEMO-001).
 *
 * The 17 roles below are PROPOSALS for UI preview, not an approved organisation chart.
 * This file is declarative on purpose: the same shape (resource × action × scope, plus
 * approval gates) can later be loaded by a server-side authorisation service.
 *
 * IMPORTANT: nothing here is a security boundary. The browser only uses this config to decide
 * what to *show*. Real enforcement (deny-by-default RBAC/ABAC, data scoping, approvals, audit)
 * must happen on the backend, which does not exist yet.
 */

/**
 * @typedef {'view'|'create'|'edit'|'approve'|'export'} Action
 * @typedef {'hq'|'warehouse'|'outlet'|'channel'|'partner'|'own'} Scope
 * @typedef {'plan'|'finance'|'payouts'|'pricing'|'marketing'|'users'|'audit'|'integrations'|'launch'|'products'|'inventory'|'purchasing'|'fulfillment'|'partner_orders'|'customers'|'sales'|'commissions'|'pos'} Resource
 *
 * @typedef {object} Policy
 * @property {Resource} resource
 * @property {Action[]} actions      Actions the role may request on this resource.
 * @property {Action[]} approval     Subset of `actions` that only creates a request for someone else to approve.
 * @property {Scope}    scope        Which records the role may see/act on.
 *
 * @typedef {string | {ref:string,id:string,name:string} | {id:string,name:string,icon:string,kind:string,[k:string]:any}} ModuleRef
 *   A string reuses a module of the portal (data/portals.js); `{ ref, id, name }` reuses one under another
 *   id (e.g. Batch 2's operations overview next to the role dashboard); any other object is a role workspace.
 *
 * @typedef {object} QuickAction
 * @property {string} label
 * @property {Resource} resource
 * @property {Action} action
 *
 * @typedef {object} RoleTemplate
 * @property {string} id
 * @property {string} portal         Portal id.
 * @property {string} name
 * @property {string} summary
 * @property {Scope}  scope          Default data scope shown in the UI.
 * @property {string} [tier]         Partner tier id (data/partners.js) for pricing previews.
 * @property {'desktop'|'mobile'|'touch'} density  Layout emphasis (NV: sellers mobile-first, cashier touch).
 * @property {ModuleRef[]} modules   Sidebar order; the first one is the role dashboard.
 * @property {{label:string,value:string,note:string}[]} metrics
 * @property {'plan'|'stock'|'tier'|'queue'|'pos'} focus  Main dashboard panel.
 * @property {string} queue          Workspace dataset shown as "My work queue".
 * @property {QuickAction[]} quick
 * @property {string[]} ai           Contextual copilot prompts.
 * @property {Policy[]} policies
 */

export const ACTIONS = /** @type {const} */ (['view', 'create', 'edit', 'approve', 'export']);
export const ACTION_LABEL = { view: 'View', create: 'Create', edit: 'Edit', approve: 'Approve', export: 'Export' };
const CODE = { v: 'view', c: 'create', e: 'edit', a: 'approve', x: 'export' };

export const SCOPES = {
  hq: { label: 'Head office (all records)', short: 'HQ' },
  warehouse: { label: 'Assigned warehouse', short: 'Warehouse' },
  outlet: { label: 'Assigned outlet', short: 'Outlet' },
  channel: { label: 'Online channels', short: 'Online' },
  partner: { label: 'Own partner organisation', short: 'Partner' },
  own: { label: 'Own records & own customers', short: 'Own' },
};

export const RESOURCES = {
  plan: { label: 'Plan & KPIs', sensitive: false },
  finance: { label: 'Finance & ledger', sensitive: true },
  payouts: { label: 'Payouts & refunds', sensitive: true },
  pricing: { label: 'Prices & tiers', sensitive: true },
  marketing: { label: 'Campaigns & links', sensitive: false },
  users: { label: 'Accounts & roles', sensitive: true },
  audit: { label: 'Audit log', sensitive: false },
  integrations: { label: 'Integrations & automation', sensitive: true },
  launch: { label: 'QA, UAT & go-live', sensitive: true },
  products: { label: 'Products & BOM', sensitive: false },
  inventory: { label: 'Inventory & stock', sensitive: false },
  purchasing: { label: 'Purchasing & receiving', sensitive: false },
  fulfillment: { label: 'Fulfilment, QC & shipping', sensitive: false },
  partner_orders: { label: 'Partner orders', sensitive: false },
  customers: { label: 'Customers', sensitive: true },
  sales: { label: 'Sales orders', sensitive: false },
  commissions: { label: 'Commissions', sensitive: true },
  pos: { label: 'POS & payments', sensitive: true },
};

/** Who would approve a gated request (proposal, for Owner review). */
export const APPROVERS = {
  plan: 'Owner / CEO', finance: 'Owner / CEO', payouts: 'Finance Manager + Owner', pricing: 'Owner / CEO',
  marketing: 'Marketing Manager', users: 'Owner / CEO', audit: '—', integrations: 'Owner / CEO', launch: 'Owner / CEO (go-live sign-off)',
  products: 'Operations Manager', inventory: 'Warehouse Supervisor', purchasing: 'Finance Manager',
  fulfillment: 'Warehouse Supervisor', partner_orders: 'ESSENCE HQ sales admin', customers: 'Marketing Manager',
  sales: 'Outlet Supervisor / HQ', commissions: 'Finance Manager', pos: 'Outlet Supervisor',
};

/** p('inventory', 'vce', 'warehouse', 'c') → view/create/edit on own warehouse; create needs approval. */
function p(resource, actions, scope, approval = '') {
  return { resource, actions: [...actions].map((k) => CODE[k]), approval: [...approval].map((k) => CODE[k]), scope };
}
const w = (id, name, icon, dataset, resource, opts = {}) => ({ id, name, icon, kind: 'role-workspace', dataset, resource, ...opts });

/** @type {RoleTemplate[]} */
export const ROLES = [
  /* ---------------- Management ---------------- */
  {
    id: 'owner-ceo', portal: 'management', name: 'Owner / CEO', scope: 'hq', density: 'desktop',
    summary: 'Whole-business view: plan, partners, approvals and reports. Final approver for money, prices and access.',
    modules: ['overview', 'revenue', 'partners', w('approvals', 'Approvals', 'check', 'approvals', 'payouts', { newLabel: null }), w('audit', 'Audit Log', 'shield', 'audit', 'audit', { newLabel: null }), 'executive', 'finance', 'crm', 'marketing', 'integration', 'launch'],
    metrics: [
      { label: '2027 net revenue target', value: 'Rp2 M', note: 'Planning scenario' },
      { label: 'Approvals waiting', value: '5', note: 'Sample queue' },
      { label: 'Partner tiers', value: '6', note: 'Incl. 1 proposed' },
      { label: 'Planned cost ratio', value: '25%', note: 'Assumption, not margin' },
    ],
    focus: 'plan', queue: 'approvals',
    quick: [{ label: 'Review approvals', resource: 'payouts', action: 'approve' }, { label: 'Change a partner tier', resource: 'pricing', action: 'edit' }, { label: 'Export board report', resource: 'plan', action: 'export' }, { label: 'Grant a role', resource: 'users', action: 'create' }],
    ai: ['Show 2027 sales plan', 'Planning cost assumptions', 'What needs my approval?', 'What can I access?'],
    policies: [p('plan', 'vex', 'hq'), p('finance', 'vx', 'hq'), p('payouts', 'va', 'hq'), p('pricing', 'vea', 'hq', 'e'), p('marketing', 'va', 'hq'), p('users', 'vca', 'hq', 'c'), p('audit', 'vx', 'hq'), p('integrations', 'va', 'hq'), p('launch', 'va', 'hq'), p('products', 'v', 'hq'), p('inventory', 'v', 'hq'), p('purchasing', 'va', 'hq'), p('fulfillment', 'v', 'hq'), p('partner_orders', 'va', 'hq'), p('customers', 'v', 'hq'), p('sales', 'vx', 'hq'), p('commissions', 'va', 'hq'), p('pos', 'v', 'hq')],
  },
  {
    id: 'finance-manager', portal: 'management', name: 'Finance Manager', scope: 'hq', density: 'desktop',
    summary: 'Ledger structure, receivables & payables, reconciliation and payout preparation. Payouts still need Owner approval.',
    modules: ['overview', 'revenue', w('payout-review', 'Payout Preparation', 'wallet', 'payoutReview', 'payouts'), w('finance-approvals', 'PO & Spend Approvals', 'clipboard', 'approvals', 'purchasing', { newLabel: null }), 'finance', 'launch'],
    metrics: [
      { label: 'Open receivables', value: 'Rp86 jt', note: 'Sample partners' },
      { label: 'Unmatched items', value: '4', note: 'Sample reconciliation' },
      { label: 'Payouts to prepare', value: '6', note: 'Sample dropship' },
      { label: 'Profit & loss', value: 'Not shown', note: 'COGS not validated' },
    ],
    focus: 'queue', queue: 'recon',
    quick: [{ label: 'Draft journal entry', resource: 'finance', action: 'create' }, { label: 'Prepare payout batch', resource: 'payouts', action: 'create' }, { label: 'Approve purchase order', resource: 'purchasing', action: 'approve' }, { label: 'Change prices', resource: 'pricing', action: 'edit' }],
    ai: ['Planning cost assumptions', 'Request payout', 'What can I access?', 'Show 2027 sales plan'],
    policies: [p('plan', 'v', 'hq'), p('finance', 'vcex', 'hq', 'e'), p('payouts', 'vcx', 'hq', 'c'), p('pricing', 'v', 'hq'), p('purchasing', 'va', 'hq'), p('partner_orders', 'v', 'hq'), p('sales', 'vx', 'hq'), p('commissions', 'vx', 'hq'), p('pos', 'vx', 'hq'), p('audit', 'v', 'hq'), p('launch', 'v', 'hq')],
  },
  {
    id: 'marketing-manager', portal: 'management', name: 'Marketing Manager', scope: 'hq', density: 'desktop',
    summary: 'Campaign planning, customer segments, channel performance and creative approval. Budgets above plan go to the Owner.',
    modules: ['overview', 'revenue', w('creatives', 'Creative Review', 'sparkles', 'creatives', 'marketing'), 'marketing', 'crm'],
    metrics: [
      { label: 'Campaigns planned', value: '5', note: 'Sample' },
      { label: 'Creatives to review', value: '4', note: 'Sample' },
      { label: 'Segments', value: '6', note: 'Illustrative' },
      { label: 'ROAS', value: 'Not shown', note: 'No validated spend data' },
    ],
    focus: 'queue', queue: 'creatives',
    quick: [{ label: 'Draft campaign', resource: 'marketing', action: 'create' }, { label: 'Approve creative', resource: 'marketing', action: 'approve' }, { label: 'Export customer list', resource: 'customers', action: 'export' }, { label: 'Change retail price', resource: 'pricing', action: 'edit' }],
    ai: ['Campaign ideas for bundles', 'Bundle prices', 'What can I access?', 'Show 2027 sales plan'],
    policies: [p('plan', 'v', 'hq'), p('marketing', 'vcea', 'hq', 'c'), p('customers', 'vx', 'hq', 'x'), p('sales', 'v', 'hq'), p('products', 'v', 'hq'), p('pricing', 'v', 'hq')],
  },
  {
    id: 'system-admin', portal: 'management', name: 'System Administrator', scope: 'hq', density: 'desktop',
    summary: 'Accounts, role assignments, portal access, audit, integration & automation (F14) and QA/UAT/launch readiness (F15). Cannot see financial or customer records.',
    modules: ['overview', w('accounts', 'Accounts & Roles', 'users', 'accounts', 'users'), w('portal-access', 'Portal Access', 'shield', 'access', 'users'), w('audit', 'Audit Log', 'file', 'audit', 'audit', { newLabel: null }), 'integration', 'launch'],
    metrics: [
      { label: 'Demo accounts', value: '8', note: 'Synthetic' },
      { label: 'Role templates', value: '17', note: 'Proposed' },
      { label: 'Pending role grants', value: '2', note: 'Need Owner approval' },
      { label: 'Live integrations', value: '0', note: 'None connected' },
    ],
    focus: 'queue', queue: 'accounts',
    quick: [{ label: 'Invite account', resource: 'users', action: 'create' }, { label: 'Change a role grant', resource: 'users', action: 'edit' }, { label: 'Export audit log', resource: 'audit', action: 'export' }, { label: 'Open finance ledger', resource: 'finance', action: 'view' }],
    ai: ['What can I access?', 'Who approves role changes?', 'Integration status', 'Show 2027 sales plan'],
    policies: [p('users', 'vce', 'hq', 'ce'), p('audit', 'vx', 'hq'), p('integrations', 'vce', 'hq', 'ce'), p('launch', 'vce', 'hq', 'e')],
  },

  /* ---------------- Operations ---------------- */
  {
    id: 'operations-manager', portal: 'operations', name: 'Operations Manager', scope: 'hq', density: 'desktop',
    summary: 'Product master, bundling, procurement, inventory control, fulfilment and quality across all warehouses.',
    modules: ['overview', { ref: 'overview', id: 'ops-dashboard', name: 'Operations Dashboard' }, 'products', 'bundling', 'pricing', 'purchasing', 'receiving', 'inventory', 'fulfillment', 'shipping', 'copilot'],
    metrics: [
      { label: 'Product master', value: '9 SKU', note: '6 singles · 3 rituals' },
      { label: 'POs awaiting approval', value: '2', note: 'Sample' },
      { label: 'Orders to fulfil', value: '18', note: 'Sample' },
      { label: 'QC holds', value: '3', note: 'Sample' },
    ],
    focus: 'stock', queue: 'exceptions',
    quick: [{ label: 'Draft purchase order', resource: 'purchasing', action: 'create' }, { label: 'Edit product master', resource: 'products', action: 'edit' }, { label: 'Approve stock adjustment', resource: 'inventory', action: 'approve' }, { label: 'Change prices', resource: 'pricing', action: 'edit' }],
    ai: ['Check stock', 'Create purchase order', 'Bundle prices', 'What can I access?'],
    policies: [p('plan', 'v', 'hq'), p('pricing', 'v', 'hq'), p('products', 'vce', 'hq', 'e'), p('inventory', 'vcea', 'hq'), p('purchasing', 'vce', 'hq', 'c'), p('fulfillment', 'vcea', 'hq'), p('partner_orders', 'v', 'hq'), p('sales', 'v', 'hq')],
  },
  {
    id: 'warehouse-supervisor', portal: 'operations', name: 'Warehouse Supervisor', scope: 'warehouse', density: 'desktop',
    summary: 'Receiving, stock by location, stock opname, picking & packing and dispatch for the assigned warehouse.',
    modules: ['overview', 'receiving', 'inventory', w('opname', 'Stock Opname', 'check', 'opname', 'inventory'), w('picking', 'Picking & Packing', 'package', 'picking', 'fulfillment'), w('dispatch', 'Dispatch', 'truck', 'dispatch', 'fulfillment'), w('exceptions', 'Stock Exceptions', 'info', 'exceptions', 'inventory')],
    metrics: [
      { label: 'Inbound today', value: '3', note: 'Sample receipts' },
      { label: 'Pick lists open', value: '7', note: 'Sample' },
      { label: 'Exceptions', value: '4', note: 'Sample' },
      { label: 'Warehouse', value: 'Gudang Pusat', note: 'Demo assignment' },
    ],
    focus: 'queue', queue: 'exceptions',
    quick: [{ label: 'Record goods receipt', resource: 'purchasing', action: 'edit' }, { label: 'Approve stock adjustment', resource: 'inventory', action: 'approve' }, { label: 'Start stock opname', resource: 'inventory', action: 'create' }, { label: 'Create purchase order', resource: 'purchasing', action: 'create' }],
    ai: ['Check stock', 'Which pick lists are late?', 'What can I access?', 'Bundle prices'],
    policies: [p('products', 'v', 'warehouse'), p('inventory', 'vcea', 'warehouse', 'c'), p('purchasing', 've', 'warehouse'), p('fulfillment', 'vcea', 'warehouse')],
  },
  {
    id: 'inventory-staff', portal: 'operations', name: 'Inventory Staff', scope: 'warehouse', density: 'mobile',
    summary: 'Task-first screens: scan & receive, stock movement, batch & expiry, counts and pick lists.',
    modules: [w('overview', 'My Tasks', 'grid', 'tasks', 'inventory', { dashboard: true }), w('scan-receive', 'Scan & Receive', 'clipboard', 'receiving', 'purchasing'), w('movement', 'Stock Movement', 'layers', 'movement', 'inventory'), w('batches', 'Batch & Expiry', 'tag', 'batches', 'inventory'), w('count', 'Stock Count', 'check', 'opname', 'inventory'), w('pick-list', 'Pick List', 'package', 'picking', 'fulfillment')],
    metrics: [
      { label: 'My open tasks', value: '6', note: 'Sample' },
      { label: 'Items to count', value: '9', note: 'Cycle count' },
      { label: 'Expiring < 90 days', value: '2', note: 'Sample batches' },
      { label: 'Shift', value: 'Morning', note: 'Demo' },
    ],
    focus: 'queue', queue: 'tasks',
    quick: [{ label: 'Scan a receipt', resource: 'purchasing', action: 'edit' }, { label: 'Request stock adjustment', resource: 'inventory', action: 'create' }, { label: 'Approve adjustment', resource: 'inventory', action: 'approve' }, { label: 'Export stock list', resource: 'inventory', action: 'export' }],
    ai: ['Check stock', 'What are my tasks?', 'What can I access?', 'Bundle prices'],
    policies: [p('products', 'v', 'warehouse'), p('inventory', 'vc', 'warehouse', 'c'), p('purchasing', 've', 'warehouse'), p('fulfillment', 've', 'own')],
  },
  {
    id: 'qc-fulfillment-staff', portal: 'operations', name: 'QC & Fulfillment Staff', scope: 'own', density: 'mobile',
    summary: 'Quality checks, packing queue, shipment handover and return inspection for assigned tasks.',
    modules: [w('overview', 'My Tasks', 'grid', 'tasks', 'fulfillment', { dashboard: true, seedTasks: 'qc' }), w('quality', 'Quality Check', 'check', 'qc', 'fulfillment'), w('packing', 'Packing Queue', 'package', 'picking', 'fulfillment'), w('handover', 'Shipment Handover', 'truck', 'dispatch', 'fulfillment'), w('return-inspection', 'Return Inspection', 'inbox', 'returns', 'fulfillment')],
    metrics: [
      { label: 'QC checks today', value: '5', note: 'Sample' },
      { label: 'Packing queue', value: '7', note: 'Sample' },
      { label: 'Returns to inspect', value: '2', note: 'Sample' },
      { label: 'Holds raised', value: '1', note: 'Sample' },
    ],
    focus: 'queue', queue: 'qc',
    quick: [{ label: 'Record QC result', resource: 'fulfillment', action: 'create' }, { label: 'Mark parcel packed', resource: 'fulfillment', action: 'edit' }, { label: 'Release QC hold', resource: 'fulfillment', action: 'approve' }, { label: 'Adjust stock', resource: 'inventory', action: 'edit' }],
    ai: ['What are my tasks?', 'Check stock', 'What can I access?', 'Bundle prices'],
    policies: [p('products', 'v', 'warehouse'), p('inventory', 'v', 'warehouse'), p('fulfillment', 'vce', 'own')],
  },

  /* ---------------- Distributor ---------------- */
  ...['dist-utama', 'dist-berkembang'].map((tier, i) => ({
    id: i ? 'distributor-berkembang' : 'distributor-utama', portal: 'distributor', name: i ? 'Distributor Berkembang' : 'Distributor Utama', tier, scope: 'partner', density: 'desktop',
    summary: i ? 'Growing regional distributor: wholesale catalog at 35%, reorders, own stock and customers, growth targets.' : 'Lead regional distributor: wholesale catalog at 40%, reorders, own stock, downstream customers and targets.',
    modules: ['overview', 'catalog', 'reorder', 'stock', 'b2b', 'sales', 'targets'],
    metrics: [
      { label: 'Your tier (demo)', value: i ? '35%' : '40%', note: 'Wholesale discount' },
      { label: 'Min. initial purchase', value: i ? 'Rp30 jt' : 'Rp50 jt', note: 'Cumulative ≤ 30 days' },
      { label: 'Downstream customers', value: i ? '5' : '9', note: 'Sample' },
      { label: 'Quarter progress', value: i ? '48%' : '62%', note: 'Sample' },
    ],
    focus: 'tier', queue: 'partnerOrders',
    quick: [{ label: 'Draft reorder', resource: 'partner_orders', action: 'create' }, { label: 'Add downstream customer', resource: 'customers', action: 'create' }, { label: 'Export my sales', resource: 'sales', action: 'export' }, { label: 'See other partners’ data', resource: 'partner_orders', action: 'approve' }],
    ai: ['My wholesale prices', 'Tier requirements', 'Create order', 'What can I access?'],
    policies: [p('products', 'v', 'partner'), p('pricing', 'v', 'partner'), p('partner_orders', 'vc', 'partner', 'c'), p('inventory', 've', 'partner'), p('customers', 'vce', 'partner'), p('sales', 'vcex', 'partner')],
  })),

  /* ---------------- Agent & Seller ---------------- */
  ...[['agen-level-1', 'Agen Level 1', 'agen-1', '30%', 'Rp10 jt'], ['agen-level-2', 'Agen Level 2', 'agen-2', '25%', 'Rp5 jt'], ['reseller-stok', 'Reseller Stok', 'reseller-stok', '20%', 'Rp2 jt']].map(([id, name, tier, rate, min]) => ({
    id, portal: 'agent', name, tier, scope: 'own', density: 'mobile',
    summary: `${name}${tier === 'reseller-stok' ? ' (proposed tier)' : ''}: buy stock at ${rate} off retail, sell to your own customers and track your margin.`,
    modules: tier === 'reseller-stok' ? ['overview', 'catalog', 'buy', 'inventory', 'orders', 'customers'] : ['overview', 'catalog', 'buy', 'inventory', 'orders', 'customers', 'targets'],
    metrics: [
      { label: 'Your tier (demo)', value: rate, note: tier === 'reseller-stok' ? 'Proposed tier' : 'Wholesale discount' },
      { label: 'Min. initial purchase', value: min, note: 'Cumulative ≤ 30 days' },
      { label: 'Orders this month', value: tier === 'agen-1' ? '42' : tier === 'agen-2' ? '27' : '11', note: 'Sample' },
      { label: 'My customers', value: tier === 'agen-1' ? '128' : tier === 'agen-2' ? '64' : '23', note: 'Sample' },
    ],
    focus: 'tier', queue: 'partnerOrders',
    quick: [{ label: 'Buy stock', resource: 'partner_orders', action: 'create' }, { label: 'Record customer order', resource: 'sales', action: 'create' }, { label: 'Add customer', resource: 'customers', action: 'create' }, { label: 'Change my price tier', resource: 'pricing', action: 'edit' }],
    ai: ['My partner prices', 'Create order', 'Tier requirements', 'What can I access?'],
    policies: [p('products', 'v', 'partner'), p('pricing', 'v', 'partner'), p('partner_orders', 'vc', 'partner', 'c'), p('inventory', 've', 'own'), p('customers', 'vce', 'own'), p('sales', tier === 'reseller-stok' ? 'vce' : 'vcex', 'own')],
  })),

  /* ---------------- Dropship ---------------- */
  {
    id: 'dropship-reseller', portal: 'dropship', name: 'Dropship Reseller', tier: 'dropship', scope: 'own', density: 'mobile',
    summary: 'No stock: share referral links, create customer orders and earn 15% commission. Payouts need Finance approval.',
    modules: ['overview', 'catalog', 'referrals', 'orders', 'tracking', 'wallet', 'payouts'],
    metrics: [
      { label: 'Commission rate', value: '15%', note: 'Never stacked with discounts' },
      { label: 'Referral clicks', value: '2.4 rb', note: 'Sample' },
      { label: 'Pending commission', value: 'Rp418 rb', note: 'Simulated' },
      { label: 'Available to request', value: 'Rp1,2 jt', note: 'Simulated' },
    ],
    focus: 'tier', queue: 'dsOrders',
    quick: [{ label: 'Create share link', resource: 'marketing', action: 'create' }, { label: 'Create customer order', resource: 'sales', action: 'create' }, { label: 'Request payout', resource: 'payouts', action: 'create' }, { label: 'Buy wholesale stock', resource: 'partner_orders', action: 'create' }],
    ai: ['My commission per product', 'Request payout', 'Create order', 'What can I access?'],
    policies: [p('products', 'v', 'partner'), p('marketing', 'vc', 'own'), p('sales', 'vc', 'own'), p('customers', 'vc', 'own'), p('commissions', 'v', 'own'), p('payouts', 'vc', 'own', 'c')],
  },

  /* ---------------- Commerce ---------------- */
  {
    id: 'retail-cashier', portal: 'commerce', name: 'Retail Cashier', scope: 'outlet', density: 'touch',
    summary: 'Touch-first point of sale: new sale, product lookup, checkout and shift closing for one outlet.',
    modules: ['overview', 'pos', { id: 'lookup', name: 'Product Lookup', icon: 'search', kind: 'catalog', price: 'retail' }, 'payments', w('shift', 'Shift Closing', 'register', 'shift', 'pos')],
    metrics: [
      { label: 'Sales this shift', value: 'Rp4,2 jt', note: 'Sample' },
      { label: 'Transactions', value: '24', note: 'Sample' },
      { label: 'Average basket', value: 'Rp175 rb', note: 'Sample' },
      { label: 'Shift status', value: 'Open', note: 'Demo' },
    ],
    focus: 'pos', queue: 'posTx',
    quick: [{ label: 'New sale', resource: 'pos', action: 'create' }, { label: 'Request refund', resource: 'payouts', action: 'create' }, { label: 'Close shift', resource: 'pos', action: 'edit' }, { label: 'Apply manual discount', resource: 'pricing', action: 'edit' }],
    ai: ['Product prices', 'Bundle prices', 'How do I close my shift?', 'What can I access?'],
    policies: [p('products', 'v', 'outlet'), p('pos', 'vce', 'outlet', 'e'), p('customers', 'vc', 'outlet'), p('sales', 'v', 'outlet'), p('payouts', 'c', 'outlet', 'c')],
  },
  {
    id: 'outlet-supervisor', portal: 'commerce', name: 'Outlet Supervisor', scope: 'outlet', density: 'desktop',
    summary: 'Outlet sales, stock availability, promotions, returns & exceptions and daily closing approval.',
    modules: ['overview', w('pos-transactions', 'POS Transactions', 'register', 'posTx', 'pos'), w('availability', 'Stock Availability', 'warehouse', 'outletStock', 'inventory'), w('promotions', 'Promotions', 'gift', 'campaigns', 'marketing'), w('returns', 'Returns & Exceptions', 'inbox', 'outletReturns', 'payouts'), w('closing', 'Daily Closing', 'check', 'shift', 'pos')],
    metrics: [
      { label: 'Outlet sales today', value: 'Rp9,8 jt', note: 'Sample' },
      { label: 'Refunds to approve', value: '2', note: 'Sample' },
      { label: 'Low stock items', value: '3', note: 'Sample' },
      { label: 'Shifts to close', value: '2', note: 'Sample' },
    ],
    focus: 'queue', queue: 'outletReturns',
    quick: [{ label: 'Approve refund', resource: 'payouts', action: 'approve' }, { label: 'Approve daily closing', resource: 'pos', action: 'approve' }, { label: 'Request stock transfer', resource: 'inventory', action: 'create' }, { label: 'Create promotion', resource: 'marketing', action: 'create' }],
    ai: ['Product prices', 'Check stock', 'Request payout', 'What can I access?'],
    policies: [p('products', 'v', 'outlet'), p('pos', 'vcea', 'outlet'), p('inventory', 'vc', 'outlet', 'c'), p('marketing', 'v', 'outlet'), p('payouts', 'va', 'outlet'), p('sales', 'vx', 'outlet'), p('customers', 'v', 'outlet')],
  },
  {
    id: 'ecommerce-admin', portal: 'commerce', name: 'E-Commerce Admin', scope: 'channel', density: 'desktop',
    summary: 'Marketplace and website orders, online catalog listings, shipping status and online campaigns.',
    modules: ['overview', 'marketplace', { id: 'online-catalog', name: 'Online Catalog', icon: 'tag', kind: 'catalog', price: 'retail' }, 'crm', w('shipping-status', 'Shipping Status', 'truck', 'dispatch', 'fulfillment'), 'campaigns'],
    metrics: [
      { label: 'Online orders today', value: '24', note: 'Sample' },
      { label: 'Awaiting shipment', value: '9', note: 'Sample' },
      { label: 'Listings', value: '9 SKU', note: 'Demo catalog' },
      { label: 'Marketplace sync', value: 'Not connected', note: 'No integration' },
    ],
    focus: 'queue', queue: 'dispatch',
    quick: [{ label: 'Create manual order', resource: 'sales', action: 'create' }, { label: 'Edit listing', resource: 'products', action: 'edit' }, { label: 'Draft online campaign', resource: 'marketing', action: 'create' }, { label: 'Issue refund', resource: 'payouts', action: 'create' }],
    ai: ['Product prices', 'Create order', 'Bundle prices', 'What can I access?'],
    policies: [p('products', 've', 'channel', 'e'), p('sales', 'vcex', 'channel'), p('marketing', 'vc', 'channel', 'c'), p('customers', 'v', 'channel'), p('fulfillment', 'v', 'channel'), p('inventory', 'v', 'channel')],
  },
];

export const findRole = (id) => ROLES.find((r) => r.id === id);
export const rolesForPortal = (portalId) => ROLES.filter((r) => r.portal === portalId);

/**
 * Demo account. In production, assignments come from the server for the signed-in user and the
 * switchers only list those. Here the single demo account holds every proposed role so reviewers
 * can preview all 17 (multiple assignments per user are supported by design).
 */
export const DEMO_USER = { name: 'Demo reviewer', assignments: ROLES.map((r) => ({ roleId: r.id, portal: r.portal })) };

export const assignedRoles = (portalId, user = DEMO_USER) =>
  user.assignments.filter((a) => a.portal === portalId).map((a) => findRole(a.roleId)).filter(Boolean);
export const defaultRoleFor = (portalId, user = DEMO_USER) => assignedRoles(portalId, user)[0];

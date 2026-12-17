/**
 * Batch 4 (F10–F13) workspaces inside the Management portal.
 * Each workspace is one Management module with sub-pages at #/management/<workspace>/<page>.
 * Metadata only (no view imports) so data/portals.js, router and search can use it in Node tests.
 */
const p = (id, name, icon) => ({ id, name, icon });

export const WORKSPACE_GROUP = 'Intelligence · F10–F13';

export const WORKSPACES = {
  finance: {
    name: 'Finance & Accounting', icon: 'ledger', feature: 'F10',
    pages: [p('overview', 'Overview', 'grid'), p('coa', 'Chart of Accounts', 'layers'), p('ledger', 'General Ledger', 'ledger'),
      p('receivables', 'Accounts Receivable', 'download'), p('payables', 'Accounts Payable', 'upload'), p('pnl', 'Profit & Loss', 'chart'),
      p('balance', 'Balance Sheet', 'scale'), p('cashflow', 'Cash Flow', 'trend'), p('reconciliation', 'Reconciliation', 'check'),
      p('approvals', 'Approval Queue', 'shield'), p('audit', 'Audit Trail', 'file')],
  },
  crm: {
    name: 'CRM & Loyalty', icon: 'heart', feature: 'F11',
    pages: [p('overview', 'Overview', 'grid'), p('directory', 'Customer Directory', 'users'), p('segments', 'Segments', 'layers'),
      p('journey', 'Customer Journey', 'trend'), p('loyalty', 'Loyalty Program', 'star'), p('retention', 'Retention & Win-back', 'heart'),
      p('consent', 'Consent & Preferences', 'shield'), p('service', 'Service Cases', 'inbox')],
  },
  marketing: {
    name: 'Marketing & Campaign', icon: 'trend', feature: 'F12',
    pages: [p('overview', 'Overview', 'grid'), p('planner', 'Campaign Planner', 'calendar'), p('promotions', 'Promotion Builder', 'tag'),
      p('audience', 'Audience Builder', 'users'), p('creatives', 'Creative Library', 'image'), p('attribution', 'Attribution & ROI', 'chart'),
      p('approvals', 'Campaign Approvals', 'shield')],
  },
  executive: {
    name: 'Executive Command Center', icon: 'crown', feature: 'F13',
    pages: [p('overview', 'Overview', 'grid'), p('revenue', 'Revenue Intelligence', 'chart'), p('sku', 'SKU Contribution', 'tag'),
      p('channels', 'Channel & Partner', 'users'), p('scenarios', 'Forecast & Scenarios', 'trend'), p('alerts', 'Strategic Alerts', 'bell'),
      p('brief', 'AI Decision Brief', 'sparkles'), p('sources', 'Data Sources', 'file')],
  },
};

export const findPage = (module, pageId) => module?.pages?.find((x) => x.id === pageId);

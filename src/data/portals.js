/**
 * Six-portal information architecture (NB-JE-OS-B1-001).
 * Batch 1 delivers F00–F02 (shell, navigation, AI Copilot preview). Every module below
 * other than Overview is a DEMO screen shell for later feature batches (F03–F15).
 *
 * kind:
 *   overview  – portal dashboard
 *   catalog   – product catalog, priced for a tier (retail | tier id)
 *   bundles   – bundle composition & savings
 *   tiers     – partner tier structure
 *   revenue   – 2027 plan chart + cost assumptions
 *   records   – generic demo table from data/demo.js (dataset + ctx)
 *   ops*      – Batch 2 Operations screens (views/ops/*), see docs/BATCH2.md
 *
 * Optional `group` renders grouped sidebar sub-navigation (modules without a group come first).
 */
import { WORKSPACES, WORKSPACE_GROUP } from '../modules/intelligence/workspaces.js';
import { PLATFORM_WORKSPACES, PLATFORM_GROUP } from '../modules/platform/workspaces.js';

const m = (id, name, icon, kind, opts = {}) => ({ id, name, icon, kind, ...opts });
/** Batch 4 workspace: a grouped Management module with its own sub-pages (#/management/<id>/<page>). */
/** Batch 5 cross-portal platform workspace (F14 / F15), also inside Management. */
const pw = (id) => m(id, PLATFORM_WORKSPACES[id].name, PLATFORM_WORKSPACES[id].icon, 'platform', { group: PLATFORM_GROUP, feature: PLATFORM_WORKSPACES[id].feature, pages: PLATFORM_WORKSPACES[id].pages });
const ws = (id) => m(id, WORKSPACES[id].name, WORKSPACES[id].icon, 'workspace', { group: WORKSPACE_GROUP, feature: WORKSPACES[id].feature, pages: WORKSPACES[id].pages });

export const PORTALS = [
  {
    id: 'management', name: 'Management', icon: 'crown', role: 'Owner / Director',
    tagline: 'See the whole business at a glance — plan, partners and performance.',
    metrics: [
      { label: '2027 net revenue target', value: 'Rp2 M', note: 'Planning scenario · miliar' },
      { label: 'Products', value: '9 SKU', note: '6 singles · 3 rituals' },
      { label: 'Partner tiers', value: '6', note: 'Incl. 1 proposed tier' },
      { label: 'Planned cost ratio', value: '25%', note: 'Of net revenue · assumption' },
    ],
    modules: [
      m('overview', 'Overview', 'grid', 'overview'),
      m('revenue', 'Revenue & Profit', 'chart', 'revenue'),
      m('partners', 'Partner Performance', 'users', 'tiers'),
      // Batch 4 (F10–F13) replaces the Batch 1 Finance / Marketing / Reports demo shells.
      ws('finance'),
      ws('crm'),
      ws('marketing'),
      ws('executive'),
      // Batch 5 (F14–F15): cross-portal platform administration, not a new portal.
      pw('integration'),
      pw('launch'),
    ],
  },
  {
    id: 'operations', name: 'Operations', icon: 'box', role: 'Operations Lead',
    tagline: 'Products, stock and fulfilment — every ritual ready on time.',
    metrics: [
      { label: 'Product master', value: '9 SKU', note: '6 singles · 3 rituals' },
      { label: 'Warehouses', value: '5', note: 'Illustrative locations' },
      { label: 'Orders to fulfil', value: '4', note: 'Sample' },
      { label: 'QC holds', value: '1', note: 'Sample' },
    ],
    // Batch 2 (F03–F05): interactive operations screens, grouped in the sidebar by `group`.
    modules: [
      m('overview', 'Overview', 'grid', 'opsOverview'),
      m('products', 'Product & SKU Master', 'tag', 'opsProducts', { group: 'Product · F03' }),
      m('bundling', 'Bundle Builder & BOM', 'layers', 'opsBundles', { group: 'Product · F03' }),
      m('pricing', 'Pricing & Margin', 'chart', 'opsPricing', { group: 'Product · F03' }),
      m('inventory', 'Inventory & Warehouse', 'warehouse', 'opsInventory', { group: 'Inventory · F04' }),
      m('purchasing', 'Suppliers & Purchase Orders', 'clipboard', 'opsProcurement', { group: 'Procure & Fulfil · F05' }),
      m('receiving', 'Receiving & QC', 'check', 'opsReceiving', { group: 'Procure & Fulfil · F05' }),
      m('fulfillment', 'Picking & Packing', 'package', 'opsFulfillment', { group: 'Procure & Fulfil · F05' }),
      m('shipping', 'Shipping & Returns', 'truck', 'opsShipping', { group: 'Procure & Fulfil · F05' }),
      m('copilot', 'AI Operations Copilot', 'sparkles', 'opsCopilot', { group: 'AI' }),
    ],
  },
  {
    id: 'distributor', name: 'Distributor', icon: 'building', role: 'Distributor Partner', tier: 'dist-utama',
    tagline: 'Wholesale buying, regional stock and B2B growth.',
    metrics: [
      { label: 'Your tier (demo)', value: '40%', note: 'Distributor Utama' },
      { label: 'Min. initial purchase', value: 'Rp50 jt', note: 'Cumulative ≤ 30 days' },
      { label: 'B2B customers', value: '9', note: 'Sample' },
      { label: 'Quarter progress', value: '62%', note: 'Sample' },
    ],
    modules: [
      m('overview', 'Overview', 'grid', 'overview'),
      m('catalog', 'Wholesale Catalog', 'tag', 'catalog', { price: 'dist-utama' }),
      m('reorder', 'Purchase & Reorder', 'cart', 'partner-purchase'),
      m('stock', 'My Stock', 'warehouse', 'partner-stock'),
      m('b2b', 'B2B Customers', 'users', 'partner-customers'),
      m('sales', 'Sales & Margin', 'trend', 'partner-sales'),
      m('targets', 'Quarterly Targets', 'target', 'partner-targets'),
    ],
  },
  {
    id: 'agent', name: 'Agent & Seller', icon: 'heart', role: 'Agent / Reseller', tier: 'agen-1',
    tagline: 'Buy stock, sell beautifully and watch your margin grow.',
    metrics: [
      { label: 'Your tier (demo)', value: '30%', note: 'Agen 1' },
      { label: 'Min. initial purchase', value: 'Rp10 jt', note: 'Cumulative ≤ 30 days' },
      { label: 'Orders this month', value: '42', note: 'Sample' },
      { label: 'Active customers', value: '128', note: 'Sample' },
    ],
    modules: [
      m('overview', 'Overview', 'grid', 'overview'),
      m('catalog', 'Product Catalog', 'tag', 'catalog', { price: 'agen-1' }),
      m('buy', 'Buy Stock', 'cart', 'partner-purchase'),
      m('inventory', 'My Inventory', 'warehouse', 'partner-stock'),
      m('orders', 'Sell to Customer', 'package', 'partner-sales'),
      m('customers', 'Customers', 'users', 'partner-customers'),
      m('targets', 'Margin & Targets', 'target', 'partner-targets'),
    ],
  },
  {
    id: 'dropship', name: 'Dropship Seller', icon: 'link', role: 'Dropship Seller', tier: 'dropship',
    tagline: 'No stock needed — share, sell and earn commission.',
    metrics: [
      { label: 'Commission rate', value: '15%', note: 'No wholesale stacking' },
      { label: 'Min. purchase', value: 'Rp0', note: 'No stock required' },
      { label: 'Referral clicks', value: '2.4 rb', note: 'Sample' },
      { label: 'Wallet balance', value: 'Rp1,2 jt', note: 'Simulated' },
    ],
    modules: [
      m('overview', 'Overview', 'grid', 'overview'),
      m('catalog', 'Shareable Catalog', 'tag', 'dropship-catalog'),
      m('referrals', 'Referral Links', 'link', 'dropship-referrals'),
      m('orders', 'Submit Customer Order', 'package', 'dropship-order'),
      m('tracking', 'Order Tracking', 'truck', 'dropship-tracking'),
      m('wallet', 'Commission Wallet', 'wallet', 'dropship-wallet'),
      m('payouts', 'Payout History', 'receipt', 'dropship-payouts'),
    ],
  },
  {
    id: 'commerce', name: 'Commerce', icon: 'store', role: 'Store & Channel Team',
    tagline: 'Retail, marketplace and community — one graceful storefront.',
    metrics: [
      { label: 'Sales channels', value: '5', note: 'Demo allocation' },
      { label: 'Orders today', value: '24', note: 'Sample' },
      { label: 'Customers in CRM', value: '312', note: 'Sample' },
      { label: 'Campaigns planned', value: '5', note: 'Sample' },
    ],
    modules: [
      m('overview', 'Overview', 'grid', 'overview'),
      m('pos', 'Point of Sale', 'register', 'sales-pos'),
      m('marketplace', 'Retail Orders', 'package', 'sales-orders'),
      m('crm', 'Customer CRM', 'users', 'sales-crm'),
      m('campaigns', 'Promotions', 'gift', 'sales-promotions'),
      m('payments', 'Payments & Returns', 'wallet', 'sales-payments'),
      m('reports', 'Sales Reports', 'file', 'sales-reports'),
    ],
  },
];

export const DEFAULT_PORTAL = 'management';

export const findPortal = (id) => PORTALS.find((p) => p.id === id);
export const findModule = (portal, id) => portal?.modules.find((x) => x.id === id);

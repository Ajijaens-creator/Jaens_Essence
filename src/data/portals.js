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
const m = (id, name, icon, kind, opts = {}) => ({ id, name, icon, kind, ...opts });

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
      m('finance', 'Finance & COA', 'ledger', 'records', { dataset: 'ledger' }),
      m('marketing', 'Marketing Analytics', 'trend', 'records', { dataset: 'marketing' }),
      m('reports', 'Reports & Forecast', 'file', 'records', { dataset: 'reports' }),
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
      m('reorder', 'Purchase & Reorder', 'cart', 'records', { dataset: 'purchases', ctx: { title: 'Your purchase orders', party: 'ESSENCE HQ (demo)', partyLabel: 'Seller' } }),
      m('stock', 'My Stock', 'warehouse', 'records', { dataset: 'stock', ctx: { location: 'Your warehouse (demo)', scale: 2 } }),
      m('b2b', 'B2B Customers', 'users', 'records', { dataset: 'customers', ctx: { b2b: true, title: 'B2B customers' } }),
      m('sales', 'Sales & Margin', 'trend', 'records', { dataset: 'orders', ctx: { channel: 'B2B', prefix: 'B2B', title: 'B2B sales' } }),
      m('targets', 'Performance Targets', 'target', 'records', { dataset: 'targets', ctx: { portal: 'distributor' } }),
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
      m('buy', 'Buy Stock', 'cart', 'records', { dataset: 'purchases', ctx: { title: 'Stock purchases', party: 'Distributor (demo)', partyLabel: 'Seller' } }),
      m('inventory', 'My Inventory', 'warehouse', 'records', { dataset: 'stock', ctx: { location: 'Home stock (demo)' } }),
      m('orders', 'Sales Orders', 'package', 'records', { dataset: 'orders', ctx: { prefix: 'AGT', title: 'Your sales orders' } }),
      m('customers', 'Customers', 'users', 'records', { dataset: 'customers' }),
      m('targets', 'Margin & Targets', 'target', 'records', { dataset: 'targets', ctx: { portal: 'agent' } }),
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
      m('catalog', 'Digital Catalog', 'tag', 'catalog', { price: 'dropship' }),
      m('referrals', 'Referral Links', 'link', 'records', { dataset: 'referrals' }),
      m('orders', 'Customer Orders', 'package', 'records', { dataset: 'orders', ctx: { prefix: 'DS', channel: 'Referral', title: 'Customer orders' } }),
      m('tracking', 'Order Tracking', 'truck', 'records', { dataset: 'shipments' }),
      m('wallet', 'Commission Wallet', 'wallet', 'records', { dataset: 'commissions' }),
      m('payouts', 'Payout History', 'receipt', 'records', { dataset: 'payouts' }),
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
      m('pos', 'Point of Sale', 'register', 'records', { dataset: 'pos' }),
      m('marketplace', 'Marketplace Orders', 'package', 'records', { dataset: 'orders', ctx: { channel: 'Marketplace', prefix: 'MKT', title: 'Marketplace orders' } }),
      m('crm', 'Customer CRM', 'users', 'records', { dataset: 'customers', ctx: { title: 'Customer CRM' } }),
      m('campaigns', 'Campaigns & Promotions', 'gift', 'records', { dataset: 'campaigns' }),
      m('payments', 'Payments', 'wallet', 'records', { dataset: 'payments' }),
      m('reports', 'Retail Reports', 'file', 'records', { dataset: 'reports' }),
    ],
  },
];

export const DEFAULT_PORTAL = 'management';

export const findPortal = (id) => PORTALS.find((p) => p.id === id);
export const findModule = (portal, id) => portal?.modules.find((x) => x.id === id);

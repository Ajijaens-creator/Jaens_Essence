/**
 * View registry: maps a module `kind` (see data/portals.js) to its renderer.
 * A renderer returns either an HTML string, or `{ html, mount(root) }` when it needs behaviour.
 *
 * To add a new screen in a later batch: create views/<name>.js, register its kind here,
 * and point a module at it in data/portals.js.
 */
import { overview } from './overview.js';
import { records } from './records.js';
import { catalog } from './catalog.js';
import { bundles } from './bundles.js';
import { tiers } from './tiers.js';
import { revenue } from './revenue.js';
import { permissions, settings } from './system.js';
import { SALES_VIEWS } from '../modules/sales/views/index.js';
import { workspace } from '../modules/intelligence/views/index.js';
import { platform } from '../modules/platform/views/index.js';
import { roleDashboard } from './role-dashboard.js';
import { workspace as roleWorkspace } from './workspace.js';
import { opsOverview } from './ops/overview.js';
import { opsProducts } from './ops/products.js';
import { opsBundles } from './ops/bundles.js';
import { opsPricing } from './ops/pricing.js';
import { opsInventory } from './ops/inventory.js';
import { opsProcurement } from './ops/procurement.js';
import { opsReceiving } from './ops/receiving.js';
import { opsFulfillment } from './ops/fulfillment.js';
import { opsShipping } from './ops/shipping.js';
import { opsCopilot } from './ops/copilot.js';

export const VIEWS = {
  overview, records, catalog, bundles, tiers, revenue, settings, permissions,
  // Batch 2 — Operations (F03–F05)
  opsOverview, opsProducts, opsBundles, opsPricing, opsInventory, opsProcurement, opsReceiving, opsFulfillment, opsShipping, opsCopilot,
  // Batch 3 — Sales & partners (F06–F09)
  ...SALES_VIEWS,
  // Batch 4 — Management workspaces (F10–F13)
  workspace,
  // Batch 5 — Platform workspaces (F14–F15)
  platform,
  // Role demo — shared role workspace
  'role-workspace': roleWorkspace,
};

export function renderView(ctx) {
  // Role demo: a role's first module (or one flagged `dashboard`) renders the role dashboard.
  const isDash = ctx.role && (ctx.module.id === 'overview' || ctx.module.dashboard);
  const view = isDash ? roleDashboard : VIEWS[ctx.module.kind];
  if (!view) throw new Error(`No view registered for kind "${ctx.module.kind}"`);
  const out = view(ctx);
  return typeof out === 'string' ? { html: out } : out;
}

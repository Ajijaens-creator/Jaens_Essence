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

export const VIEWS = { overview, records, catalog, bundles, tiers, revenue, settings, permissions, ...SALES_VIEWS, workspace, platform, 'role-workspace': roleWorkspace };

export function renderView(ctx) {
  // Role demo: a role's first module (or one flagged `dashboard`) renders the role dashboard.
  const isDash = ctx.role && (ctx.module.id === 'overview' || ctx.module.dashboard);
  const view = isDash ? roleDashboard : VIEWS[ctx.module.kind];
  if (!view) throw new Error(`No view registered for kind "${ctx.module.kind}"`);
  const out = view(ctx);
  return typeof out === 'string' ? { html: out } : out;
}

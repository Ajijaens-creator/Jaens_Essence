// Batch 4 workspace view: dispatches #/management/<workspace>/<page> to the right screen.
import { FINANCE_PAGES } from './finance.js';
import { CRM_PAGES } from './crm.js';
import { MARKETING_PAGES } from './marketing.js';
import { EXECUTIVE_PAGES } from './executive.js';

export const WORKSPACE_VIEWS = { finance: FINANCE_PAGES, crm: CRM_PAGES, marketing: MARKETING_PAGES, executive: EXECUTIVE_PAGES };

export function workspace({ portal, module, page }) {
  const view = WORKSPACE_VIEWS[module.id]?.[page.id];
  if (!view) throw new Error(`No Batch 4 view for ${module.id}/${page.id}`);
  return view({ portal, module, page });
}

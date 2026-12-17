// Batch 5 platform workspace view: dispatches #/management/<integration|launch>/<page>.
import { INTEGRATION_PAGES } from './integration.js';
import { LAUNCH_PAGES } from './launch.js';

export const PLATFORM_VIEWS = { integration: INTEGRATION_PAGES, launch: LAUNCH_PAGES };

export function platform({ portal, module, page }) {
  const view = PLATFORM_VIEWS[module.id]?.[page.id];
  if (!view) throw new Error(`No Batch 5 view for ${module.id}/${page.id}`);
  return view({ portal, module, page });
}

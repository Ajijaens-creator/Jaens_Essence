import { DEFAULT_PORTAL, findModule, findPortal } from '../data/portals.js';

export const SYSTEM_PAGES = {
  settings: { id: 'settings', name: 'Settings', icon: 'settings', kind: 'settings' },
  permissions: { id: 'permissions', name: 'Roles & Permissions', icon: 'shield', kind: 'permissions' },
};

/** Parse `#/portal/module` into a route. Unknown portals/modules fall back gracefully. */
export function parseHash(hash) {
  const [, portalId = '', moduleId = ''] = String(hash || '').replace(/^#/, '').split('/');
  const portal = findPortal(portalId);
  if (!portal) return { portal: findPortal(DEFAULT_PORTAL), module: findPortal(DEFAULT_PORTAL).modules[0], redirect: true };
  if (!moduleId) return { portal, module: portal.modules[0], redirect: true };
  const module = findModule(portal, moduleId) ?? SYSTEM_PAGES[moduleId];
  if (!module) return { portal, module: null, notFound: moduleId };
  return { portal, module };
}

export const hrefFor = (portalId, moduleId = 'overview') => `#/${portalId}/${moduleId}`;

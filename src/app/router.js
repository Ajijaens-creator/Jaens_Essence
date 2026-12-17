import { DEFAULT_PORTAL, findModule, findPortal } from '../data/portals.js';

export const SYSTEM_PAGES = {
  settings: { id: 'settings', name: 'Settings', icon: 'settings', kind: 'settings' },
  permissions: { id: 'permissions', name: 'Roles & Permissions', icon: 'shield', kind: 'permissions' },
};

/**
 * Parse `#/portal/module[/page][?role=id]` into a route. Unknown portals/modules fall back gracefully.
 * The optional third segment selects a sub-page of a module that declares `pages` (Batch 4 workspaces).
 * `resolve(portal, moduleId)` lets the role layer supply role-specific modules (role demo).
 */
export function parseHash(hash, resolve = findModule) {
  const [path, query = ''] = String(hash || '').replace(/^#/, '').split('?');
  const roleId = new URLSearchParams(query).get('role') || null;
  const [, portalId = '', moduleId = '', pageId = ''] = path.split('/');
  const portal = findPortal(portalId);
  if (!portal) return { portal: findPortal(DEFAULT_PORTAL), module: findPortal(DEFAULT_PORTAL).modules[0], redirect: true, roleId };
  if (!moduleId) return { portal, module: portal.modules[0], redirect: true, roleId };
  const module = resolve(portal, moduleId) ?? SYSTEM_PAGES[moduleId];
  if (!module) return { portal, module: null, notFound: moduleId, roleId };
  if (module.pages) {
    if (!pageId) return { portal, module, page: module.pages[0], redirect: true, roleId };
    const page = module.pages.find((pg) => pg.id === pageId);
    if (!page) return { portal, module: null, notFound: `${moduleId}/${pageId}`, roleId };
    return { portal, module, page, roleId };
  }
  return { portal, module, roleId };
}

export const hrefFor = (portalId, moduleId = 'overview', pageId) => `#/${portalId}/${moduleId}${pageId ? `/${pageId}` : ''}`;

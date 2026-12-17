/**
 * Active role per portal (Batch-5 role demo). Kept in sessionStorage so a reload keeps the
 * reviewer's choice. This is UI state only — it does not grant anything.
 */
import { findModule } from '../data/portals.js';
import { assignedRoles, defaultRoleFor, findRole } from '../data/roles.js';

const KEY = 'essence.role.';
const store = (() => { try { return window.sessionStorage; } catch { return null; } })();

/** Active role for a portal; falls back to the first assigned role. */
export function getRole(portalId) {
  const saved = store?.getItem(KEY + portalId);
  const role = saved && findRole(saved);
  return role && role.portal === portalId && assignedRoles(portalId).includes(role) ? role : defaultRoleFor(portalId);
}

/** Select a role; ignored unless the demo user is assigned to it in that portal. */
export function setRole(portalId, roleId) {
  const role = findRole(roleId);
  if (!role || role.portal !== portalId || !assignedRoles(portalId).includes(role)) return getRole(portalId);
  store?.setItem(KEY + portalId, roleId);
  return role;
}

/**
 * Resolve a role's sidebar into module objects. String refs reuse the portal's modules; partner
 * catalogs are re-priced for the role's own tier so Distributor Berkembang sees 35%, not 40%.
 */
export function modulesFor(portal, role) {
  if (!role) return portal.modules;
  return role.modules.map((ref) => {
    const base = typeof ref === 'string' ? findModule(portal, ref) : ref.ref ? findModule(portal, ref.ref) : ref;
    const mod = base && ref.ref ? { ...base, id: ref.id, name: ref.name } : base;
    if (!mod) return null;
    if (mod.kind === 'catalog' && mod.price !== 'retail' && role.tier) return { ...mod, price: role.tier };
    return mod;
  }).filter(Boolean);
}

export const findRoleModule = (portal, role, id) => modulesFor(portal, role).find((m) => m.id === id);

/** Other assigned roles in this portal that can open a module (for the "switch role" hint). */
export function rolesWithModule(portal, id) {
  return assignedRoles(portal.id).filter((r) => modulesFor(portal, r).some((m) => m.id === id));
}

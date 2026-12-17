/**
 * Permission PREVIEW — not enforcement.
 *
 * `decide()` mirrors how a future server-side policy engine would answer, so the UI can show
 * which buttons a role would get, which ones only create an approval request, and which are
 * hidden. It is deny-by-default. Anyone can change browser code, so this must never be treated
 * as a security control: the backend has to make the same decision again on every request.
 */
import { APPROVERS, RESOURCES, SCOPES } from '../data/roles.js';

export const ENFORCEMENT = 'client-preview-only';

/**
 * @param {import('../data/roles.js').RoleTemplate | undefined} role
 * @param {import('../data/roles.js').Resource} resource
 * @param {import('../data/roles.js').Action} action
 * @returns {{ effect: 'allow'|'approval'|'deny', scope: string|null, approver: string|null, reason: string }}
 */
export function decide(role, resource, action) {
  const res = RESOURCES[resource]?.label ?? resource;
  if (!role) return { effect: 'deny', scope: null, approver: null, reason: 'No active role.' };
  const pol = role.policies.find((x) => x.resource === resource);
  if (!pol || !pol.actions.includes(action)) {
    return { effect: 'deny', scope: null, approver: null, reason: `${role.name} has no “${action}” permission on ${res} (deny by default).` };
  }
  const scope = SCOPES[pol.scope]?.label ?? pol.scope;
  if (pol.approval.includes(action)) {
    const approver = APPROVERS[resource] ?? 'an authorised approver';
    return { effect: 'approval', scope, approver, reason: `Creates a request only — ${approver} must approve. Scope: ${scope}.` };
  }
  return { effect: 'allow', scope, approver: null, reason: `Allowed within scope: ${scope}.` };
}

/** Summary counts used on dashboards and the role matrix. */
export function summarize(role) {
  let allow = 0; let approval = 0;
  for (const pol of role.policies) {
    for (const a of pol.actions) (pol.approval.includes(a) ? approval++ : allow++);
  }
  return { allow, approval, resources: role.policies.length };
}

/** Compact matrix cell, e.g. "V C E* X" (asterisk = approval-gated). Empty string = no access. */
export function matrixCell(role, resource) {
  const pol = role.policies.find((x) => x.resource === resource);
  if (!pol) return '';
  return pol.actions.map((a) => `${a === 'export' ? 'X' : a[0].toUpperCase()}${pol.approval.includes(a) ? '*' : ''}`).join(' ');
}

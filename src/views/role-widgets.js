/** Small building blocks shared by role dashboards and role workspaces. */
import { SCOPES, assignedRoles } from '../data/roles.js';
import { decide, summarize } from '../app/policy.js';
import { esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pill } from '../ui/components.js';

/** Button for an action, rendered according to the preview decision for the role. */
export function actionButton(role, { label, resource, action }, { variant = 'secondary', size } = {}) {
  const d = decide(role, resource, action);
  const cls = `btn btn--${d.effect === 'deny' ? 'ghost' : variant}${size ? ` btn--${size}` : ''}`;
  if (d.effect === 'deny') {
    return `<button type="button" class="${cls} is-locked" aria-disabled="true" data-action="denied" data-reason="${esc(d.reason)}">${icon('lock')}<span>${esc(label)}</span><span class="visually-hidden"> — not permitted for this role</span></button>`;
  }
  return `<button type="button" class="${cls}" data-action="role-draft" data-resource="${esc(resource)}" data-act="${esc(action)}" data-label="${esc(label)}">${icon(d.effect === 'approval' ? 'shield' : action === 'export' ? 'download' : action === 'approve' ? 'check' : 'plus')}<span>${esc(label)}</span>${d.effect === 'approval' ? '<span class="btn__tag">approval</span>' : ''}</button>`;
}

export function accessCard(portal, role, menuCount) {
  const s = summarize(role);
  return `<section class="card" aria-labelledby="access-title">
    <div class="card__head"><div><div class="eyebrow">Role & access preview</div><h2 class="card__title" id="access-title">Access at a glance</h2></div>${pill('Not enforced', 'warn')}</div>
    <ul class="list">
      <li class="list__row"><span>Portal</span><strong>${esc(portal.name)}</strong></li>
      <li class="list__row"><span>Role</span><strong>${esc(role.name)}</strong></li>
      <li class="list__row"><span>Data scope</span><strong>${esc(SCOPES[role.scope].label)}</strong></li>
      <li class="list__row"><span>Menus</span><strong>${menuCount}</strong></li>
      <li class="list__row"><span>Direct actions · approval-gated</span><strong>${s.allow} · ${s.approval}</strong></li>
    </ul>
    <p class="caption" style="margin-top:12px">Only menu visibility changes in this preview. A backend must enforce account, organisation, outlet, partner and action permissions. UI visibility alone is not security.</p>
    <a class="btn btn--secondary btn--sm" style="margin-top:8px" href="#/${portal.id}/permissions">${icon('shield')}<span>Open role matrix</span></a>
  </section>`;
}

export function roleTiles(portal, role) {
  const roles = assignedRoles(portal.id);
  if (roles.length < 2) return '';
  return `<section class="section" aria-labelledby="roles-title">
    <div class="row row--between" style="margin-bottom:16px"><h2 id="roles-title" style="font-size:1.5rem">Your roles in ${esc(portal.name)}</h2><span class="caption">Demo account holds every proposed role</span></div>
    <div class="grid grid--3">${roles.map((r) => `<button type="button" class="tile" data-action="switch-role" data-role="${r.id}"${r.id === role.id ? ' aria-current="true"' : ''}>
      <span class="tile__icon">${icon('user')}</span><strong>${esc(r.name)}</strong><span class="small">${esc(SCOPES[r.scope].short)} scope · proposed</span>
      <span class="tile__more">${r.id === role.id ? 'Active role' : 'Preview this role →'}</span></button>`).join('')}</div>
  </section>`;
}

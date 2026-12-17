import { PORTALS } from '../data/portals.js';
import { ACTIONS, ACTION_LABEL, APPROVERS, RESOURCES, ROLES, SCOPES, assignedRoles } from '../data/roles.js';
import { decide, matrixCell, summarize } from '../app/policy.js';
import { modulesFor } from '../app/role-context.js';
import { esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { demoBanner, demoButton, emptyState, pageFooter, pill, table } from '../ui/components.js';
import { pageHead } from './shared.js';

export function settings({ portal, module, role }) {
  const connections = [
    ['Database', 'Production database'], ['Payments', 'Payment gateway'], ['Marketplaces', 'Marketplace APIs'],
    ['Shipping', 'Courier APIs'], ['AI model', 'ESSENCE AI model & tools'], ['Accounting', 'General ledger'],
  ];
  return `${pageHead({ portal, module, actions: false, badge: 'PREVIEW', description: 'Account, preferences and integrations preview. Changes here are not saved in Batch 1.' })}
    ${demoBanner('Settings are a preview. Nothing is persisted and no integration is connected.')}
    <div class="section grid grid--2">
      <section class="card" aria-labelledby="profile-title">
        <div class="card__head"><h2 class="card__title" id="profile-title">Profile</h2>${pill('Demo account')}</div>
        <form class="stack" data-demo-form="Save profile">
          <div class="field"><label for="set-name">Display name</label><input id="set-name" class="input" value="ESSENCE Owner (demo)"></div>
          <div class="field"><label for="set-role">Active role</label><select id="set-role" class="select" data-action="switch-assignment">
            ${PORTALS.map((p) => `<optgroup label="${esc(p.name)}">${assignedRoles(p.id).map((r) => `<option value="${p.id}:${r.id}"${r.id === role?.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`).join('')}</select>
            <span class="caption">Lists the roles assigned to this demo account (all 17 proposed roles). In production only your authorised assignments appear.</span></div>
          <div class="field"><label for="set-lang">Language</label><select id="set-lang" class="select"><option>English (prototype)</option><option>Bahasa Indonesia (later batch)</option></select></div>
          <div class="row"><button type="submit" class="btn btn--primary">Save changes</button><span class="caption">Saving is disabled in demo — you'll see an explanation.</span></div>
        </form>
      </section>
      <section class="card" aria-labelledby="int-title">
        <div class="card__head"><h2 class="card__title" id="int-title">Integrations</h2>${pill('None connected', 'warn')}</div>
        <ul class="list">${connections.map(([k, v]) => `<li class="list__row"><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="tile__icon" style="width:34px;height:34px">${icon('lock')}</span>
          <div class="list__main"><div class="list__title">${esc(k)}</div><div class="list__meta">${esc(v)}</div></div></div>${demoButton('Connect', { size: 'sm', action: `Connect ${k}` })}</li>`).join('')}</ul>
      </section>
    </div>
    ${pageFooter()}`;
}

const CELL = { allow: ['✓', 'perm-yes', 'Allowed'], approval: ['◐', 'perm-view', 'Request — needs approval'], deny: ['—', 'perm-no', 'Not permitted'] };
const RES_KEYS = Object.keys(RESOURCES);

export function permissions({ portal, module, role }) {
  const summary = summarize(role);
  return {
    html: `${pageHead({ portal, module, actions: false, badge: 'PREVIEW · NOT ENFORCED', description: 'Proposed role templates with resource, action and data-scope policies. Draft for Owner review — the browser does not enforce any of this.' })}
    <div class="demo-banner demo-banner--deny" role="note">${icon('lock')}<div><strong>UI is not a security boundary.</strong> This matrix controls which menus and buttons the prototype shows. Real enforcement needs a backend with deny-by-default RBAC/ABAC, data scoping, approvals and an audit log — none exists yet.</div></div>

    <section class="section card" aria-labelledby="mine-title">
      <div class="card__head"><div><div class="eyebrow">Active role</div><h2 class="card__title" id="mine-title">${esc(role.name)} · ${esc(portal.name)}</h2></div>
        <div class="row">${pill(`Scope: ${SCOPES[role.scope].label}`, 'gold')}${pill(`${summary.allow} direct · ${summary.approval} gated`)}</div></div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Permissions of ${esc(role.name)}">
        <table class="table"><caption>Action permissions for ${esc(role.name)} (preview)</caption>
          <thead><tr><th scope="col">Resource</th>${ACTIONS.map((a) => `<th scope="col" class="perm">${ACTION_LABEL[a]}</th>`).join('')}<th scope="col">Scope</th></tr></thead>
          <tbody>${RES_KEYS.map((k) => { const pol = role.policies.find((x) => x.resource === k); return `<tr><th scope="row">${esc(RESOURCES[k].label)}</th>${ACTIONS.map((a) => { const [t, cls, sr] = CELL[decide(role, k, a).effect]; return `<td class="perm ${cls}"><span aria-hidden="true">${t}</span><span class="visually-hidden">${sr}</span></td>`; }).join('')}<td>${pol ? esc(SCOPES[pol.scope].short) : '<span class="perm-no">No access</span>'}</td></tr>`; }).join('')}</tbody>
        </table></div>
      <div class="legend"><span class="perm-yes">✓ Allowed</span><span class="perm-view">◐ Creates approval request</span><span class="perm-no">— Not permitted (deny by default)</span></div>
    </section>

    <section class="section card" aria-labelledby="matrix-title">
      <div class="card__head"><div><div class="eyebrow">17 proposed role templates</div><h2 class="card__title" id="matrix-title">Role × resource matrix</h2></div>
        <span class="caption">V view · C create · E edit · A approve · X export · * needs approval</span></div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Role and resource matrix">
        <table class="table table--matrix"><caption>Proposed role matrix — not enforced</caption>
          <thead><tr><th scope="col">Role</th><th scope="col">Scope</th>${RES_KEYS.map((k) => `<th scope="col" class="perm">${esc(RESOURCES[k].label)}</th>`).join('')}</tr></thead>
          <tbody>${PORTALS.map((p) => `<tr class="matrix__group"><th scope="rowgroup" colspan="${RES_KEYS.length + 2}">${esc(p.name)}</th></tr>${ROLES.filter((r) => r.portal === p.id).map((r) => `<tr${r.id === role.id ? ' class="is-current"' : ''}><th scope="row">${r.id === role.id ? `<strong>${esc(r.name)}</strong> <span class="visually-hidden">(active)</span>` : `<button type="button" class="linkish" data-action="switch-assignment-btn" data-portal="${p.id}" data-role="${r.id}">${esc(r.name)}</button>`}</th><td>${esc(SCOPES[r.scope].short)}</td>${RES_KEYS.map((k) => { const v = matrixCell(r, k); return `<td class="perm ${v ? '' : 'perm-no'}">${v ? esc(v) : '<span aria-hidden="true">—</span><span class="visually-hidden">No access</span>'}</td>`; }).join('')}</tr>`).join('')}`).join('')}</tbody>
        </table></div>
    </section>

    <section class="section card" aria-labelledby="menus-title">
      <div class="card__head"><h2 class="card__title" id="menus-title">Menus per role</h2>${pill('Menu visibility only')}</div>
      ${table({ caption: 'Sidebar menus by role template', columns: [{ key: 'r', label: 'Role' }, { key: 'p', label: 'Portal' }, { key: 'm', label: 'Menus' }],
          rows: ROLES.map((r) => { const pt = PORTALS.find((x) => x.id === r.portal); return { r: r.name, p: pt.name, m: modulesFor(pt, r).map((x) => x.name).join(' · ') }; }) })}
    </section>

    <section class="section card" aria-labelledby="sens-title">
      <div class="card__head"><h2 class="card__title" id="sens-title">Approval routing (proposed)</h2></div>
      ${table({ caption: 'Who approves gated requests, by resource', columns: [{ key: 'a', label: 'Resource' }, { key: 'w', label: 'Approver' }, { key: 's', label: 'In this demo' }],
        rows: RES_KEYS.filter((k) => APPROVERS[k] !== '—').map((k) => ({ a: RESOURCES[k].label, w: APPROVERS[k], s: { label: 'Not executed', tone: 'neutral' } })) })}
    </section>
    ${pageFooter()}`,
  };
}

export function notFound({ portal, slug }) {
  return `<h1 id="page-title" tabindex="-1" class="visually-hidden">Page not found</h1>
    <section class="card">${emptyState('This page isn’t part of the prototype', `“${slug}” does not exist in the ${portal.name} portal.`)}
    <div class="row" style="justify-content:center"><a class="btn btn--primary" href="#/${portal.id}/overview">Back to ${esc(portal.name)} overview</a></div></section>`;
}

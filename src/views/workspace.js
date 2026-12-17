/**
 * Role workspace screen: sample table in the role's data scope, row detail, draft action,
 * and previews of the empty / error / no-permission states.
 */
import { roleDataset } from '../data/role-demo.js';
import { RESOURCES, SCOPES } from '../data/roles.js';
import { decide } from '../app/policy.js';
import { esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cell, demoPill, emptyState, metricCard, pageFooter, pill } from '../ui/components.js';
import { actionButton } from './role-widgets.js';

let uid = 0;

export function workspace({ portal, module, role }) {
  const ds = roleDataset(module.dataset, { seedTasks: module.seedTasks, prefix: role.tier === 'dropship' ? 'DS' : 'PO' });
  const res = module.resource;
  const id = `ws-${++uid}`;
  const view = decide(role, res, 'view');
  const warn = ds.rows.filter((r) => r.status?.tone === 'warn').length;
  const newLabel = module.newLabel === null ? null : module.newLabel ?? `New ${module.name.replace(/s$/, '').toLowerCase()}`;
  const acts = [
    newLabel && { label: newLabel, resource: res, action: 'create' },
    { label: 'Approve selected', resource: res, action: 'approve' },
    { label: 'Export', resource: res, action: 'export' },
  ].filter(Boolean);

  const rowsHtml = (rows) => rows.map((r) => {
    const i = ds.rows.indexOf(r);
    return `<tr>${ds.columns.map((c, j) => (j === 0 ? `<th scope="row"><strong>${cell(r[c.key])}</strong></th>` : `<td${c.num ? ' class="num"' : ''}>${cell(r[c.key])}</td>`)).join('')}
      <td><button type="button" class="btn btn--ghost btn--sm" data-action="role-detail" data-dataset="${esc(module.dataset)}" data-index="${i}" data-resource="${esc(res)}"${module.seedTasks ? ` data-seed="${esc(module.seedTasks)}"` : ''} aria-label="View ${esc(String(r[ds.columns[0].key]))}">View</button></td></tr>`;
  }).join('');
  const tableHtml = (rows) => (rows.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(ds.title)}">
      <table class="table"><caption>${esc(ds.title)} — demo data, ${esc(SCOPES[role.scope].label.toLowerCase())}</caption>
      <thead><tr>${ds.columns.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.label)}</th>`).join('')}<th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
      <tbody>${rowsHtml(rows)}</tbody></table></div>` : emptyState('No matching records', 'Try a different search. This list only contains demo data.'));

  const states = {
    data: () => tableHtml(ds.rows),
    empty: () => emptyState(`No ${module.name.toLowerCase()} yet`, newLabel ? `When records exist in your scope they appear here. Use “${newLabel}” to start a draft.` : 'When records exist in your scope they appear here.'),
    error: () => `<div class="empty empty--error" role="alert">${icon('info')}<h3>Couldn’t load ${esc(module.name)}</h3><p>Preview of the error state. In production this would show a retry and a support reference. No backend is connected in this demo.</p>
      <button type="button" class="btn btn--secondary btn--sm" data-ws-state="data">Retry (loads demo data)</button></div>`,
    denied: () => `<div class="empty" role="note">${icon('lock')}<h3>You don’t have access to these records</h3><p>Preview of the permission state: shown when the server refuses a request outside your scope (${esc(SCOPES[role.scope].label.toLowerCase())}). Partner users never see another partner’s data.</p></div>`,
  };

  return {
    html: `<header class="page-head">
      <div>
        <div class="row" style="gap:8px"><span class="eyebrow">${esc(portal.name)} / ${esc(role.name)}</span>${demoPill('ROLE DEMO')}</div>
        <h1 id="page-title" tabindex="-1">${esc(module.name)}</h1>
        <p>${esc(ds.title)} for ${esc(role.name)}. Synthetic records; actions open previews and never save.</p>
      </div>
      <div class="row">${acts.map((a, i) => actionButton(role, a, { variant: i === 0 ? 'primary' : 'secondary' })).join('')}
        <button type="button" class="btn btn--secondary" data-action="open-ai" data-prompt="Help me with ${esc(module.name)}">${icon('sparkles')}<span>AI Copilot</span></button></div>
    </header>
    <section class="section grid grid--4" aria-label="Summary">
      ${metricCard({ label: 'Records in scope', value: String(ds.rows.length), note: SCOPES[role.scope].short })}
      ${metricCard({ label: 'Needs attention', value: String(warn), note: 'By sample status' })}
      ${metricCard({ label: 'Your access', value: view.effect === 'deny' ? 'None' : 'View', note: RESOURCES[res]?.label ?? res, demo: false })}
      ${metricCard({ label: 'Data source', value: 'Mock data', note: 'No backend connected', demo: false })}
    </section>
    <section class="section card" aria-labelledby="${id}-title">
      <div class="card__head"><h2 class="card__title" id="${id}-title">${esc(ds.title)}</h2>
        <div class="seg" role="radiogroup" aria-label="Preview screen state">${[['data', 'Data'], ['empty', 'Empty'], ['error', 'Error'], ['denied', 'No access']].map(([k, l], i) => `<button type="button" role="radio" class="seg__btn" data-ws-state="${k}" aria-checked="${i === 0}">${l}</button>`).join('')}</div></div>
      <div class="toolbar" role="search" aria-label="Filter ${esc(ds.title)}">
        <div class="input-icon">${icon('search')}<label class="visually-hidden" for="${id}-q">Search ${esc(ds.title)}</label><input id="${id}-q" class="input" type="search" placeholder="Search this list…" autocomplete="off"></div>
        <span class="caption" id="${id}-count" aria-live="polite">${ds.rows.length} records</span>
      </div>
      <div id="${id}-body">${states.data()}</div>
    </section>
    <section class="section card" aria-labelledby="${id}-wf">
      <div class="card__head"><h2 class="card__title" id="${id}-wf">How this would work</h2>${pill('Not live', 'warn')}</div>
      <ul class="list">
        <li class="list__row"><span>1. Draft in your scope</span>${pill(decide(role, res, 'create').effect === 'deny' ? 'Not for this role' : 'Preview', 'neutral')}</li>
        <li class="list__row"><span>2. Validation & business rules</span>${pill('Preview')}</li>
        <li class="list__row"><span>3. Approval</span>${pill(decide(role, res, 'create').effect === 'approval' ? `By ${decide(role, res, 'create').approver}` : 'Where required')}</li>
        <li class="list__row"><span>4. Execution & audit log</span>${pill('Backend required', 'warn')}</li>
      </ul>
    </section>
    ${pageFooter()}`,
    mount(root) {
      const body = root.querySelector(`#${id}-body`);
      const q = root.querySelector(`#${id}-q`);
      const count = root.querySelector(`#${id}-count`);
      const text = (r) => ds.columns.map((c) => (typeof r[c.key] === 'object' ? r[c.key]?.label : r[c.key])).join(' ').toLowerCase();
      const filter = () => {
        const t = q.value.trim().toLowerCase();
        const list = ds.rows.filter((r) => !t || text(r).includes(t));
        body.innerHTML = tableHtml(list);
        count.textContent = `${list.length} of ${ds.rows.length} records`;
      };
      q.addEventListener('input', filter);
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ws-state]');
        if (!b) return;
        const k = b.dataset.wsState;
        root.querySelectorAll('.seg__btn').forEach((s) => s.setAttribute('aria-checked', String(s.dataset.wsState === k)));
        q.value = '';
        q.disabled = k !== 'data';
        body.innerHTML = states[k]();
        count.textContent = k === 'data' ? `${ds.rows.length} records` : 'State preview';
      });
    },
  };
}

/** Shown when a route exists in the portal but is not in the active role's menu. */
export function accessDenied({ portal, role, name, alternatives }) {
  return `<header class="page-head"><div>
      <div class="row" style="gap:8px"><span class="eyebrow">${esc(portal.name)} / ${esc(role.name)}</span>${demoPill('PERMISSION STATE')}</div>
      <h1 id="page-title" tabindex="-1">${esc(name)} isn’t in your menu</h1>
      <p>The ${esc(role.name)} role template does not include this screen. In production the server would also refuse the data request — hiding the menu is not the protection.</p></div></header>
    <section class="section card">
      <div class="empty">${icon('lock')}<h3>Not available for ${esc(role.name)}</h3>
      <p>${alternatives.length ? 'Another role assigned to this demo account can open it:' : 'No role assigned to this demo account in this portal includes it.'}</p>
      <div class="row" style="justify-content:center">${alternatives.map((r) => `<button type="button" class="btn btn--secondary" data-action="switch-role" data-role="${r.id}" data-keep-module="true">Switch to ${esc(r.name)}</button>`).join('')}
        <a class="btn btn--primary" href="#/${portal.id}/overview">Back to my dashboard</a></div></div>
    </section>${pageFooter()}`;
}

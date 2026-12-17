import { PORTALS } from '../data/portals.js';
import { esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { demoBanner, demoButton, emptyState, pageFooter, pill, table } from '../ui/components.js';
import { pageHead } from './shared.js';

export function settings({ portal, module }) {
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
          <div class="field"><label for="set-role">Active role</label><select id="set-role" class="select" data-action="switch-portal">
            ${PORTALS.map((p) => `<option value="${p.id}"${p.id === portal.id ? ' selected' : ''}>${esc(p.role)} — ${esc(p.name)}</option>`).join('')}</select>
            <span class="caption">Switching role changes the portal you see (prototype role switcher).</span></div>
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

const MATRIX = {
  'Owner / Director': { management: 'full', operations: 'full', distributor: 'view', agent: 'view', dropship: 'view', commerce: 'full' },
  'Operations Lead': { management: 'none', operations: 'full', distributor: 'view', agent: 'view', dropship: 'none', commerce: 'view' },
  'Distributor Partner': { management: 'none', operations: 'none', distributor: 'full', agent: 'none', dropship: 'none', commerce: 'none' },
  'Agent / Reseller': { management: 'none', operations: 'none', distributor: 'none', agent: 'full', dropship: 'none', commerce: 'none' },
  'Dropship Seller': { management: 'none', operations: 'none', distributor: 'none', agent: 'none', dropship: 'full', commerce: 'none' },
  'Store & Channel Team': { management: 'none', operations: 'view', distributor: 'none', agent: 'none', dropship: 'none', commerce: 'full' },
};
const LABEL = { full: ['✓ Full', 'perm-yes', 'Full access'], view: ['View', 'perm-view', 'View only'], none: ['—', 'perm-no', 'No access'] };

export function permissions({ portal, module }) {
  const cols = [{ key: 'role', label: 'Role' }, ...PORTALS.map((p) => ({ key: p.id, label: p.name }))];
  return `${pageHead({ portal, module, actions: false, badge: 'PREVIEW', description: 'Proposed access model: one account, contextual role per portal. This matrix is a draft for Owner review and is not enforced in the prototype.' })}
    ${demoBanner('Permissions are illustrative and not enforced. Sensitive actions (payments, payouts, price changes) will always require explicit approval.')}
    <section class="section card" aria-labelledby="matrix-title">
      <div class="card__head"><h2 class="card__title" id="matrix-title">Role × portal access</h2>
        <div class="legend" style="margin:0"><span class="perm-yes">✓ Full</span><span class="perm-view">View only</span><span class="perm-no">— No access</span></div></div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Role and portal access matrix">
        <table class="table"><caption>Draft access matrix — not enforced in Batch 1</caption>
          <thead><tr>${cols.map((c, i) => `<th scope="col"${i ? ' class="perm"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead>
          <tbody>${Object.entries(MATRIX).map(([role, acc]) => `<tr><th scope="row"><strong>${esc(role)}</strong></th>${PORTALS.map((p) => { const [t, cls, sr] = LABEL[acc[p.id]]; return `<td class="perm ${cls}"><span aria-hidden="true">${t}</span><span class="visually-hidden">${sr}</span></td>`; }).join('')}</tr>`).join('')}</tbody>
        </table></div>
    </section>
    <section class="section card" aria-labelledby="sens-title">
      <div class="card__head"><h2 class="card__title" id="sens-title">Approval-required actions</h2></div>
      ${table({ caption: 'Actions that always need human approval (planned)', columns: [{ key: 'a', label: 'Action' }, { key: 'w', label: 'Approver' }, { key: 's', label: 'Batch 1' }],
        rows: [['Payments & refunds', 'Owner / Finance'], ['Commission payouts', 'Owner / Finance'], ['Price & tier changes', 'Owner'], ['AI-drafted orders', 'Requesting user + reviewer'], ['Stock adjustments', 'Operations Lead']].map(([a, w]) => ({ a, w, s: { label: 'Disabled', tone: 'neutral' } })) })}
    </section>
    ${pageFooter()}`;
}

export function notFound({ portal, slug }) {
  return `<h1 id="page-title" tabindex="-1" class="visually-hidden">Page not found</h1>
    <section class="card">${emptyState('This page isn’t part of the prototype', `“${slug}” does not exist in the ${portal.name} portal.`)}
    <div class="row" style="justify-content:center"><a class="btn btn--primary" href="#/${portal.id}/overview">Back to ${esc(portal.name)} overview</a></div></section>`;
}

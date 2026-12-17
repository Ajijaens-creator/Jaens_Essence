import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/500.css';
import './styles/index.css';

import { PORTALS, findModule } from './data/portals.js';
import { assignedRoles } from './data/roles.js';
import { getRole, setRole, findRoleModule, modulesFor, rolesWithModule } from './app/role-context.js';
import { draftHtml, mountDraft, detailHtml } from './app/role-actions.js';
import { accessDenied } from './views/workspace.js';
import { NOTIFICATIONS } from './data/notifications.js';
import { parseHash, hrefFor, SYSTEM_PAGES } from './app/router.js';
import { respond, suggestions } from './app/ai-mock.js';
import { search } from './app/search.js';
import { $, $$, esc } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { shellTemplate } from './ui/shell.js';
import { closeAll, closeLayer, isOpen, openLayer } from './ui/layers.js';
import { toast } from './ui/toast.js';
import { renderView } from './views/registry.js';
import { notFound } from './views/system.js';

const state = { portal: null, module: null, role: null, firstRender: true, notifications: NOTIFICATIONS.map((n) => ({ ...n })) };

const app = $('#app');
app.innerHTML = shellTemplate();
app.removeAttribute('aria-busy');

const el = {
  shell: $('#shell'), sidebar: $('#sidebar'), backdrop: $('#sidebar-backdrop'), main: $('#main'), mainwrap: $('#mainwrap'),
  roleSelect: $('#role-select'), roleSelectSide: $('#role-select-side'),
  nav: $('#nav'), navSystem: $('#nav-system'), chip: $('#portal-chip'), crumb: $('#breadcrumb'), select: $('#portal-select'),
  menuBtn: $('#menu-btn'), dialog: $('#dialog'), search: $('#search'), notifs: $('#notifs'), ai: $('#ai'),
};
const desktop = window.matchMedia('(min-width: 1024px)');

/* ---------------- Routing ---------------- */
const roleParam = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('role');
const pickRole = (portal) => (roleParam() ? setRole(portal.id, roleParam()) : getRole(portal.id));

/**
 * Role-aware module lookup: the active role's menu first. A module that exists in the portal (or
 * in another role's menu) but not in this role's menu resolves to a permission-state placeholder.
 */
function resolveModule(portal, id) {
  const role = pickRole(portal);
  const own = findRoleModule(portal, role, id);
  if (own) return own;
  const other = findModule(portal, id) ?? rolesWithModule(portal, id).map((r) => findRoleModule(portal, r, id))[0];
  return other ? { id, name: other.name, icon: other.icon, kind: 'denied', denied: true } : null;
}

function route() {
  const r = parseHash(location.hash, resolveModule);
  if (r.redirect) { history.replaceState(null, '', hrefFor(r.portal.id, r.module.id, r.page?.id)); }
  state.portal = r.portal;
  state.role = pickRole(r.portal);
  // A redirect to the portal root lands on the active role's dashboard (its first module).
  state.module = r.redirect && !r.page ? modulesFor(r.portal, state.role)[0] : r.module;
  state.page = r.page ?? null;
  closeAll({ restoreFocus: false });
  renderChrome();

  if (r.notFound) {
    el.main.innerHTML = notFound({ portal: r.portal, slug: r.notFound });
  } else if (state.module.denied) {
    const alternatives = rolesWithModule(r.portal, state.module.id).filter((x) => x !== state.role);
    el.main.innerHTML = accessDenied({ portal: r.portal, role: state.role, name: state.module.name, alternatives });
  } else {
    // Partner roles see their own tier everywhere (Batch 3 partner views read portal.tier).
    const viewPortal = state.role?.tier ? { ...r.portal, tier: state.role.tier } : r.portal;
    const { html, mount } = renderView({ portal: viewPortal, module: state.module, page: state.page, role: state.role });
    el.main.innerHTML = html;
    mount?.(el.main);
  }
  document.title = `${r.page && r.page.id !== 'overview' ? `${r.page.name} · ` : ''}${r.module?.name ?? 'Not found'} · ${r.portal.name} · ESSENCE`;
  window.scrollTo(0, 0);
  if (!state.firstRender) $('#page-title', el.main)?.focus({ preventScroll: true });
  state.firstRender = false;
}

function renderChrome() {
  const { portal, module, page, role } = state;
  const link = (m) => {
    const href = hrefFor(portal.id, m.id);
    const here = module?.id === m.id;
    const current = here && !m.pages ? ' aria-current="page"' : here ? ' aria-current="true"' : '';
    // Workspaces (Batch 4) list their sub-pages under the active workspace.
    const sub = here && m.pages ? `<ul class="nav-sub" aria-label="${esc(m.name)} pages">${m.pages.map((pg) => `<li><a class="nav-sublink" href="${hrefFor(portal.id, m.id, pg.id)}"${page?.id === pg.id ? ' aria-current="page"' : ''}>${esc(pg.name)}</a></li>`).join('')}</ul>` : '';
    return `<li><a class="nav-link" href="${m.pages ? hrefFor(portal.id, m.id, m.pages[0].id) : href}"${current}${m.pages ? ` aria-expanded="${here}"` : ''}>${icon(m.icon)}<span>${esc(m.name)}</span></a>${sub}</li>`;
  };
  // Optional grouped sub-navigation: ungrouped modules first, then one labelled list per `group`.
  const mods = modulesFor(portal, role);
  const groups = [];
  for (const m of mods) if (m.group && !groups.includes(m.group)) groups.push(m.group);
  el.nav.innerHTML = mods.filter((m) => !m.group).map(link).join('')
    + groups.map((g, i) => `<li class="nav-group"><div class="nav-label" id="nav-g${i}">${esc(g)}</div><ul class="nav-list" aria-labelledby="nav-g${i}">${mods.filter((m) => m.group === g).map(link).join('')}</ul></li>`).join('');
  el.navSystem.innerHTML = Object.values(SYSTEM_PAGES).map(link).join('');
  el.chip.innerHTML = `<span class="portal-chip__icon">${icon(portal.icon)}</span><div><div class="portal-chip__label">${esc(portal.name)} portal</div><div class="portal-chip__name">${esc(role.name)}</div></div>`;
  el.select.value = portal.id;
  const roleOpts = assignedRoles(portal.id).map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  for (const sel of [el.roleSelect, el.roleSelectSide]) { sel.innerHTML = roleOpts; sel.value = role.id; sel.disabled = assignedRoles(portal.id).length < 2; }
  $$('a[aria-label="ESSENCE home"]').forEach((a) => (a.href = hrefFor(portal.id)));
  el.crumb.innerHTML = `<li><a href="${hrefFor(portal.id)}" style="color:inherit;text-decoration:none">ESSENCE</a></li><li>${esc(portal.name)}</li><li>${esc(role.name)}</li>${module && page ? `<li><a href="${hrefFor(portal.id, module.id, module.pages[0].id)}" style="color:inherit;text-decoration:none">${esc(module.name)}</a></li><li aria-current="page">${esc(page.name)}</li>` : module ? `<li aria-current="page">${esc(module.name)}</li>` : ''}`;
  renderNotifDot();
}

/* ---------------- Mobile sidebar ---------------- */
function openMenu() {
  el.backdrop.classList.add('is-open');
  el.menuBtn.setAttribute('aria-expanded', 'true');
  openLayer(el.sidebar, { inertEls: [el.mainwrap], onClose: () => { el.backdrop.classList.remove('is-open'); el.menuBtn.setAttribute('aria-expanded', 'false'); } });
}
desktop.addEventListener('change', (e) => { if (e.matches && isOpen(el.sidebar)) closeLayer(el.sidebar, { restoreFocus: false }); });

/* ---------------- Dialog (demo actions) ---------------- */
function openDialog(title, bodyHtml, focus) {
  $('#dialog-title').textContent = title;
  $('#dialog-body').innerHTML = bodyHtml;
  openLayer(el.dialog, { inertEls: [el.shell], initialFocus: () => (focus && $(focus, el.dialog)) || $('.dialog__foot .btn', el.dialog) });
}

/* ---------------- Role demo actions ---------------- */
function roleDraft(t) {
  const { html, form } = draftHtml(state.role, t.dataset.resource, t.dataset.act, t.dataset.label);
  openDialog(t.dataset.label, html, form ? '#role-draft .input, #role-draft .select' : null);
  if (form) {
    mountDraft($('#dialog-body'), state.role, (summary) => {
      $('#dialog-body').innerHTML = summary;
      $('.dialog__foot .btn', el.dialog).focus();
      toast('Preview only — nothing was saved or sent.');
    });
  }
}
function switchRole(portalId, roleId, keepModule) {
  const role = setRole(portalId, roleId);
  if (portalId !== state.portal.id || !keepModule) {
    const href = hrefFor(portalId);
    if (location.hash === href) route(); else location.hash = href;
  } else route();
  toast(`Now previewing as ${role.name} (demo role).`);
}

function demoAction(name) {
  openDialog(name, `
    <div class="demo-banner" role="note">${icon('lock')}<div><strong>Not live in Batch 1.</strong> This control previews where the action will live. Workflow, validation, permissions and saving arrive in a later batch, after Owner approval.</div></div>
    <div class="field"><label for="demo-field">Example input</label><input id="demo-field" class="input" placeholder="Demo value — not saved"></div>
    <p class="caption">No record, stock, payment or message has been created or sent.</p>`);
}

/* ---------------- Search ---------------- */
let active = -1;
function openSearch() {
  const input = $('#search-input');
  input.value = '';
  renderResults('');
  openLayer(el.search, { inertEls: [el.shell], initialFocus: input });
}
function renderResults(q) {
  const out = $('#search-results');
  const input = $('#search-input');
  const results = search(q);
  active = results.length ? 0 : -1;
  if (!q.trim()) {
    out.innerHTML = `<div class="search-group">Quick links</div>${PORTALS.map((p, i) => resultHtml({ title: `${p.name} portal`, meta: p.role, href: hrefFor(p.id), icon: p.icon }, i)).join('')}`;
    active = 0;
  } else if (!results.length) {
    out.innerHTML = `<p class="small" style="padding:12px 4px">No matches for “${esc(q)}” in the demo dataset.</p>`;
  } else {
    let group = '';
    out.innerHTML = results.map((r, i) => `${r.group !== group ? `<div class="search-group" role="presentation">${esc((group = r.group))}</div>` : ''}${resultHtml(r, i)}`).join('');
  }
  input.setAttribute('aria-expanded', String(active >= 0));
  highlight();
}
const resultHtml = (r, i) => `<a class="search-result" role="option" id="sr-${i}" href="${r.href}" aria-selected="false" tabindex="-1">${icon(r.icon)}<span>${esc(r.title)}</span><span class="search-result__meta">${esc(r.meta)}</span></a>`;
function highlight() {
  const items = $$('.search-result', el.search);
  items.forEach((it, i) => it.setAttribute('aria-selected', String(i === active)));
  const input = $('#search-input');
  if (items[active]) { input.setAttribute('aria-activedescendant', items[active].id); items[active].scrollIntoView({ block: 'nearest' }); }
  else input.removeAttribute('aria-activedescendant');
}
$('#search-input').addEventListener('input', (e) => renderResults(e.target.value));
$('#search-input').addEventListener('keydown', (e) => {
  const items = $$('.search-result', el.search);
  if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); highlight(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); highlight(); }
  else if (e.key === 'Enter' && items[active]) { e.preventDefault(); navigate(items[active].getAttribute('href')); }
});
el.search.addEventListener('click', (e) => {
  const a = e.target.closest('.search-result');
  if (a) { e.preventDefault(); navigate(a.getAttribute('href')); }
});
function navigate(href) {
  closeAll({ restoreFocus: false });
  if (location.hash === href) route(); else location.hash = href;
}

/* ---------------- Notifications ---------------- */
function renderNotifDot() {
  const unread = state.notifications.filter((n) => n.unread).length;
  $('#notif-dot').hidden = unread === 0;
  $('#notif-btn').setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
}
function openNotifs() {
  $('#notifs-body').innerHTML = `<p class="caption" style="margin-bottom:12px">Sample notifications — not generated from real activity.</p>${state.notifications.map((n) => `
    <a class="notif${n.unread ? ' notif--unread' : ''}" href="${n.href}" data-notif="${n.id}" style="text-decoration:none;color:inherit">
      <span class="notif__icon">${icon(n.icon)}</span>
      <span><span class="notif__title">${esc(n.title)}${n.unread ? ' <span class="visually-hidden">(unread)</span>' : ''}</span><br><span class="notif__text">${esc(n.text)}</span></span>
    </a>`).join('')}`;
  openLayer(el.notifs, { inertEls: [el.shell] });
}
el.notifs.addEventListener('click', (e) => {
  const a = e.target.closest('[data-notif]');
  if (!a) return;
  e.preventDefault();
  const n = state.notifications.find((x) => x.id === a.dataset.notif);
  if (n) n.unread = false;
  navigate(a.getAttribute('href'));
});

/* ---------------- AI Copilot (mock) ---------------- */
const chat = $('#chat');
let greeted = false;
function openAI(prompt) {
  $('#ai-context').textContent = `Context: ${state.portal.name}${state.module && state.module.id !== 'overview' ? ` › ${state.module.name}` : ''}${state.page ? ` › ${state.page.name}` : ''} · as ${state.role.name} · simulated`;
  $('#ai-chips').innerHTML = suggestions(state.portal.id, state.module?.id, state.role).map((s) => `<button type="button" class="chip" data-ask="${esc(s)}">${esc(s)}</button>`).join('');
  if (!greeted) {
    addMsg('ai', respond('hello', { portal: state.portal, module: state.module, role: state.role }).text);
    greeted = true;
  }
  openLayer(el.ai, { inertEls: [el.shell], initialFocus: $('#ai-input') });
  if (prompt) ask(prompt);
}
function addMsg(who, text, approval) {
  const m = document.createElement('div');
  m.className = `msg msg--${who}`;
  m.innerHTML = `<span class="msg__label">${who === 'ai' ? 'ESSENCE AI · demo' : 'You'}</span>`;
  m.append(document.createTextNode(text));
  if (approval) {
    const card = document.createElement('div');
    card.className = 'approval';
    card.innerHTML = `<div class="eyebrow" style="margin-bottom:6px">${esc(approval.title)}</div>
      ${approval.rows.map(([k, v]) => `<div class="approval__row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
      <p class="caption" style="margin:8px 0">${esc(approval.note)}</p>
      <div class="row"><button type="button" class="btn btn--primary btn--sm" aria-disabled="true" data-action="approve-demo">${icon('lock')}<span>Approve</span></button>
      <button type="button" class="btn btn--ghost btn--sm" data-action="discard-draft">Discard draft</button></div>`;
    m.append(card);
  }
  chat.append(m);
  m.scrollIntoView({ block: 'end', behavior: 'smooth' });
  return m;
}
function ask(raw) {
  const q = String(raw).trim().slice(0, 300);
  if (!q) return;
  addMsg('user', q);
  const typing = addMsg('ai', 'Thinking (simulated)…');
  typing.classList.add('msg--typing');
  typing.setAttribute('aria-hidden', 'true');
  const reply = respond(q, { portal: state.portal, module: state.module, page: state.page, role: state.role });
  setTimeout(() => { typing.remove(); addMsg('ai', reply.text, reply.approval); }, 450);
}
$('#ai-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#ai-input');
  ask(input.value);
  input.value = '';
});
$('#ai-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (b) ask(b.dataset.ask); });

/* ---------------- Global event delegation ---------------- */
document.addEventListener('click', (e) => {
  // click on the dimmed area of an overlay closes it
  if (e.target.classList?.contains('overlay')) { closeLayer(e.target); return; }
  const t = e.target.closest('[data-action]');
  if (!t || t.tagName === 'SELECT') return;
  switch (t.dataset.action) {
    case 'open-menu': openMenu(); break;
    case 'close-menu': closeLayer(el.sidebar); break;
    case 'open-search': openSearch(); break;
    case 'open-notifs': openNotifs(); break;
    case 'open-ai': closeAll({ restoreFocus: false }); openAI(t.dataset.prompt); break;
    case 'close-layer': closeLayer(t.closest('.overlay')); break;
    case 'demo': demoAction(t.dataset.demo); break;
    case 'role-draft': roleDraft(t); break;
    case 'role-detail': openDialog(`Detail · ${t.getAttribute('aria-label')?.replace(/^View /, '') ?? 'record'}`, detailHtml(state.role, { dataset: t.dataset.dataset, index: t.dataset.index, resource: t.dataset.resource, seedTasks: t.dataset.seed })); break;
    case 'denied': toast(t.dataset.reason); break;
    case 'switch-assignment-btn': {
      setRole(t.dataset.portal, t.dataset.role);
      const href = hrefFor(t.dataset.portal, 'permissions');
      if (location.hash === href) route(); else location.hash = href;
      break;
    }
    case 'switch-role': switchRole(state.portal.id, t.dataset.role, t.dataset.keepModule === 'true'); break;
    case 'mark-read':
      state.notifications.forEach((n) => (n.unread = false));
      renderNotifDot();
      $$('.notif--unread', el.notifs).forEach((n) => n.classList.remove('notif--unread'));
      toast('All sample notifications marked as read (this session only).');
      break;
    case 'approve-demo': toast('Approval is disabled in the Batch 1 demo — nothing was created or paid.'); break;
    case 'discard-draft': t.closest('.approval')?.remove(); toast('Draft discarded.'); break;
  }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-action="switch-portal"]')) location.hash = hrefFor(e.target.value);
  if (e.target.matches('select[data-action="switch-role"]')) switchRole(state.portal.id, e.target.value);
  if (e.target.matches('[data-action="switch-assignment"]')) { const [p, r] = e.target.value.split(':'); switchRole(p, r); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-demo-form]');
  if (f) { e.preventDefault(); demoAction(f.dataset.demoForm); }
});
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (!isOpen(el.search)) { closeAll({ restoreFocus: false }); openSearch(); } }
  else if (e.key === '/' && !typing && !isOpen(el.search)) { e.preventDefault(); closeAll({ restoreFocus: false }); openSearch(); }
});
// close the mobile menu when a nav link is chosen
el.sidebar.addEventListener('click', (e) => { if (e.target.closest('a') && isOpen(el.sidebar)) closeLayer(el.sidebar, { restoreFocus: false }); });

window.addEventListener('hashchange', route);
route();

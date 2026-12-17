import { PORTALS } from '../data/portals.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

/** Static application shell. Dynamic parts (nav, breadcrumb, content) are filled by main.js. */
export const shellTemplate = () => `
<div class="shell" id="shell">
  <aside class="sidebar" id="sidebar" aria-label="Sidebar" data-hide-on-close="false">
    <div class="sidebar__head">
      <a class="wordmark" id="home-link" href="#/management/overview" aria-label="ESSENCE home">ESSENCE<span class="wordmark__sub">BUSINESS OPERATING SYSTEM</span></a>
      <button type="button" class="icon-btn sidebar__close" data-action="close-menu" aria-label="Close menu">${icon('close')}</button>
      <div class="portal-chip" id="portal-chip"></div>
      <div class="sidebar-role"><label for="role-select-side">Active role (demo)</label>
        <select id="role-select-side" class="select" data-action="switch-role"></select></div>
    </div>
    <div class="sidebar__body">
      <nav aria-label="Portal modules">
        <div class="nav-label" id="nav-ws">Workspace</div>
        <ul class="nav-list" id="nav" aria-labelledby="nav-ws"></ul>
        <div class="nav-label" id="nav-sys">System</div>
        <ul class="nav-list" id="nav-system" aria-labelledby="nav-sys"></ul>
      </nav>
    </div>
    <div class="sidebar__foot"><div class="demo-banner" role="note" style="font-size:12px">${icon('info')}<div><strong>UI prototype · demo data.</strong> No real transactions or AI actions.</div></div></div>
  </aside>
  <div class="backdrop" id="sidebar-backdrop" data-action="close-menu" aria-hidden="true"></div>

  <div class="main" id="mainwrap">
    <header class="topbar">
      <div class="topbar__left">
        <button type="button" class="icon-btn menu-toggle" data-action="open-menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false" id="menu-btn">${icon('menu')}</button>
        <a class="wordmark topbar__wordmark" href="#/management/overview" aria-label="ESSENCE home">ESSENCE</a>
        <nav class="breadcrumb" aria-label="Breadcrumb"><ol id="breadcrumb"></ol></nav>
      </div>
      <div class="topbar__right">
        <label class="visually-hidden" for="portal-select">Switch portal</label>
        <select id="portal-select" class="select portal-select" data-action="switch-portal">
          ${PORTALS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
        </select>
        <label class="visually-hidden" for="role-select">Switch role</label>
        <select id="role-select" class="select role-select" data-action="switch-role"></select>
        <button type="button" class="search-trigger" data-action="open-search" aria-label="Search (Ctrl+K)">${icon('search')}<span class="search-trigger__text">Search…</span><kbd>Ctrl K</kbd></button>
        <button type="button" class="icon-btn" data-action="open-notifs" id="notif-btn" aria-label="Notifications">${icon('bell')}<span class="icon-btn__dot" id="notif-dot"></span></button>
        <button type="button" class="icon-btn" data-action="open-ai" aria-label="Open ESSENCE AI Copilot">${icon('sparkles')}</button>
      </div>
    </header>
    <main id="main" class="content" tabindex="-1"></main>
  </div>
</div>

<div class="overlay overlay--center" id="dialog" hidden aria-hidden="true">
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-body">
    <div class="dialog__head"><h2 id="dialog-title">Preview</h2><button type="button" class="icon-btn" data-action="close-layer" aria-label="Close dialog">${icon('close')}</button></div>
    <div class="dialog__body" id="dialog-body"></div>
    <div class="dialog__foot"><button type="button" class="btn btn--primary" data-action="close-layer">Got it</button></div>
  </div>
</div>

<div class="overlay overlay--top" id="search" hidden aria-hidden="true">
  <div class="dialog dialog--wide" role="dialog" aria-modal="true" aria-labelledby="search-title">
    <div class="dialog__head"><h2 id="search-title">Search ESSENCE</h2><button type="button" class="icon-btn" data-action="close-layer" aria-label="Close search">${icon('close')}</button></div>
    <div class="input-icon">${icon('search')}
      <input id="search-input" class="input" type="search" placeholder="Portals, modules, products, tiers…" autocomplete="off"
        role="combobox" aria-expanded="false" aria-controls="search-results" aria-autocomplete="list" aria-label="Search portals, modules, products and tiers"></div>
    <div class="search-results" id="search-results" role="listbox" aria-label="Search results"></div>
    <p class="caption" id="search-hint" style="margin-top:12px">Use ↑ ↓ to move, Enter to open, Esc to close. Searches local demo data only.</p>
  </div>
</div>

<div class="overlay overlay--right" id="notifs" hidden aria-hidden="true">
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="notifs-title">
    <div class="drawer__head"><div><div class="eyebrow">Demo inbox</div><h2 id="notifs-title">Notifications</h2></div><button type="button" class="icon-btn" data-action="close-layer" aria-label="Close notifications">${icon('close')}</button></div>
    <div class="drawer__body" id="notifs-body"></div>
    <div class="drawer__foot"><button type="button" class="btn btn--secondary btn--block" data-action="mark-read">${icon('check')}<span>Mark all as read</span></button></div>
  </aside>
</div>

<div class="overlay overlay--right" id="ai" hidden aria-hidden="true">
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="ai-title" aria-describedby="ai-desc">
    <div class="drawer__head">
      <div><div class="eyebrow">Your intelligent companion</div><h2 id="ai-title"><span class="ai-badge">${icon('sparkles')}</span>ESSENCE AI</h2>
        <p class="caption" id="ai-context" style="margin-top:6px"></p></div>
      <button type="button" class="icon-btn" data-action="close-layer" aria-label="Close AI Copilot">${icon('close')}</button>
    </div>
    <div class="drawer__body">
      <p class="small" id="ai-desc" style="margin-bottom:16px">Copilot preview. All responses are simulated from local demo data — there is no AI model, no data access, and nothing is saved.</p>
      <div class="chat" id="chat" role="log" aria-live="polite" aria-label="Conversation"></div>
    </div>
    <div class="drawer__foot">
      <div class="chips" id="ai-chips"></div>
      <form class="composer" id="ai-form">
        <label class="visually-hidden" for="ai-input">Message ESSENCE AI</label>
        <input id="ai-input" class="input" placeholder="Ask ESSENCE AI…" autocomplete="off" maxlength="300">
        <button type="submit" class="btn btn--primary" aria-label="Send message">${icon('send')}</button>
      </form>
      <p class="caption" style="margin-top:8px">DEMO ONLY — AI cannot write records or execute payments.</p>
    </div>
  </aside>
</div>`;

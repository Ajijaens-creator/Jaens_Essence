/**
 * Batch 4 shared UI: provenance badges, KPI cards with the F13 card contract, sub-page nav,
 * HTML tables, a record drawer, a form dialog and a session-only audit log.
 * Builds on Batch 1 helpers (pill, icon, esc, layers, toast); no new brand colours.
 */
import { esc } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { pill, askAiButton } from '../../../ui/components.js';
import { openLayer, closeLayer } from '../../../ui/layers.js';
import { toast } from '../../../ui/toast.js';
import { hrefFor } from '../../../app/router.js';
import { DATA_STATUS, validateKpi, safeStatus } from '../logic/dataStatus.js';

export { esc, icon, pill, toast, askAiButton };

const TONE = { demo: 'demo', planning: 'gold', scenario: 'gold', actual: 'success', unverified: 'warn', missing: 'neutral' };

/** Data provenance badge. 'actual' is downgraded to UNVERIFIED because no live source exists in Batch 4. */
export function statusPill(status) {
  const s = safeStatus(status);
  return `<span class="pill pill--${TONE[s]} b4-status" title="${esc(DATA_STATUS[s].note)}">${esc(DATA_STATUS[s].label)}</span>`;
}

/** Placeholder for a value we refuse to invent. */
export const missing = (why = 'Not available') => `<span class="b4-missing" title="${esc(why)}">— <span class="visually-hidden">${esc(why)}</span></span>`;

/**
 * KPI card: label, value, period, unit, source and status are required (NB F13).
 * If the contract is broken the card renders an explicit error instead of a number.
 */
export function kpi(k) {
  const problems = validateKpi(k);
  if (problems.length) return `<article class="card metric b4-kpi b4-kpi--invalid"><div class="metric__label">${esc(k.label ?? 'KPI')}</div><div class="metric__value">Invalid</div><div class="metric__note">${esc(problems.join(', '))}</div></article>`;
  const value = k.value == null ? missing(k.note) : esc(k.value);
  return `<article class="card metric b4-kpi">
    <div class="metric__label"><span>${esc(k.label)}</span>${statusPill(k.status)}</div>
    <div class="metric__value">${value}</div>
    ${k.note ? `<div class="metric__note">${esc(k.note)}</div>` : ''}
    <dl class="b4-prov"><div><dt>Period</dt><dd>${esc(k.period)}</dd></div><div><dt>Unit</dt><dd>${esc(k.unit)}</dd></div><div><dt>Source</dt><dd>${esc(k.source)}</dd></div></dl>
  </article>`;
}

/** Page header for a workspace sub-page, plus in-page sub navigation (useful on mobile). */
export function head({ portal, module, page }, { description, actions = '', badge = 'DEMO · UI ONLY' }) {
  const title = page.id === 'overview' ? module.name : page.name;
  return `<header class="page-head">
    <div>
      <div class="row" style="gap:8px"><span class="eyebrow">${esc(module.feature)} · ${esc(module.name)}${page.id === 'overview' ? '' : ` / ${esc(page.name)}`}</span>${pill(badge, 'demo')}</div>
      <h1 id="page-title" tabindex="-1">${esc(title)}</h1>
      <p>${esc(description)}</p>
    </div>
    <div class="row">${actions}${askAiButton(`Help me with ${page.name} in ${module.name}`, 'AI Copilot')}</div>
  </header>
  <nav class="b4-subnav" aria-label="${esc(module.name)} sections"><ul>${module.pages.map((pg) => `<li><a href="${hrefFor(portal.id, module.id, pg.id)}"${pg.id === page.id ? ' aria-current="page"' : ''}>${esc(pg.name)}</a></li>`).join('')}</ul></nav>`;
}

export const guardrail = (text) => `<div class="demo-banner b4-guard" role="note">${icon('lock')}<div><strong>UI only · DEMO data.</strong> ${esc(text)}</div></div>`;

export const footer = () => `<footer class="page-footer"><span>ESSENCE OS · Batch 4 (F10–F13) · UI-only prototype</span><span>No ledger posting, customer messaging, campaign publishing or live AI · Owner review draft</span></footer>`;

/** Accessible table where cells are pre-built HTML (callers must escape data with esc()). */
export function htmlTable({ caption, columns, rows, id, empty = 'No records match these filters.' }) {
  if (!rows.length) return `<div class="empty" role="status">${icon('inbox')}<h3>Nothing to show</h3><p>${esc(empty)}</p></div>`;
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(caption)}">
    <table class="table"${id ? ` id="${id}"` : ''}><caption>${esc(caption)}</caption>
      <thead><tr>${columns.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((v, i) => (i === 0 ? `<th scope="row">${v}</th>` : `<td${columns[i]?.num ? ' class="num"' : ''}>${v}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

export const card = (title, body, { eyebrow, aside = '', id } = {}) => {
  const hid = id ?? `c-${Math.random().toString(36).slice(2, 8)}`;
  return `<section class="card" aria-labelledby="${hid}"><div class="card__head"><div>${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}<h2 class="card__title" id="${hid}">${esc(title)}</h2></div>${aside}</div>${body}</section>`;
};

/** Labelled select. options: [value, label][] */
export const select = (id, label, options, value) => `<div class="field b4-field"><label for="${id}">${esc(label)}</label><select id="${id}" class="select">${options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
export const search = (id, label, placeholder = 'Search demo records…') => `<div class="field b4-field b4-field--grow"><label for="${id}">${esc(label)}</label><div class="input-icon">${icon('search')}<input id="${id}" class="input" type="search" placeholder="${esc(placeholder)}" autocomplete="off"></div></div>`;

/** A real action that is intentionally unavailable: focusable, explains itself, never executes. */
export const lockedButton = (label, reason, variant = 'secondary') =>
  `<button type="button" class="btn btn--${variant}" aria-disabled="true" data-b4-locked="${esc(reason)}">${icon('lock')}<span>${esc(label)}</span></button>`;

/* ---------- overlays (created lazily, reuse Batch 1 overlay/drawer/dialog styles) ---------- */
function overlay(id, kind) {
  let el = document.getElementById(id);
  if (el) return el;
  el = document.createElement('div');
  el.id = id;
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
  if (kind === 'drawer') {
    el.className = 'overlay overlay--right';
    el.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="${id}-title"><div class="drawer__head"><div><div class="eyebrow" id="${id}-eyebrow">Record · DEMO</div><h2 id="${id}-title"></h2></div><button type="button" class="icon-btn" data-action="close-layer" aria-label="Close details">${icon('close')}</button></div><div class="drawer__body" id="${id}-body"></div></aside>`;
  } else {
    el.className = 'overlay overlay--center';
    el.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="${id}-title"><div class="dialog__head"><h2 id="${id}-title"></h2><button type="button" class="icon-btn" data-action="close-layer" aria-label="Close dialog">${icon('close')}</button></div><div class="dialog__body" id="${id}-body"></div></div>`;
  }
  document.body.append(el);
  return el;
}

/** Open the record drawer. `mount(body)` may wire behaviour. */
export function openDrawer(title, bodyHtml, { eyebrow = 'Record · DEMO', mount } = {}) {
  const el = overlay('b4-drawer', 'drawer');
  el.querySelector('#b4-drawer-title').textContent = title;
  el.querySelector('#b4-drawer-eyebrow').textContent = eyebrow;
  const body = el.querySelector('#b4-drawer-body');
  body.innerHTML = bodyHtml;
  mount?.(body, () => closeLayer(el));
  openLayer(el, { inertEls: [document.getElementById('shell')] });
}

export function openDialog(title, bodyHtml, { mount } = {}) {
  const el = overlay('b4-dialog', 'dialog');
  el.querySelector('#b4-dialog-title').textContent = title;
  const body = el.querySelector('#b4-dialog-body');
  body.innerHTML = bodyHtml;
  mount?.(body, () => closeLayer(el));
  openLayer(el, { inertEls: [document.getElementById('shell')] });
}

/* ---------- session-only audit trail ---------- */
const AUDIT = [
  { at: '2027-03-05 09:02', actor: 'Owner (demo)', action: 'Viewed', target: 'Profit & Loss', result: 'Read only' },
  { at: '2027-03-05 09:05', actor: 'Finance (demo)', action: 'Submitted', target: 'JE-DEMO-002', result: 'Awaiting approval' },
  { at: '2027-03-05 09:11', actor: 'ESSENCE AI (demo)', action: 'Flagged', target: 'BNK-DEMO-3', result: 'Exception, no match' },
];
export function audit(action, target, result = 'Session only, not executed') {
  const d = new Date();
  AUDIT.unshift({ at: `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`, actor: 'You (demo)', action, target, result });
}
export const auditLog = () => [...AUDIT];

/** Delegated handler for locked buttons inside a page root. */
export function wireLocked(root, { label = 'Batch 4' } = {}) {
  // keep the active section pill visible in the horizontally scrolling sub-nav (tablet/mobile)
  const cur = root.querySelector('.b4-subnav [aria-current="page"]');
  if (cur?.parentElement) { const nav = cur.closest('.b4-subnav'); nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2; }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b4-locked]');
    if (!b) return;
    openDialog(b.textContent.trim(), `<div class="demo-banner" role="note">${icon('lock')}<div><strong>Not available in ${esc(label)}.</strong> ${esc(b.dataset.b4Locked)}</div></div><p class="caption" style="margin-top:12px">Nothing was posted, paid, sent or published. Real execution needs a backend with role policy, validation, approval, audit and idempotency, after Owner approval.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn btn--primary" data-action="close-layer">Got it</button></div>`);
  });
}

/** Tiny grouped bar chart (two series) with an accessible data table. */
let gid = 0;
export function groupedBars({ labels, series, unit = '', title }) {
  const id = `gb-${++gid}`;
  const w = 640, h = 220, pad = { t: 12, r: 8, b: 28, l: 44 };
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.1;
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const gw = iw / labels.length, bw = (gw * 0.7) / series.length;
  const y = (v) => pad.t + ih - (v / max) * ih;
  const colors = ['#bd7586', '#b58a55', '#8eaa9c'];
  return `<figure class="chart" aria-labelledby="${id}-cap">
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${id}-cap">
      <line class="chart__grid" x1="${pad.l}" x2="${w - pad.r}" y1="${y(0)}" y2="${y(0)}"/>
      ${labels.map((l, i) => series.map((s, j) => { const v = s.values[i]; const x = pad.l + gw * i + gw * 0.15 + bw * j; return `<rect x="${x}" y="${y(v)}" width="${bw - 2}" height="${Math.max(1, y(0) - y(v))}" rx="4" fill="${colors[j]}" ${s.dashed ? 'fill-opacity=".45" stroke="' + colors[j] + '" stroke-dasharray="3 2"' : ''}><title>${esc(s.name)} ${esc(l)}: ${v}${esc(unit)}</title></rect>`; }).join('') + `<text class="chart__axis" x="${pad.l + gw * i + gw / 2}" y="${h - 8}" text-anchor="middle">${esc(l)}</text>`).join('')}
    </svg>
    <figcaption id="${id}-cap" class="caption">${esc(title)}</figcaption>
    <div class="legend">${series.map((s, j) => `<span><i style="background:${colors[j]}"></i>${esc(s.name)}</span>`).join('')}</div>
    <div class="visually-hidden"><table><caption>${esc(title)}</caption><thead><tr><th>Period</th>${series.map((s) => `<th>${esc(s.name)}${unit ? ` (${esc(unit.trim())})` : ''}</th>`).join('')}</tr></thead>
      <tbody>${labels.map((l, i) => `<tr><td>${esc(l)}</td>${series.map((s) => `<td>${s.values[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  </figure>`;
}

/** Donut with legend and text equivalent; shares in percent. */
export function donut(items, title) {
  const colors = ['#bd7586', '#d8ad75', '#8eaa9c', '#d7b4cf', '#b58a55'];
  let acc = 0;
  const stops = items.map((it, i) => { const s = `${colors[i % 5]} ${acc}% ${(acc += it.share)}%`; return s; }).join(',');
  return `<figure class="b4-donut-wrap"><div class="b4-donut" style="background:conic-gradient(${stops})" role="img" aria-label="${esc(title)}: ${items.map((i) => `${i.label} ${i.share}%`).join(', ')}"><span>SCENARIO</span></div>
    <ul class="list">${items.map((it, i) => `<li class="list__row"><span class="row" style="gap:8px;flex-wrap:nowrap"><i class="b4-swatch" style="background:${colors[i % 5]}"></i>${esc(it.label)}</span><strong>${it.share}%</strong></li>`).join('')}</ul>
    <figcaption class="caption">${esc(title)}</figcaption></figure>`;
}

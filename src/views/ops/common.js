/**
 * Shared page scaffolding for Batch 2 Operations screens (F03–F05).
 * Mirrors Batch 1 pageHead/pageFooter so headers, action placement and focus handling stay identical.
 */
import { esc } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { askAiButton, demoButton, demoPill, emptyState } from '../../ui/components.js';
import { opsButton } from '../../ui/ops.js';
import { money, pct } from '../../data/format.js';

/**
 * Standard header: one primary action per screen (NV-JE-OS-B2-001), optional secondary actions, AI Copilot.
 * primary/secondary: { label, key, icon } handled by the view via data-ops, or { demo: 'Title' } for not-yet-live controls.
 */
export function opsHead({ portal, module, feature, description, primary, secondary = [], aiPrompt }) {
  const btn = (b, variant) => (b.demo ? demoButton(b.label, { icon: b.icon, variant, action: b.demo }) : opsButton(b.label, b.key, { icon: b.icon, variant }));
  return `<header class="page-head">
    <div>
      <div class="row" style="gap:8px"><span class="eyebrow">${esc(portal.name)} / ${esc(feature)}</span>${demoPill('DEMO DATA · BATCH 2')}</div>
      <h1 id="page-title" tabindex="-1">${esc(module.name)}</h1>
      <p>${esc(description)}</p>
    </div>
    <div class="row">
      ${secondary.map((b) => btn(b, 'secondary')).join('')}
      ${askAiButton(aiPrompt ?? `Help me with ${module.name}`, 'AI Copilot')}
      ${primary ? btn(primary, 'primary') : ''}
    </div>
  </header>`;
}

export const opsFooter = () => `<footer class="page-footer"><span>ESSENCE OS · Batch 2 (F03–F05) · UI-only prototype</span><span>No backend, AI model or ledger connected · Simulated dataset · Owner review draft</span></footer>`;

export const moneyOrDash = (n) => (n == null || n === '' || Number.isNaN(n) ? '—' : money(n));
export const pct1 = (r) => `${(r * 100).toFixed(1)}%`;
export { money, pct };

/** Product label cell: name + SKU underneath. */
export const productCell = (name, sku) => `<span class="list__title">${esc(name)}</span><br><span class="list__meta">${esc(sku)}</span>`;

/** Stock meter cell. */
export function meter(value, max, low) {
  const w = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  return `<span class="meter${low ? ' meter--low' : ''}"><span class="meter__bar" aria-hidden="true"><span style="width:${w}%"></span></span><span>${esc(value)}</span></span>`;
}

/* ---------------- Filterable table with HTML cells ---------------- */
let uid = 0;
/**
 * columns: [{ key, label, num?, render?(row) → html }]. First column renders as a row header.
 * filters: [{ key, label, options: [value…], get?(row) }]. search(row) → text.
 */
export function opsTable({ caption, columns, rows, filters = [], search, empty = 'Try a different search or clear the filters. This list only contains demo data.', toolbarExtra = '' }) {
  const id = `ot-${++uid}`;
  const cell = (c, r) => (c.render ? c.render(r) : esc(r[c.key]));
  const tableHtml = (list) => (list.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(caption)}">
    <table class="table"><caption>${esc(caption)}</caption>
      <thead><tr>${columns.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${list.map((r) => `<tr>${columns.map((c, i) => (i === 0 ? `<th scope="row">${cell(c, r)}</th>` : `<td${c.num ? ' class="num"' : ''}>${cell(c, r)}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>` : emptyState('No matching records', empty));
  const text = search ?? ((r) => columns.map((c) => (typeof r[c.key] === 'object' ? '' : r[c.key])).join(' '));
  return {
    render: () => `<div class="toolbar" role="search" aria-label="Filter ${esc(caption)}">
        <div class="input-icon">${icon('search')}<label class="visually-hidden" for="${id}-q">Search ${esc(caption)}</label>
          <input id="${id}-q" class="input" type="search" placeholder="Search this list…" autocomplete="off"></div>
        ${filters.map((f, i) => `<label class="visually-hidden" for="${id}-f${i}">${esc(f.label)}</label><select id="${id}-f${i}" class="select" data-filter="${i}"><option value="">${esc(f.label)}: all</option>${f.options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`).join('')}
        ${toolbarExtra}
        <span class="caption" id="${id}-count" aria-live="polite">${rows.length} records</span>
      </div>
      <div id="${id}-body">${tableHtml(rows)}</div>`,
    mount(root) {
      const q = root.querySelector(`#${id}-q`);
      const out = root.querySelector(`#${id}-body`);
      const count = root.querySelector(`#${id}-count`);
      const sels = [...root.querySelectorAll(`select[id^="${id}-f"]`)];
      if (!q || !out) return;
      const apply = () => {
        const term = q.value.trim().toLowerCase();
        const list = rows.filter((r) => (!term || String(text(r)).toLowerCase().includes(term))
          && sels.every((s) => { const f = filters[Number(s.dataset.filter)]; return !s.value || String(f.get ? f.get(r) : r[f.key]) === s.value; }));
        out.innerHTML = tableHtml(list);
        count.textContent = `${list.length} of ${rows.length} records`;
      };
      q.addEventListener('input', apply);
      sels.forEach((s) => s.addEventListener('change', apply));
    },
  };
}

/** Compact stat tile used inside cards. */
export const stat = (label, value, tone) => `<div class="stat"><div class="stat__label">${esc(label)}</div><div class="stat__value${tone ? ` stat__value--${tone}` : ''}">${esc(value)}</div></div>`;

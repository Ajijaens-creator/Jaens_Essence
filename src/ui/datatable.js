import { esc } from './dom.js';
import { icon } from './icons.js';
import { emptyState, table } from './components.js';

/**
 * Filterable demo table. Render with `render()`, then call `mount(root)` once it is in the DOM.
 * Filtering is local only (search text + status).
 */
let uid = 0;
export function filterableTable({ columns, rows, caption, statusKey = 'status' }) {
  const id = `dt-${++uid}`;
  const statuses = [...new Set(rows.map((r) => r[statusKey]?.label).filter(Boolean))];
  const text = (r) => columns.map((c) => (typeof r[c.key] === 'object' ? r[c.key]?.label : r[c.key])).join(' ').toLowerCase();

  const body = (list) => (list.length ? table({ columns, rows: list, caption }) : emptyState('No matching records', 'Try a different search or clear the status filter. This list only contains demo data.'));

  return {
    render: () => `<div class="toolbar" role="search" aria-label="Filter ${esc(caption)}">
        <div class="input-icon">${icon('search')}<label class="visually-hidden" for="${id}-q">Search ${esc(caption)}</label>
          <input id="${id}-q" class="input" type="search" placeholder="Search this list…" autocomplete="off"></div>
        ${statuses.length > 1 ? `<label class="visually-hidden" for="${id}-s">Status</label><select id="${id}-s" class="select" style="width:auto;min-width:170px">
          <option value="">All statuses</option>${statuses.map((s) => `<option>${esc(s)}</option>`).join('')}</select>` : ''}
        <span class="caption" id="${id}-count" aria-live="polite">${rows.length} records</span>
      </div>
      <div id="${id}-body">${body(rows)}</div>`,
    mount(root) {
      const q = root.querySelector(`#${id}-q`);
      const s = root.querySelector(`#${id}-s`);
      const out = root.querySelector(`#${id}-body`);
      const count = root.querySelector(`#${id}-count`);
      if (!q || !out) return;
      const apply = () => {
        const term = q.value.trim().toLowerCase();
        const st = s?.value ?? '';
        const list = rows.filter((r) => (!term || text(r).includes(term)) && (!st || r[statusKey]?.label === st));
        out.innerHTML = body(list);
        count.textContent = `${list.length} of ${rows.length} records`;
      };
      q.addEventListener('input', apply);
      s?.addEventListener('change', apply);
    },
  };
}

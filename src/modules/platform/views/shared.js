// Batch 5 shared view helpers. Reuses the Batch 4 workspace UI kit (head, KPI contract, tables, overlays).
import { hrefFor } from '../../../app/router.js';
import { esc, icon, pill, wireLocked } from '../../intelligence/views/ui.js';

export * from '../../intelligence/views/ui.js';

export const B5 = 'Batch 5';

export const footer = () => `<footer class="page-footer"><span>ESSENCE OS · Batch 5 (F14–F15) · UI-only prototype</span><span>All connectors disconnected · No secrets, deployments or live AI · Owner review draft</span></footer>`;

export const guard = (text) => `<div class="demo-banner b4-guard" role="note">${icon('lock')}<div><strong>UI only · DEMO data.</strong> ${esc(text)}</div></div>`;

/** Wrap a page: header + body + footer, wiring locked buttons with the Batch 5 label. */
export const page = (head, ctx, opts, body, mount) => ({
  html: `${head(ctx, opts)}${body}${footer()}`,
  mount: (root) => { wireLocked(root, { label: B5 }); mount?.(root); },
});

export const tiles = (ctx) => `<div class="grid grid--3 b4-tiles">${ctx.module.pages.slice(1).map((pg) => `<a class="tile" href="${hrefFor(ctx.portal.id, ctx.module.id, pg.id)}"><span class="tile__icon">${icon(pg.icon)}</span><strong>${esc(pg.name)}</strong><span class="tile__more">Open →</span></a>`).join('')}</div>`;

export const tonePill = ([label, tone, title]) => title ? `<span class="pill pill--${tone}" title="${esc(title)}">${esc(label)}</span>` : pill(label, tone);

/** Definition list from [term, html][] (values must already be escaped). */
export const dl = (pairs) => `<dl class="b4-dl">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

export const bullets = (items) => `<ul class="b5-bullets">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

import { esc } from './dom.js';
import { icon } from './icons.js';

export const pill = (label, tone = 'neutral') => `<span class="pill pill--${tone}">${esc(label)}</span>`;
export const demoPill = (label = 'DEMO') => `<span class="pill pill--demo">${esc(label)}</span>`;

export const demoBanner = (text = 'All figures on this screen are simulated sample data. Nothing is saved, sent or charged.') =>
  `<div class="demo-banner" role="note">${icon('info')}<div><strong>Demo data.</strong> ${esc(text)}</div></div>`;

export const metricCard = ({ label, value, note, demo = true }) => `<article class="card metric">
    <div class="metric__label"><span>${esc(label)}</span>${demo ? demoPill() : ''}</div>
    <div class="metric__value">${esc(value)}</div>
    ${note ? `<div class="metric__note">${esc(note)}</div>` : ''}
  </article>`;

/** A control that exists but is intentionally not live in Batch 1: explains itself when used. */
export const demoButton = (label, { icon: ic, variant = 'secondary', action, size } = {}) =>
  `<button type="button" class="btn btn--${variant}${size ? ` btn--${size}` : ''}" data-action="demo" data-demo="${esc(action ?? label)}">${ic ? icon(ic) : ''}<span>${esc(label)}</span></button>`;

export const askAiButton = (prompt, label = 'Ask ESSENCE AI', variant = 'secondary') =>
  `<button type="button" class="btn btn--${variant}" data-action="open-ai"${prompt ? ` data-prompt="${esc(prompt)}"` : ''}>${icon('sparkles')}<span>${esc(label)}</span></button>`;

export const emptyState = (title, text) => `<div class="empty">${icon('inbox')}<h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;

export function cell(value) {
  if (value && typeof value === 'object' && 'label' in value) return pill(value.label, value.tone);
  return esc(value);
}

export function table({ columns, rows, caption, id }) {
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(caption)}">
    <table class="table"${id ? ` id="${id}"` : ''}>
      <caption>${esc(caption)}</caption>
      <thead><tr>${columns.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${columns.map((c, i) => {
        const tag = i === 0 ? 'th scope="row"' : 'td';
        const close = i === 0 ? 'th' : 'td';
        return `<${tag}${c.num ? ' class="num"' : ''}>${i === 0 ? `<strong>${cell(r[c.key])}</strong>` : cell(r[c.key])}</${close}>`;
      }).join('')}</tr>`).join('')}</tbody>
    </table>
  </div>`;
}

export const pageFooter = () => `<footer class="page-footer"><span>ESSENCE OS · Batch 1 (F00–F02) · UI-only prototype</span><span>No backend connected · Simulated dataset · Owner review draft</span></footer>`;

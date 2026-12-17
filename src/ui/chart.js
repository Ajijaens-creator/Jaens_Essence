import { esc } from './dom.js';

/**
 * Accessible SVG bar chart with the ESSENCE rose gradient.
 * Always pairs with a visually-hidden data table so screen readers get the numbers.
 */
let uid = 0;
export function barChart({ labels, values, unit = '', title, height = 220, highlightLast = false }) {
  const id = `chart-${++uid}`;
  const w = 640;
  const pad = { t: 16, r: 8, b: 28, l: 44 };
  const max = Math.max(...values) * 1.1;
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const bw = (iw / values.length) * 0.62;
  const x = (i) => pad.l + (iw / values.length) * (i + 0.5) - bw / 2;
  const y = (v) => pad.t + ih - (v / top) * ih;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  return `<figure class="chart" aria-labelledby="${id}-cap">
    <svg viewBox="0 0 ${w} ${height}" role="img" aria-labelledby="${id}-cap ${id}-desc">
      <desc id="${id}-desc">Bar chart. ${labels.map((l, i) => `${esc(l)}: ${values[i]}${esc(unit)}`).join(', ')}.</desc>
      <defs>
        <linearGradient id="${id}-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bd7586"/><stop offset="1" stop-color="#f2d4da"/></linearGradient>
        <linearGradient id="${id}-g2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#b58a55"/><stop offset="1" stop-color="#f1dfc6"/></linearGradient>
      </defs>
      ${ticks.map((t) => `<line class="chart__grid" x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text class="chart__axis" x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      ${values.map((v, i) => `<rect class="chart__bar" x="${x(i)}" y="${y(v)}" width="${bw}" height="${Math.max(1, pad.t + ih - y(v))}" rx="5" fill="url(#${id}-${highlightLast && i === values.length - 1 ? 'g2' : 'g'})"><title>${esc(labels[i])}: ${v}${esc(unit)}</title></rect>
        <text class="chart__axis" x="${x(i) + bw / 2}" y="${height - 8}" text-anchor="middle">${esc(labels[i])}</text>`).join('')}
    </svg>
    <figcaption id="${id}-cap" class="visually-hidden">${esc(title)}</figcaption>
    <div class="visually-hidden"><table><caption>${esc(title)}</caption><thead><tr><th>Label</th><th>Value${unit ? ` (${esc(unit.trim())})` : ''}</th></tr></thead>
      <tbody>${labels.map((l, i) => `<tr><td>${esc(l)}</td><td>${values[i]}</td></tr>`).join('')}</tbody></table></div>
  </figure>`;
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

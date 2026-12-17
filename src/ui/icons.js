/**
 * Delicate line icons authored for this prototype (24×24, 1.5 stroke, currentColor).
 * Placeholder set — replace with an Owner-approved, licensed icon library before production (NV-JE-OS-B1-001).
 */
const P = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>',
  trend: '<path d="M3.5 17l5.5-5.5 4 4L20.5 8"/><path d="M15 8h5.5v5.5"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 5.2a3.3 3.3 0 010 6.6"/><path d="M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  ledger: '<path d="M6 3.5h11a1.5 1.5 0 011.5 1.5v14A1.5 1.5 0 0117 20.5H6z"/><path d="M6 3.5v17"/><path d="M9.5 8h6M9.5 11.5h6M9.5 15h4"/>',
  file: '<path d="M14 3.5H7A1.5 1.5 0 005.5 5v14A1.5 1.5 0 007 20.5h10a1.5 1.5 0 001.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="M9 13h6M9 16.5h4"/>',
  tag: '<path d="M3.5 12.2V4.9c0-.8.6-1.4 1.4-1.4h7.3l8.3 8.3a1.4 1.4 0 010 2L14 20.3a1.4 1.4 0 01-2 0z"/><circle cx="8" cy="8" r="1.4"/>',
  layers: '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8z"/><path d="M3.5 12L12 16.5l8.5-4.5"/><path d="M3.5 16L12 20.5l8.5-4.5"/>',
  warehouse: '<path d="M3 20.5V9l9-5.5L21 9v11.5"/><path d="M7 20.5v-7h10v7"/><path d="M7 16.5h10"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3.8c0-.7.6-1.3 1.3-1.3h3.4c.7 0 1.3.6 1.3 1.3v.7"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  package: '<path d="M12 3l8 4.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3l8 4.4 8-4.4"/><path d="M12 11.7V21"/><path d="M8 5.2l8 4.3"/>',
  truck: '<path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3.2v3.3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  cart: '<path d="M3 4h2.2l2.2 11h10.8l2-7.5H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7a4.3 4.3 0 017.5 2.8C19.5 15.4 12 20 12 20z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3.1-3.1a4 4 0 00-5.7-5.7L11.6 6.7"/><path d="M14 10a4 4 0 00-5.7 0l-3.1 3.1a4 4 0 005.7 5.7l1.5-1.5"/>',
  wallet: '<path d="M4 7.5h14.5A1.5 1.5 0 0120 9v9.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5z"/><path d="M4 7.5L15 4v3.5"/><path d="M16 13.8h.01"/>',
  receipt: '<path d="M6 3.5h12v17l-2.5-1.6-2 1.6-1.5-1.6-1.5 1.6-2-1.6L6 20.5z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
  store: '<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5L5 4h14l2 5.5c0 1.4-1.1 2.5-2.5 2.5S16 10.9 16 9.5c0 1.4-1.1 2.5-2.5 2.5h-3C9.1 12 8 10.9 8 9.5 8 10.9 6.9 12 5.5 12S3 10.9 3 9.5z"/><path d="M9.5 20v-4.5h5V20"/>',
  register: '<rect x="4" y="11" width="16" height="9.5" rx="1.5"/><path d="M7 11V5h10v6"/><path d="M9.5 8h5"/><path d="M8 15h.01M12 15h.01M16 15h.01"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8"/><path d="M12 8.5v12"/><path d="M12 8.5C10 4 6.5 5 7.5 7.2c.5 1 2.4 1.3 4.5 1.3zM12 8.5c2-4.5 5.5-3.5 4.5-1.3-.5 1-2.4 1.3-4.5 1.3z"/>',
  crown: '<path d="M4 17.5l-1-9.5 5 4 4-6.5 4 6.5 5-4-1 9.5z"/><path d="M4.5 20.5h15"/>',
  box: '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4"/><path d="M12 11.5v9"/>',
  building: '<path d="M4.5 20.5V5A1.5 1.5 0 016 3.5h7A1.5 1.5 0 0114.5 5v15.5"/><path d="M14.5 9.5H18a1.5 1.5 0 011.5 1.5v9.5"/><path d="M3 20.5h18"/><path d="M8 7.5h3M8 11h3M8 14.5h3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 004 0"/>',
  sparkles: '<path d="M10 3.5l1.6 4.4L16 9.5l-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6z"/><path d="M17.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5"/>',
  shield: '<path d="M12 3.5l7.5 3v5.3c0 4.4-3.2 7.6-7.5 8.7-4.3-1.1-7.5-4.3-7.5-8.7V6.5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 5.5h16l-6.2 7.3v5.7l-3.6 1.5v-7.2z"/>',
  download: '<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.8h.01"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  send: '<path d="M4 12L20 4l-5 16-3.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  upload: '<path d="M12 20V9"/><path d="M7.5 13.5L12 9l4.5 4.5"/><path d="M4.5 4.5h15"/>',
  scale: '<path d="M12 4v16.5"/><path d="M7 20.5h10"/><path d="M4.5 7.5h15"/><path d="M6.5 7.5L3.5 14a3 3 0 006 0zM17.5 7.5l-3 6.5a3 3 0 006 0z"/>',
  star: '<path d="M12 3.8l2.5 5.3 5.7.7-4.2 3.9 1.1 5.7L12 16.6l-5.1 2.8L8 13.7 3.8 9.8l5.7-.7z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17"/><path d="M8 3v4M16 3v4"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  inbox: '<path d="M3.5 13l2.7-7.5h11.6l2.7 7.5v6a1.5 1.5 0 01-1.5 1.5h-14A1.5 1.5 0 013.5 19z"/><path d="M3.5 13h5l1.5 2.5h4L15.5 13h5"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10 6.5 10.5 3.5 12 3.5s2 3 0 6.3zM12 14.2c2 3.3 1.5 6.3 0 6.3s-2-3 0-6.3zM9.8 12C6.5 14 3.5 13.5 3.5 12s3-2 6.3 0zM14.2 12c3.3-2 6.3-1.5 6.3 0s-3 2-6.3 0z"/>',
};

export function icon(name, { label, size } = {}) {
  const body = P[name] ?? P.sparkles;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  const dim = size ? ` width="${size}" height="${size}"` : '';
  return `<svg viewBox="0 0 24 24"${dim} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${body}</svg>`;
}

export const ICON_NAMES = Object.keys(P);

/** Decorative floral line-art for portal heroes (original artwork, no emblem/logo). */
export const heroArt = `<svg class="hero__art" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
  <circle cx="100" cy="100" r="92" stroke-opacity=".35"/>
  <circle cx="100" cy="100" r="70" stroke-opacity=".25" stroke-dasharray="2 6"/>
  ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 100 100)" d="M100 100c-14-22-12-48 0-60 12 12 14 38 0 60z" stroke-opacity=".8"/>`).join('')}
  ${[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((a) => `<path transform="rotate(${a} 100 100)" d="M100 100c-8-14-7-30 0-38 7 8 8 24 0 38z" stroke-opacity=".5"/>`).join('')}
  <circle cx="100" cy="100" r="8" fill="currentColor" fill-opacity=".15"/>
</svg>`;

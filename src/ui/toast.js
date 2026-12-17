import { icon } from './icons.js';
import { esc } from './dom.js';

export function toast(message, { timeout = 3800 } = {}) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon('info')}<span>${esc(message)}</span>`;
  region.append(el);
  setTimeout(() => el.remove(), timeout);
}

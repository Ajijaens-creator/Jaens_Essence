import { focusables, trapFocus } from './dom.js';

/**
 * Minimal accessible layer stack for dialogs, drawers and the mobile sidebar.
 * - Moves focus into the layer and restores it to the opener on close
 * - Traps Tab focus; Escape closes the top-most layer
 * - Marks the rest of the page `inert` while open
 */
const stack = [];

export function openLayer(el, { initialFocus, inertEls = [], onClose } = {}) {
  if (stack.some((l) => l.el === el)) return;
  const opener = document.activeElement;
  el.hidden = false;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  const release = trapFocus(el);
  inertEls.forEach((n) => n && (n.inert = true));
  stack.push({ el, opener, release, inertEls, onClose });
  document.body.classList.add('no-scroll');
  const target = typeof initialFocus === 'function' ? initialFocus() : initialFocus;
  requestAnimationFrame(() => (target ?? focusables(el)[0] ?? el).focus({ preventScroll: true }));
}

export function closeLayer(el, { restoreFocus = true } = {}) {
  const i = stack.findIndex((l) => l.el === el);
  if (i === -1) return;
  const [layer] = stack.splice(i, 1);
  layer.release();
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
  if (el.dataset.hideOnClose !== 'false') el.hidden = true;
  layer.inertEls.forEach((n) => {
    if (n && !stack.some((l) => l.inertEls.includes(n))) n.inert = false;
  });
  if (!stack.length) document.body.classList.remove('no-scroll');
  layer.onClose?.();
  if (restoreFocus && layer.opener?.isConnected) layer.opener.focus({ preventScroll: true });
}

export const closeTop = () => stack.length && closeLayer(stack[stack.length - 1].el);
export const isOpen = (el) => stack.some((l) => l.el === el);
export const closeAll = (opts) => [...stack].reverse().forEach((l) => closeLayer(l.el, opts));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stack.length) { e.preventDefault(); closeTop(); }
});

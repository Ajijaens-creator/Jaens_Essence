import { $ } from './dom.js';
import { closeLayer, isOpen, openLayer } from './layers.js';

/**
 * Reuses the shell's single #dialog element for rich, view-owned dialogs (forms, reviews, confirmations).
 * The default "Got it" footer is hidden while a rich dialog is open, and restored on close so the
 * Batch 1 demo dialog keeps working unchanged. Content is rendered by the caller; `onMount(body)`
 * wires events. Calling it while the dialog is open swaps the content in place (multi-step flows).
 */
export function openDialog({ title, body, wide = false, onMount, initialFocus }) {
  const el = $('#dialog');
  const box = $('.dialog', el);
  const foot = $('.dialog__foot', el);
  const bodyEl = $('#dialog-body');
  $('#dialog-title').textContent = title;
  bodyEl.innerHTML = body;
  foot.hidden = true;
  box.classList.toggle('dialog--wide', wide);
  if (isOpen(el)) {
    onMount?.(bodyEl);
    requestAnimationFrame(() => (initialFocus ? $(initialFocus, bodyEl) : $('#dialog-title'))?.focus?.({ preventScroll: true }));
    return bodyEl;
  }
  $('#dialog-title').tabIndex = -1;
  openLayer(el, {
    inertEls: [$('#shell')],
    initialFocus: () => (initialFocus ? $(initialFocus, bodyEl) : null),
    onClose: () => { foot.hidden = false; box.classList.remove('dialog--wide'); bodyEl.innerHTML = ''; },
  });
  onMount?.(bodyEl);
  return bodyEl;
}

export const closeDialog = () => closeLayer($('#dialog'));

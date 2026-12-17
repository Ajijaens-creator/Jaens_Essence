/** Shared Batch 3 UI pieces: order timeline, quantity stepper, product picker and order summary. */
import { PRODUCTS, findProduct } from '../../data/catalog.js';
import { money, pct } from '../../data/format.js';
import { esc } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { demoPill, pill } from '../../ui/components.js';
import { STATE_LABEL, timelineFor, unitPriceFor, isCommissionTier, MAX_QTY } from './logic.js';

export const STATE_TONE = { draft: 'neutral', submitted: 'warn', confirmed: 'gold', paid: 'gold', allocated: 'gold', packed: 'gold', shipped: 'gold', delivered: 'success', returned: 'warn', refunded: 'warn', cancelled: 'neutral' };
export const statePill = (s) => pill(STATE_LABEL[s] ?? s, STATE_TONE[s] ?? 'neutral');
export const stateCell = (s) => ({ label: STATE_LABEL[s] ?? s, tone: STATE_TONE[s] ?? 'neutral' });

export const linesLabel = (lines) => lines.map((l) => `${findProduct(l.sku)?.name ?? l.sku} × ${l.qty}`).join(', ');
export const linesRetail = (lines) => lines.reduce((a, l) => a + (findProduct(l.sku)?.price ?? 0) * l.qty, 0);

/** Order status timeline (UI only). */
export function timeline(state, { compact = false } = {}) {
  const steps = timelineFor(state);
  return `<ol class="b3-timeline${compact ? ' b3-timeline--compact' : ''}" aria-label="Order status: ${esc(STATE_LABEL[state])}">
    ${steps.map((s) => `<li class="b3-timeline__step is-${s.status}"${s.status === 'current' ? ' aria-current="step"' : ''}>
      <span class="b3-timeline__dot" aria-hidden="true">${s.status === 'done' ? icon('check', { size: 12 }) : ''}</span>
      <span class="b3-timeline__label">${esc(STATE_LABEL[s.state])}<span class="visually-hidden"> — ${s.status === 'done' ? 'completed' : s.status === 'current' ? 'current' : s.status === 'skipped' ? 'not reached' : 'upcoming'}</span></span>
    </li>`).join('')}
  </ol>`;
}

export function qtyStepper(id, value, label) {
  return `<div class="b3-qty" role="group" aria-label="Quantity for ${esc(label)}">
    <button type="button" class="b3-qty__btn" data-qty-step="-1" data-qty-for="${esc(id)}" aria-label="Decrease ${esc(label)}">−</button>
    <input class="b3-qty__input" type="number" inputmode="numeric" min="0" max="${MAX_QTY}" value="${Number(value) || 0}" data-qty-input="${esc(id)}" aria-label="${esc(label)} quantity">
    <button type="button" class="b3-qty__btn" data-qty-step="1" data-qty-for="${esc(id)}" aria-label="Increase ${esc(label)}">+</button>
  </div>`;
}

/**
 * Product cards with tier-aware price and sellable stock.
 * @param {{tier?:object, cart:Record<string,number>, sellable?:Record<string,number>, filter?:string, type?:string}} o
 */
export function productGrid({ tier = null, cart, sellable, filter = '', type = '' }) {
  const term = filter.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => (!type || p.type === type) && (!term || `${p.name} ${p.sku} ${p.size}`.toLowerCase().includes(term)));
  if (!list.length) return `<div class="empty">${icon('inbox')}<h3>No products match</h3><p>Try “ritual”, “mist” or a SKU code. Only the nine demo SKUs are searchable.</p></div>`;
  return `<ul class="b3-products">${list.map((p) => {
    const unit = unitPriceFor(p.price, tier);
    const stock = sellable?.[p.sku];
    const low = stock !== undefined && stock <= 5;
    return `<li class="b3-product${cart[p.sku] ? ' is-selected' : ''}">
      <div class="b3-product__art" aria-hidden="true">${icon(p.type === 'bundle' ? 'gift' : 'flower')}</div>
      <div class="b3-product__body">
        <div class="b3-product__name">${esc(p.name)}</div>
        <div class="caption">${esc(p.size)} · ${esc(p.sku)}</div>
        <div class="b3-product__price">${tier && !isCommissionTier(tier) ? `<s class="caption">${money(p.price)}</s> ` : ''}<strong>${money(unit)}</strong></div>
        ${tier && isCommissionTier(tier) ? `<div class="caption">Commission ${money(Math.round(p.price * tier.rate))} / unit</div>` : ''}
        ${stock !== undefined ? `<div class="caption ${low ? 'b3-warn' : ''}">${p.type === 'bundle' ? 'Buildable from components' : 'On hand'}: ${stock}${low ? ' · low' : ''}</div>` : ''}
      </div>
      ${qtyStepper(p.sku, cart[p.sku] ?? 0, p.name)}
    </li>`;
  }).join('')}</ul>`;
}

/** Wire steppers inside `root`; calls onChange(sku, qty). */
export function bindSteppers(root, onChange) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qty-step]');
    if (!b) return;
    const input = root.querySelector(`[data-qty-input="${CSS.escape(b.dataset.qtyFor)}"]`);
    const next = Math.max(0, Math.min(MAX_QTY, (Number(input?.value) || 0) + Number(b.dataset.qtyStep)));
    onChange(b.dataset.qtyFor, next);
  });
  root.addEventListener('change', (e) => {
    const input = e.target.closest('[data-qty-input]');
    if (!input) return;
    const n = Math.floor(Number(input.value));
    onChange(input.dataset.qtyInput, Number.isFinite(n) ? Math.max(0, Math.min(MAX_QTY, n)) : 0);
  });
}

export const cartLines = (cart) => Object.entries(cart).filter(([, q]) => q > 0).map(([sku, qty]) => ({ sku, qty }));

/** Summary rows for a draft (from logic.draftOrder). */
export function summaryRows(d, tier) {
  const rows = [];
  rows.push(['Retail reference', money(d.retailTotal)]);
  if (d.channel === 'wholesale') rows.push([`Wholesale discount (${pct(tier.rate)})`, `− ${money(d.wholesaleDiscount)}`]);
  if (d.promoAmount) rows.push([`Promotion (${pct(d.promoRate)})`, `− ${money(d.promoAmount)}`]);
  rows.push([d.channel === 'wholesale' ? 'Invoice total (prepaid)' : 'Customer pays', money(d.total)]);
  if (d.channel === 'dropship') rows.push([`Your commission (${pct(tier.rate)}) · accrues, not paid`, money(d.commissionAccrued)]);
  return rows;
}

export function summaryCard(d, tier, { title = 'Draft summary', note } = {}) {
  if (!d.items.length) return `<div class="b3-summary b3-summary--empty"><div class="row row--between"><strong>${esc(title)}</strong>${demoPill()}</div><p class="small">Add products with the + buttons. Totals update instantly; nothing is saved.</p></div>`;
  return `<div class="b3-summary" aria-live="polite">
    <div class="row row--between"><strong>${esc(title)}</strong>${demoPill()}</div>
    <ul class="b3-summary__items">${d.items.map((i) => `<li><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.lineTotal)}</span></li>`).join('')}</ul>
    <dl class="b3-summary__totals">${summaryRows(d, tier).map(([k, v], idx, arr) => `<div class="${idx === arr.length - 1 || /pays|Invoice/.test(k) ? 'is-total' : ''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${note ? `<p class="caption">${esc(note)}</p>` : ''}
  </div>`;
}

/** A small explanatory dialog reusing the shell dialog element. */
export function openInfo(title, bodyHtml) {
  const dlg = document.getElementById('dialog');
  if (!dlg) return;
  document.getElementById('dialog-title').textContent = title;
  document.getElementById('dialog-body').innerHTML = bodyHtml;
  // Lazy import keeps this module loadable outside the browser (unit tests).
  import('../../ui/layers.js').then(({ openLayer }) => openLayer(dlg, { inertEls: [document.getElementById('shell')], initialFocus: () => dlg.querySelector('.dialog__foot .btn') }));
}

/** Approval card used for sensitive actions (refund, payout, price override). Approve stays disabled. */
export function approvalCard(title, rows, note) {
  return `<div class="approval"><div class="eyebrow" style="margin-bottom:6px">${esc(title)}</div>
    ${rows.map(([k, v]) => `<div class="approval__row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
    <p class="caption" style="margin:8px 0">${esc(note)}</p>
    <div class="row"><button type="button" class="btn btn--primary btn--sm" aria-disabled="true" data-action="approve-demo">${icon('lock')}<span>Approve</span></button>
    <span class="caption">Approver: Owner / Finance (not connected)</span></div></div>`;
}

export const b3Footer = () => `<footer class="page-footer"><span>ESSENCE OS · Batch 3 (F06–F09) · UI-only preview</span><span>No order, payment, stock movement, commission or payout is created</span></footer>`;

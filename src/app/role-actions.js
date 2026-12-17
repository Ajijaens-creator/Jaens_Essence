/**
 * Draft forms and detail views opened from role screens. Everything here is a safe demo:
 * forms validate locally and then show what *would* happen. No record is saved or sent.
 */
import { PRODUCTS } from '../data/catalog.js';
import { money } from '../data/format.js';
import { ROLES, RESOURCES, ACTION_LABEL } from '../data/roles.js';
import { roleDataset } from '../data/role-demo.js';
import { esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cell, pill } from '../ui/components.js';
import { decide } from './policy.js';
import { DEMO_PROMO, quote } from './quote.js';

const ORDER_RESOURCES = ['sales', 'partner_orders', 'pos'];

export function decisionNote(d) {
  if (d.effect === 'deny') return `<div class="demo-banner demo-banner--deny" role="note">${icon('lock')}<div><strong>Not available for this role.</strong> ${esc(d.reason)}</div></div>`;
  if (d.effect === 'approval') return `<div class="demo-banner" role="note">${icon('shield')}<div><strong>Approval required.</strong> ${esc(d.reason)}</div></div>`;
  return `<div class="demo-banner" role="note">${icon('check')}<div><strong>Allowed in this preview.</strong> ${esc(d.reason)}</div></div>`;
}

const field = (id, label, control, hint = '') => `<div class="field"><label for="${id}">${esc(label)}</label>${control}<span class="field__error" id="${id}-err" hidden></span>${hint ? `<span class="caption">${esc(hint)}</span>` : ''}</div>`;

/** Draft form for a quick action / "New" button. */
export function draftHtml(role, resource, action, label) {
  const d = decide(role, resource, action);
  const head = `${decisionNote(d)}<p class="caption" style="margin:8px 0 12px">Resource: ${esc(RESOURCES[resource]?.label ?? resource)} · Action: ${esc(ACTION_LABEL[action] ?? action)} · Role: ${esc(role.name)}</p>`;
  if (d.effect === 'deny') return { html: `${head}<p class="small">The real backend would refuse this request too. Hiding the button is only a convenience, not protection.</p>`, form: false };

  let fields;
  if (ORDER_RESOURCES.includes(resource) && (action === 'create' || action === 'edit')) {
    const retail = !role.tier;
    fields = `${field('rd-sku', 'Product', `<select id="rd-sku" class="select" name="sku" required>${PRODUCTS.map((p) => `<option value="${p.sku}">${esc(p.name)} · ${esc(p.size)}</option>`).join('')}</select>`)}
      ${field('rd-qty', 'Quantity', '<input id="rd-qty" class="input" name="qty" type="number" inputmode="numeric" min="1" max="999" value="1" required>')}
      ${field('rd-promo', 'Promo code (optional)', `<input id="rd-promo" class="input" name="promo" autocomplete="off" placeholder="${retail ? DEMO_PROMO.code : 'Not combinable with partner pricing'}">`, retail ? `Try ${DEMO_PROMO.code}.` : 'Shown to demonstrate the no-stacking rule.')}
      <div class="quote" id="rd-quote" aria-live="polite"></div>`;
  } else if (resource === 'payouts') {
    fields = `${field('rd-amount', 'Amount (IDR)', '<input id="rd-amount" class="input" name="amount" type="number" inputmode="numeric" min="1" required placeholder="e.g. 500000">')}
      ${field('rd-reason', 'Reason', '<input id="rd-reason" class="input" name="reason" required placeholder="Why is this needed?">')}`;
  } else if (resource === 'users') {
    fields = `${field('rd-user', 'Account (demo)', '<input id="rd-user" class="input" name="user" required placeholder="name@demo">')}
      ${field('rd-role', 'Role template', `<select id="rd-role" class="select" name="role">${ROLES.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>`)}
      ${field('rd-reason', 'Reason', '<input id="rd-reason" class="input" name="reason" required placeholder="Business reason">')}`;
  } else {
    fields = `${field('rd-title', 'Title', `<input id="rd-title" class="input" name="title" required placeholder="${esc(label)}">`)}
      ${field('rd-notes', 'Notes (optional)', '<input id="rd-notes" class="input" name="notes" placeholder="Demo only — not saved">')}`;
  }
  return {
    html: `${head}<form class="stack" id="role-draft" data-resource="${esc(resource)}" data-act="${esc(action)}" novalidate>${fields}
      <div class="row"><button type="submit" class="btn btn--primary">${icon(d.effect === 'approval' ? 'send' : 'check')}<span>${d.effect === 'approval' ? 'Preview approval request' : 'Preview draft'}</span></button>
      <span class="caption">Nothing is saved or sent.</span></div></form>`,
    form: true,
  };
}

function renderQuote(q) {
  if (!q) return '<p class="caption">Enter a quantity between 1 and 999 to see the price preview.</p>';
  const rows = [['Retail value', money(q.retailTotal)]];
  if (q.discount) rows.push([`Partner discount (${q.tier.name})`, `− ${money(q.discount)}`]);
  if (q.promoAmount) rows.push([`Promo ${DEMO_PROMO.code}`, `− ${money(q.promoAmount)}`]);
  rows.push([q.commission ? 'Customer pays' : 'Payable', money(q.payable)]);
  if (q.commission) rows.push(['Your commission (accrues, not paid)', money(q.commission)]);
  rows.push(['Attribution', q.attribution]);
  return `<div class="approval">${rows.map(([k, v]) => `<div class="approval__row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
    ${q.warnings.map((w) => `<p class="caption quote__warn">${esc(w)}</p>`).join('')}</div>`;
}

/** Wire validation + live quote. `onDone(summaryHtml)` replaces the form. */
export function mountDraft(root, role, onDone) {
  const form = root.querySelector('#role-draft');
  if (!form) return;
  const resource = form.dataset.resource;
  const d = decide(role, resource, form.dataset.act);
  const qEl = form.querySelector('#rd-quote');
  const current = () => qEl && quote({ tierId: role.tier ?? null, sku: form.sku.value, qty: form.qty.value, promo: form.promo.value });
  const update = () => { if (qEl) qEl.innerHTML = renderQuote(current()); };
  form.addEventListener('input', update);
  update();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('input[required], input[type="number"]').forEach((inp) => {
      const err = form.querySelector(`#${inp.id}-err`);
      const v = inp.value.trim();
      let msg = '';
      if (inp.required && !v) msg = 'This field is required.';
      else if (inp.type === 'number' && v && (Number(v) < Number(inp.min || 1) || (inp.max && Number(v) > Number(inp.max)) || !Number.isInteger(Number(v)))) msg = `Enter a whole number${inp.max ? ` from ${inp.min} to ${inp.max}` : ' above 0'}.`;
      inp.setAttribute('aria-invalid', String(Boolean(msg)));
      if (msg) { inp.setAttribute('aria-describedby', err.id); err.textContent = msg; err.hidden = false; if (ok) inp.focus(); ok = false; }
      else { inp.removeAttribute('aria-describedby'); err.hidden = true; }
    });
    if (!ok) return;
    const q = current();
    onDone(`<div class="stack">
      <div class="demo-banner" role="status">${icon('check')}<div><strong>${d.effect === 'approval' ? 'Approval request preview' : 'Draft preview'} — not saved.</strong>
      ${d.effect === 'approval' ? `In the real system this would be sent to <strong>${esc(d.approver)}</strong>.` : 'In the real system this would be stored as a draft in your scope.'}</div></div>
      ${q ? renderQuote(q) : ''}
      <ul class="list"><li class="list__row"><span>Scope</span><strong>${esc(d.scope ?? '—')}</strong></li><li class="list__row"><span>Audit entry</span><strong>Would be recorded</strong></li><li class="list__row"><span>Data written</span><strong>None (demo)</strong></li></ul></div>`);
  });
}

/** Detail view for one sample row. */
export function detailHtml(role, { dataset, index, resource, seedTasks }) {
  const ds = roleDataset(dataset, { seedTasks });
  const row = ds.rows[Number(index)];
  if (!row) return '<p class="small">This sample record no longer exists.</p>';
  const acts = ['edit', 'approve', 'export'].map((a) => ({ a, d: decide(role, resource, a) }));
  return `<dl class="detail">${ds.columns.map((c) => `<div class="detail__row"><dt>${esc(c.label)}</dt><dd>${cell(row[c.key])}</dd></div>`).join('')}</dl>
    <h3 class="detail__h">What ${esc(role.name)} could do</h3>
    <ul class="list">${acts.map(({ a, d }) => `<li class="list__row"><span>${esc(ACTION_LABEL[a])}</span>${pill(d.effect === 'allow' ? 'Allowed' : d.effect === 'approval' ? `Needs ${d.approver}` : 'Not permitted', d.effect === 'allow' ? 'success' : d.effect === 'approval' ? 'warn' : 'neutral')}</li>`).join('')}</ul>
    <p class="caption" style="margin-top:12px">Synthetic record. Activity history and attachments come from the backend in a later phase.</p>`;
}

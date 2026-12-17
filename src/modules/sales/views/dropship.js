/** F09 Dropship Seller — stockless selling with referral attribution and a 15% commission wallet. DEMO, UI only. */
import { PRODUCTS, findProduct } from '../../../data/catalog.js';
import { findTier } from '../../../data/partners.js';
import { money, pct } from '../../../data/format.js';
import { esc } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { askAiButton, demoBanner, metricCard, table } from '../../../ui/components.js';
import { filterableTable } from '../../../ui/datatable.js';
import { toast } from '../../../ui/toast.js';
import { pageHead } from '../../../views/shared.js';
import { commissionStatus, draftOrder, resolveAttribution, walletSummary, STATE_LABEL } from '../logic.js';
import { DROPSHIPPER, DROPSHIP_ORDERS, PAYOUTS, REFERRAL_LINKS } from '../fixtures.js';
import { approvalCard, b3Footer, bindSteppers, cartLines, linesLabel, openInfo, productGrid, stateCell, summaryCard, timeline } from '../components.js';

const BADGE = 'DEMO · UI PREVIEW';
const DEMO_HOST = 'https://example.invalid/essence';
const tier = () => findTier('dropship');
const linkFor = (slug) => `${DEMO_HOST}/r/${encodeURIComponent(slug)}`;
const COMM_TONE = { pending: 'warn', eligible: 'gold', paid: 'success', void: 'neutral' };
const COMM_LABEL = { pending: 'Pending (not yet eligible)', eligible: 'Eligible, awaiting payout', paid: 'Paid (simulated)', void: 'Void (cancelled/returned)' };

const ledger = () => DROPSHIP_ORDERS.map((o) => ({ ...o, commission: draftOrder(o.lines, tier()).commissionAccrued }));

function shareDialog(title, url) {
  openInfo(title, `<p class="small">Demo link only. It does not open a checkout or record attribution, so do not send it to customers.</p>
    <div class="field"><label for="share-url">Referral link (demo)</label><input id="share-url" class="input" readonly value="${esc(url)}"></div>
    <div class="row"><button type="button" class="btn btn--secondary btn--sm" data-copy="${esc(url)}">${icon('link')}<span>Copy</span></button>
    <span class="caption">Your code: <strong>${esc(DROPSHIPPER.code)}</strong></span></div>`);
}
/** Copy buttons may live in the shared dialog (outside the page root), so bind once at document level. */
let copyBound = false;
function bindCopy() {
  if (copyBound) return;
  copyBound = true;
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-copy]');
    if (!b) return;
    const done = () => toast('Demo link copied. It is not a working referral link.');
    if (!navigator.clipboard) { done(); return; }
    navigator.clipboard.writeText(b.dataset.copy).then(done, () => toast('Copy is not available here; select the text instead.'));
  });
}

/* ============================ Shareable catalog ============================ */
export function shareCatalogView({ portal, module }) {
  const t = tier();
  const cards = PRODUCTS.map((p) => `<li class="b3-share">
      <div class="b3-product__art" aria-hidden="true">${icon(p.type === 'bundle' ? 'gift' : 'flower')}</div>
      <div class="b3-product__body"><div class="b3-product__name">${esc(p.name)}</div><div class="caption">${esc(p.size)}</div>
        <div class="b3-product__price"><strong>${money(p.price)}</strong> <span class="caption">customer price</span></div>
        <div class="caption">You earn ${money(Math.round(p.price * t.rate))} (${pct(t.rate)}) after delivery</div></div>
      <button type="button" class="btn btn--secondary btn--sm" data-share="${p.sku}" aria-label="Share ${esc(p.name)}">${icon('send')}<span>Share</span></button></li>`).join('');
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'A catalog you can share without holding stock. Customers pay the retail price to ESSENCE; you earn 15% commission on completed eligible sales. This is a commission, not a wholesale discount.',
      actions: `<button type="button" class="btn btn--primary" data-share="all">${icon('link')}<span>Share full catalog</span></button>${askAiButton('Write a caption for Body Mist', 'Dropship Copilot')}` })}
      ${demoBanner('Links on this page are example URLs (example.invalid) and are not functional.')}
      <section class="section card" aria-labelledby="sc"><div class="card__head"><h2 class="card__title" id="sc">Your Love Scent catalog</h2><span class="caption">9 products · no stock needed</span></div><ul class="b3-products b3-products--share">${cards}</ul></section>
      ${b3Footer()}`,
    mount(root) {
      bindCopy();
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-share]');
        if (!b) return;
        const p = findProduct(b.dataset.share);
        shareDialog(p ? `Share ${p.name}` : 'Share full catalog', linkFor(p ? `${DROPSHIPPER.code.toLowerCase()}-${p.sku.toLowerCase()}` : DROPSHIPPER.code.toLowerCase()));
      });
    },
  };
}

/* ============================ Referral links ============================ */
export function referralLinksView({ portal, module }) {
  const rows = REFERRAL_LINKS.map((l) => ({ label: l.label, target: findProduct(l.target)?.name ?? l.target, url: linkFor(l.slug), clicks: l.clicks.toLocaleString('id-ID'), orders: l.orders, conv: `${((l.orders / l.clicks) * 100).toFixed(1)}%` }));
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Create referral links and see how attribution works. Exactly one source is credited per order; your code wins over a link click. Wholesale partners buying stock never earn referral commission.',
      actions: `${askAiButton('Which link performs best?', 'Dropship Copilot')}` })}
      ${demoBanner('Click and order counts are simulated. Links are examples and do not track anything.')}
      <section class="section grid grid--4" aria-label="Referral summary">
        ${metricCard({ label: 'Your code', value: DROPSHIPPER.code, note: 'Shown at checkout' })}
        ${metricCard({ label: 'Clicks', value: REFERRAL_LINKS.reduce((a, l) => a + l.clicks, 0).toLocaleString('id-ID'), note: 'Sample, 30 days' })}
        ${metricCard({ label: 'Attributed orders', value: String(REFERRAL_LINKS.reduce((a, l) => a + l.orders, 0)), note: 'One source per order' })}
        ${metricCard({ label: 'Attribution window', value: '7 days', note: 'Proposed, pending review' })}
      </section>
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="rl"><div class="card__head"><h2 class="card__title" id="rl">Your links</h2></div>
          ${table({ caption: 'Referral links (demo)', rows, columns: [{ key: 'label', label: 'Link' }, { key: 'target', label: 'Opens' }, { key: 'url', label: 'URL (demo)' }, { key: 'clicks', label: 'Clicks', num: true }, { key: 'orders', label: 'Orders', num: true }, { key: 'conv', label: 'Conv.', num: true }] })}
          <form id="rl-form" class="b3-sim" style="margin-top:16px" novalidate>
            <div class="field"><label for="rl-label">Link name</label><input id="rl-label" class="input" maxlength="40" placeholder="e.g. Instagram story" required></div>
            <div class="field"><label for="rl-target">Opens</label><select id="rl-target" class="select"><option value="">Full catalog</option>${PRODUCTS.map((p) => `<option value="${p.sku}">${esc(p.name)}</option>`).join('')}</select></div>
            <div class="field" style="align-self:end"><button class="btn btn--primary" type="submit">${icon('link')}<span>Generate demo link</span></button></div>
          </form><div id="rl-out" aria-live="polite"></div>
        </section>
        <section class="card" aria-labelledby="at"><div class="card__head"><div><div class="eyebrow">Rule check</div><h2 class="card__title" id="at">Attribution tester</h2></div></div>
          <div class="field"><label for="at-code">Referral code typed at checkout</label><input id="at-code" class="input" placeholder="e.g. DEWI15" maxlength="20"></div>
          <div class="field"><label for="at-link">Link clicked</label><select id="at-link" class="select"><option value="">None</option><option value="RINA15">Another seller's link (RINA15)</option><option value="DEWI15">Your link (DEWI15)</option></select></div>
          <div class="field"><label for="at-buyer">Buyer</label><select id="at-buyer" class="select"><option value="">Retail customer</option><option value="agen-1">Agen 1 buying stock</option><option value="dist-utama">Distributor Utama buying stock</option></select></div>
          <div id="at-out" aria-live="polite"></div>
        </section>
      </div>
      ${b3Footer()}`,
    mount(root) {
      bindCopy();
      const out = root.querySelector('#at-out');
      const test = () => {
        const r = resolveAttribution({ referralCode: root.querySelector('#at-code').value, linkRef: root.querySelector('#at-link').value, buyerTierId: root.querySelector('#at-buyer').value || null });
        out.innerHTML = `<div class="b3-summary"><div class="row row--between"><strong>${r.source ? `Credited to ${esc(r.source)}` : 'No referral credit'}</strong><span class="pill pill--${r.source ? 'gold' : 'neutral'}">${r.via ? `via ${r.via}` : 'none'}</span></div><p class="small">${esc(r.reason)}</p></div>`;
      };
      ['#at-code', '#at-link', '#at-buyer'].forEach((s) => root.querySelector(s).addEventListener('input', test));
      test();
      root.querySelector('#rl-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const label = root.querySelector('#rl-label'); const sku = root.querySelector('#rl-target').value;
        const o = root.querySelector('#rl-out');
        if (!label.value.trim()) { label.setAttribute('aria-invalid', 'true'); o.innerHTML = `<div class="demo-banner" role="alert">${icon('info')}<div>Give the link a name so you can recognise it later.</div></div>`; label.focus(); return; }
        label.setAttribute('aria-invalid', 'false');
        const slug = `${DROPSHIPPER.code}-${label.value}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
        o.innerHTML = `<div class="b3-summary"><div class="row row--between"><strong>${esc(label.value)}</strong><span class="pill pill--demo">DEMO</span></div><p class="small">Opens ${esc(findProduct(sku)?.name ?? 'full catalog')}</p><div class="row"><code class="b3-code">${esc(linkFor(slug))}</code><button type="button" class="btn btn--secondary btn--sm" data-copy="${esc(linkFor(slug))}">Copy</button></div></div>`;
      });
    },
  };
}

/* ============================ Submit customer order ============================ */
const ds = { cart: {}, name: '', phone: '', address: '', code: DROPSHIPPER.code, stage: 'build' };

export function dropshipOrderView({ portal, module }) {
  const t = tier();
  const side = () => {
    const d = draftOrder(cartLines(ds.cart), t);
    const attr = resolveAttribution({ referralCode: ds.code });
    if (ds.stage === 'submitted') return `<div class="b3-panel"><div class="eyebrow">Demo order</div><h2 class="card__title" tabindex="-1">Submitted (simulated)</h2>${timeline('submitted')}<p class="small">ESSENCE would confirm payment, then ship from its own stock. Your commission accrues as <strong>pending</strong> and becomes eligible after delivery and the return window.</p><button type="button" class="btn btn--secondary" data-ds="new">${icon('plus')}<span>New order</span></button></div>`;
    const formOk = ds.name.trim() && /^[+0-9 -]{8,}$/.test(ds.phone) && ds.address.trim().length > 8;
    return `<div class="b3-panel"><div class="eyebrow">${ds.stage === 'review' ? 'Step 2 of 2 · review' : 'Step 1 of 2 · order details'}</div><h2 class="card__title" tabindex="-1">${ds.stage === 'review' ? 'Review order' : 'Customer & referral'}</h2>
      ${ds.stage === 'review' ? `<dl class="b3-kv"><div><dt>Customer</dt><dd>${esc(ds.name)} · ${esc(ds.phone)}</dd></div><div><dt>Ship to</dt><dd>${esc(ds.address)}</dd></div><div><dt>Attribution</dt><dd>${esc(attr.source ?? 'None')} ${attr.via ? `(via ${attr.via})` : ''}</dd></div></dl>`
      : `<form id="ds-form" class="stack" novalidate>
        <div class="field"><label for="ds-name">Customer name</label><input id="ds-name" class="input" autocomplete="off" value="${esc(ds.name)}" required></div>
        <div class="field"><label for="ds-phone">Phone</label><input id="ds-phone" class="input" inputmode="tel" value="${esc(ds.phone)}" placeholder="+62 8…" required aria-describedby="ds-phone-h"><span class="caption" id="ds-phone-h">At least 8 digits. Fictional numbers only in this demo.</span></div>
        <div class="field"><label for="ds-addr">Shipping address</label><input id="ds-addr" class="input" value="${esc(ds.address)}" required></div>
        <div class="field"><label for="ds-code">Referral code</label><input id="ds-code" class="input" value="${esc(ds.code)}" maxlength="20"><span class="caption">${esc(attr.reason)}</span></div>
      </form>`}
      ${summaryCard(d, t, { title: 'Order summary' })}
      <div class="row" style="margin-top:12px">${ds.stage === 'review' ? '<button type="button" class="btn btn--ghost" data-ds="back">Back</button><button type="button" class="btn btn--primary" data-ds="submit">' + icon('send') + '<span>Submit demo order</span></button>'
        : `<button type="button" class="btn btn--primary" data-ds="review"${d.items.length && formOk ? '' : ' disabled'}>${icon('arrow')}<span>Review</span></button>`}</div>
      ${ds.stage === 'build' && !(d.items.length && formOk) ? '<p class="caption">Add a product and complete name, phone and address to continue.</p>' : ''}</div>`;
  };
  const grid = () => productGrid({ tier: t, cart: ds.cart });
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Capture an order for your customer. ESSENCE ships from its stock and collects the retail price; your 15% commission accrues to the wallet. No order or payment is created.',
      actions: `${askAiButton('Draft an order from a WhatsApp message', 'Dropship Copilot')}` })}
      ${demoBanner('Do not enter real customer details. Nothing on this page is saved.')}
      <div class="section b3-pos">
        <section class="card" aria-labelledby="ds-p"><div class="card__head"><h2 class="card__title" id="ds-p">Products</h2><span class="caption">Customer price · your commission</span></div><div id="ds-grid">${grid()}</div></section>
        <aside class="card" id="ds-side" aria-label="Order details">${side()}</aside>
      </div>
      <section class="section card" aria-labelledby="ds-recent"><div class="card__head"><h2 class="card__title" id="ds-recent">Recent customer orders</h2><a class="btn btn--secondary btn--sm" href="#/dropship/tracking">Track orders</a></div>
        ${table({ caption: 'Recent dropship orders (demo)', rows: ledger().slice(-4).reverse().map((o) => ({ id: o.id, date: o.date, customer: o.customer, items: linesLabel(o.lines), status: stateCell(o.state) })), columns: [{ key: 'id', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' }, { key: 'items', label: 'Items' }, { key: 'status', label: 'Status' }] })}</section>
      ${b3Footer()}`,
    mount(root) {
      const g = root.querySelector('#ds-grid'); const s = root.querySelector('#ds-side');
      const redrawSide = (focusId) => { s.innerHTML = side(); if (focusId) s.querySelector(`#${focusId}`)?.focus(); };
      bindSteppers(g, (sku, q) => { ds.cart[sku] = q; if (ds.stage !== 'build') ds.stage = 'build'; g.innerHTML = grid(); redrawSide(); g.querySelector(`[data-qty-input="${CSS.escape(sku)}"]`)?.focus(); });
      s.addEventListener('change', (e) => {
        const map = { 'ds-name': 'name', 'ds-phone': 'phone', 'ds-addr': 'address', 'ds-code': 'code' };
        if (map[e.target.id]) { ds[map[e.target.id]] = e.target.value.slice(0, 120); redrawSide(e.target.id); }
      });
      s.addEventListener('click', (e) => {
        const a = e.target.closest('[data-ds]')?.dataset.ds;
        if (!a) return;
        if (a === 'review') ds.stage = 'review';
        if (a === 'back') ds.stage = 'build';
        if (a === 'submit') { ds.stage = 'submitted'; toast('Demo order previewed. No order, payment or commission was created.'); }
        if (a === 'new') Object.assign(ds, { cart: {}, name: '', phone: '', address: '', stage: 'build' });
        g.innerHTML = grid(); s.innerHTML = side(); s.querySelector('h2')?.focus();
      });
    },
  };
}

/* ============================ Tracking ============================ */
export function trackingView({ portal, module }) {
  const list = ledger();
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Follow your customers’ orders from submission to delivery. Courier numbers are placeholders; no courier API is connected.',
      actions: `${askAiButton('Write a delivery update for my customer', 'Dropship Copilot')}` })}
      ${demoBanner()}
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="tr"><div class="card__head"><h2 class="card__title" id="tr">Orders</h2></div>
          <ul class="list" role="list">${list.map((o, i) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(o.id)} · ${esc(o.customer)}</div><div class="list__meta">${esc(linesLabel(o.lines))} · ${esc(o.date)}</div></div>
            <button type="button" class="btn btn--${i === 4 ? 'primary' : 'secondary'} btn--sm" data-track="${o.id}" aria-pressed="${i === 4}">${esc(STATE_LABEL[o.state])}</button></li>`).join('')}</ul></section>
        <section class="card" aria-labelledby="tr-d" aria-live="polite"><div id="tr-detail">${trackDetail(list[4])}</div></section>
      </div>
      ${b3Footer()}`,
    mount(root) {
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-track]');
        if (!b) return;
        root.querySelectorAll('[data-track]').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', String(on)); x.classList.toggle('btn--primary', on); x.classList.toggle('btn--secondary', !on); });
        root.querySelector('#tr-detail').innerHTML = trackDetail(list.find((o) => o.id === b.dataset.track));
      });
    },
  };
}
function trackDetail(o) {
  const cs = commissionStatus(o);
  return `<div class="card__head"><div><div class="eyebrow">Order detail</div><h2 class="card__title" id="tr-d">${esc(o.id)}</h2></div><span class="pill pill--${COMM_TONE[cs]}">Commission: ${esc(cs)}</span></div>
    ${timeline(o.state)}
    <dl class="b3-kv" style="margin-top:16px"><div><dt>Courier</dt><dd>${esc(o.courier)}</dd></div><div><dt>Tracking no.</dt><dd>${esc(o.awb)}</dd></div><div><dt>Attribution</dt><dd>${esc(DROPSHIPPER.code)} via ${esc(o.via)}</dd></div><div><dt>Commission</dt><dd>${money(o.commission)} · ${esc(COMM_LABEL[cs])}</dd></div></dl>`;
}

/* ============================ Commission wallet ============================ */
export function walletView({ portal, module }) {
  const list = ledger(); const w = walletSummary(list);
  const rows = list.map((o) => { const s = commissionStatus(o); return { id: o.id, date: o.date, items: linesLabel(o.lines), order: STATE_LABEL[o.state], amount: money(o.commission), status: { label: COMM_LABEL[s], tone: COMM_TONE[s] } }; });
  const dt = filterableTable({ caption: 'Commission ledger (demo)', rows, columns: [{ key: 'id', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'items', label: 'Items' }, { key: 'order', label: 'Order status' }, { key: 'amount', label: 'Commission', num: true }, { key: 'status', label: 'Commission status' }] });
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Commission earned is not the same as commission paid. Each order’s 15% commission is pending until delivery and the return window, then eligible, and only paid after an approved payout.',
      actions: `<a class="btn btn--primary" href="#/dropship/payouts">${icon('wallet')}<span>Payouts</span></a>${askAiButton('Explain my commission balance', 'Dropship Copilot')}` })}
      ${demoBanner('Balances are simulated. Commission eligibility rules and payouts are not implemented in Batch 3.')}
      <section class="section grid grid--4" aria-label="Wallet summary">
        ${metricCard({ label: 'Earned to date', value: money(w.earned), note: 'Pending + eligible + paid' })}
        ${metricCard({ label: 'Pending', value: money(w.pending), note: 'Not yet delivered / in return window' })}
        ${metricCard({ label: 'Eligible (unpaid)', value: money(w.eligible), note: 'Awaiting payout approval' })}
        ${metricCard({ label: 'Paid (simulated)', value: money(w.paid), note: `Void: ${money(w.void)}` })}
      </section>
      <section class="section card" aria-labelledby="wl-flow"><div class="card__head"><h2 class="card__title" id="wl-flow">How commission moves</h2></div>
        <ol class="b3-steps b3-steps--wide"><li class="is-done"><span>1</span>Order attributed to ${esc(DROPSHIPPER.code)}</li><li class="is-done"><span>2</span>Pending while shipping</li><li class="is-current"><span>3</span>Eligible after delivery + return window</li><li><span>4</span>Payout approved by Finance</li><li><span>5</span>Paid</li></ol>
        <p class="caption">Cancelled or returned orders void their commission. Commission is ${pct(tier().rate)} of the retail price paid and is never combined with a wholesale discount.</p></section>
      <section class="section card" aria-labelledby="wl"><div class="card__head"><h2 class="card__title" id="wl">Ledger</h2></div>${dt.render()}</section>
      ${b3Footer()}`,
    mount: (root) => dt.mount(root),
  };
}

/* ============================ Payouts ============================ */
export function payoutsView({ portal, module }) {
  const w = walletSummary(ledger());
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Payout history and payout requests. Payouts need Finance approval and a verified bank account; in this preview no money is moved.',
      actions: `<button type="button" class="btn btn--primary" data-payout="request"${w.eligible ? '' : ' disabled'}>${icon('wallet')}<span>Request payout</span></button>${askAiButton('When will my next payout be?', 'Dropship Copilot')}` })}
      ${demoBanner('Payout amounts and dates are simulated. Settlement is not implemented.')}
      <section class="section grid grid--4" aria-label="Payout summary">
        ${metricCard({ label: 'Eligible now', value: money(w.eligible), note: 'Can be requested' })}
        ${metricCard({ label: 'Still pending', value: money(w.pending), note: 'Not requestable yet' })}
        ${metricCard({ label: 'Paid to date', value: money(w.paid), note: 'Simulated' })}
        ${metricCard({ label: 'Schedule', value: 'Twice monthly', note: 'Proposed' })}
      </section>
      <div id="po-out" class="section" aria-live="polite"></div>
      <section class="section card" aria-labelledby="ph"><div class="card__head"><h2 class="card__title" id="ph">Payout history</h2></div>
        ${table({ caption: 'Payout history (demo)', rows: PAYOUTS.map((p) => ({ id: p.id, period: p.period, orders: p.orders, amount: money(p.amount), date: p.date, status: { label: p.state, tone: /Paid/.test(p.state) ? 'success' : 'neutral' } })), columns: [{ key: 'id', label: 'Payout' }, { key: 'period', label: 'Period' }, { key: 'orders', label: 'Orders', num: true }, { key: 'amount', label: 'Amount', num: true }, { key: 'date', label: 'Date' }, { key: 'status', label: 'Status' }] })}</section>
      ${b3Footer()}`,
    mount(root) {
      root.addEventListener('click', (e) => {
        if (!e.target.closest('[data-payout]')) return;
        root.querySelector('#po-out').innerHTML = `<section class="card" aria-label="Payout request draft">${approvalCard('Payout request · requires Finance approval', [['Seller', DROPSHIPPER.name], ['Eligible commission', money(w.eligible)], ['Bank account', 'Not verified (demo)'], ['Status', 'Draft, not submitted']], 'Payouts are not implemented in Batch 3. No money will move.')}</section>`;
        root.querySelector('#po-out .approval .btn')?.focus();
      });
    },
  };
}

/** F06 Commerce & POS — Jaens-owned retail channel. DEMO, UI only. */
import { PRODUCTS, findProduct } from '../../../data/catalog.js';
import { money, moneyShort, pct } from '../../../data/format.js';
import { esc } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { askAiButton, demoBanner, demoButton, metricCard, table } from '../../../ui/components.js';
import { filterableTable } from '../../../ui/datatable.js';
import { barChart } from '../../../ui/chart.js';
import { toast } from '../../../ui/toast.js';
import { pageHead } from '../../../views/shared.js';
import { WAREHOUSES, LOTS } from '../../../data/operations.js';
import { availableMap } from '../../../data/operations-calc.js';
import { draftOrder, revenueView, sellableBySku, stockShortfalls, STATE_LABEL } from '../logic.js';
import { RETAIL_CUSTOMERS, RETAIL_ORDERS, PROMOTIONS, PAYMENTS, RETURNS, CHANNEL_REPORT, MARKETPLACE_FEE_ASSUMPTION, AVG_WHOLESALE_DISCOUNT_ASSUMPTION } from '../fixtures.js';
import { approvalCard, b3Footer, bindSteppers, cartLines, linesLabel, linesRetail, openInfo, productGrid, stateCell, summaryCard, timeline } from '../components.js';

const BADGE = 'DEMO · UI PREVIEW';

/* ============================ Point of Sale ============================ */
const pos = { cart: {}, customer: '', promo: '', filter: '', type: '', stage: 'build', wh: 'WH-UBD' };

export function posView({ portal, module }) {
  const avail = () => availableMap(LOTS, pos.wh);
  const sellable = () => sellableBySku(avail());
  const render = () => {
    const promo = PROMOTIONS.find((p) => p.id === pos.promo && /Active/.test(p.state));
    const lines = cartLines(pos.cart);
    const d = draftOrder(lines, null, { promoRate: promo?.rate ?? 0 });
    const short = stockShortfalls(lines, avail());
    const cust = RETAIL_CUSTOMERS.find((c) => c.id === pos.customer);
    return { d, short, cust, promo };
  };
  const sidePanel = () => {
    const { d, short, cust, promo } = render();
    if (pos.stage === 'review') {
      return `<div class="b3-panel">
        <div class="eyebrow">Step 2 of 2 · one-screen review</div>
        <h2 class="card__title">Checkout preview</h2>
        <p class="small">Customer: <strong>${esc(cust?.name ?? 'Walk-in customer')}</strong>${promo ? ` · Promo: ${esc(promo.name)}` : ''}</p>
        ${summaryCard(d, null, { title: 'Receipt preview', note: 'Payment is not captured. QRIS, card and cash buttons below only explain where integration will happen.' })}
        <div class="b3-paygrid" role="group" aria-label="Payment method (demo)">
          ${['QRIS', 'Card', 'Cash', 'E-wallet'].map((m) => demoButton(m, { icon: 'wallet', action: `Take ${m} payment` })).join('')}
        </div>
        ${timeline('draft', { compact: true })}
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn btn--ghost" data-pos="back">${icon('arrow')}<span>Back to basket</span></button>
          <button type="button" class="btn btn--primary" data-pos="complete">${icon('check')}<span>Complete demo sale</span></button>
        </div>
      </div>`;
    }
    return `<div class="b3-panel">
      <div class="eyebrow">Step 1 of 2 · basket</div>
      <h2 class="card__title">Basket</h2>
      <div class="field"><label for="pos-cust">Customer (reuse from CRM)</label>
        <select id="pos-cust" class="select"><option value="">Walk-in customer</option>${RETAIL_CUSTOMERS.map((c) => `<option value="${c.id}"${c.id === pos.customer ? ' selected' : ''}>${esc(c.name)} · ${esc(c.segment)}</option>`).join('')}</select></div>
      ${cust ? `<p class="caption">Favourite: ${esc(cust.favourite)} · ${cust.orders} orders · LTV ${money(cust.ltv)}${cust.consent ? '' : ' · no marketing consent'}</p>` : ''}
      <div class="field"><label for="pos-promo">Promotion</label>
        <select id="pos-promo" class="select"><option value="">No promotion</option>${PROMOTIONS.map((p) => `<option value="${p.id}"${p.id === pos.promo ? ' selected' : ''}${/Active/.test(p.state) ? '' : ' disabled'}>${esc(p.name)} (${pct(p.rate)}) — ${esc(p.state)}</option>`).join('')}</select></div>
      ${summaryCard(d, null, { title: 'Basket total' })}
      ${short.length ? `<div class="demo-banner" role="alert">${icon('info')}<div><strong>Not enough store stock.</strong> ${short.map((s) => `${esc(findProduct(s.sku).name)}: need ${s.need}, have ${s.have}`).join('; ')}. Bundles use component stock.</div></div>` : ''}
      <div class="row" style="margin-top:12px">
        <button type="button" class="btn btn--ghost" data-pos="clear"${d.items.length ? '' : ' disabled'}>Clear</button>
        <button type="button" class="btn btn--primary" data-pos="review"${d.items.length && !short.length ? '' : ' disabled'}>${icon('arrow')}<span>Review & pay</span></button>
      </div>
      <p class="caption">${d.items.length ? '' : 'Add at least one product to continue.'}</p>
    </div>`;
  };
  const html = `${pageHead({ portal, module, badge: BADGE, description: 'Quick retail sale for the Jaens-owned store: tap products, reuse a CRM customer, apply an active promotion and preview checkout. Nothing is charged, saved or deducted from stock.',
    actions: `${askAiButton('Suggest an upsell for this basket', 'Sales Copilot')}${demoButton('Scan barcode', { icon: 'search', action: 'Scan SKU barcode' })}` })}
    ${demoBanner('Stock is the Batch 2 demo inventory and prices are planning values. Payment, receipt printing and stock deduction are not connected.')}
    <div class="section b3-pos">
      <section class="card" aria-labelledby="pos-products">
        <div class="card__head"><h2 class="card__title" id="pos-products">Products</h2>
          <div class="field b3-inline-field"><label for="pos-wh">Selling location</label><select id="pos-wh" class="select">${WAREHOUSES.map((w) => `<option value="${w.id}"${w.id === pos.wh ? ' selected' : ''}>${esc(w.name)} · ${esc(w.type)}</option>`).join('')}</select></div></div>
        <p class="caption" style="margin:-4px 0 12px">Available stock from Operations (Batch 2 lots, on hand minus reserved). Ritual bundles are limited by their component BOM.</p>
        <div class="toolbar" role="search" aria-label="Find products">
          <div class="input-icon">${icon('search')}<label class="visually-hidden" for="pos-q">Search products</label><input id="pos-q" class="input" type="search" placeholder="Search name or SKU…" value="${esc(pos.filter)}" autocomplete="off"></div>
          <div class="tabs" role="group" aria-label="Product type">${[['', 'All'], ['single', 'Singles'], ['bundle', 'Rituals']].map(([v, l]) => `<button type="button" class="tab" data-pos-type="${v}" aria-pressed="${pos.type === v}">${l}</button>`).join('')}</div>
        </div>
        <div id="pos-grid">${productGrid({ cart: pos.cart, sellable: sellable(), filter: pos.filter, type: pos.type })}</div>
      </section>
      <aside class="card" aria-label="Basket and checkout" id="pos-side">${sidePanel()}</aside>
    </div>
    ${b3Footer()}`;
  return {
    html,
    mount(root) {
      const grid = root.querySelector('#pos-grid');
      const side = root.querySelector('#pos-side');
      const refresh = () => { grid.innerHTML = productGrid({ cart: pos.cart, sellable: sellable(), filter: pos.filter, type: pos.type }); side.innerHTML = sidePanel(); };
      bindSteppers(grid, (sku, q) => { pos.cart[sku] = q; pos.stage = 'build'; refresh(); grid.querySelector(`[data-qty-input="${CSS.escape(sku)}"]`)?.focus(); });
      root.querySelector('#pos-wh').addEventListener('change', (e) => { pos.wh = e.target.value; refresh(); });
      root.querySelector('#pos-q').addEventListener('input', (e) => { pos.filter = e.target.value; grid.innerHTML = productGrid({ cart: pos.cart, sellable: sellable(), filter: pos.filter, type: pos.type }); });
      root.querySelectorAll('[data-pos-type]').forEach((b) => b.addEventListener('click', () => { pos.type = b.dataset.posType; root.querySelectorAll('[data-pos-type]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); refresh(); }));
      side.addEventListener('change', (e) => {
        if (e.target.id === 'pos-cust') pos.customer = e.target.value;
        if (e.target.id === 'pos-promo') pos.promo = e.target.value;
        side.innerHTML = sidePanel();
        side.querySelector(`#${e.target.id}`)?.focus();
      });
      side.addEventListener('click', (e) => {
        const a = e.target.closest('[data-pos]')?.dataset.pos;
        if (!a) return;
        if (a === 'clear') { pos.cart = {}; refresh(); toast('Basket cleared.'); }
        if (a === 'review') { pos.stage = 'review'; side.innerHTML = sidePanel(); side.querySelector('h2')?.focus?.(); }
        if (a === 'back') { pos.stage = 'build'; side.innerHTML = sidePanel(); }
        if (a === 'complete') {
          const { d } = render();
          pos.cart = {}; pos.stage = 'build'; pos.promo = '';
          refresh();
          toast(`Demo sale of ${money(d.total)} previewed. No payment, receipt or stock change was made.`);
        }
      });
    },
  };
}

/* ============================ Retail orders ============================ */
export function retailOrdersView({ portal, module }) {
  const rows = RETAIL_ORDERS.map((o) => {
    const d = draftOrder(o.lines, null);
    return { id: o.id, date: o.date, channel: o.channel, customer: o.customer, items: linesLabel(o.lines), total: money(d.total), status: stateCell(o.state) };
  });
  const dt = filterableTable({ caption: 'Retail & marketplace orders (demo)', rows, columns: [
    { key: 'id', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'channel', label: 'Channel' }, { key: 'customer', label: 'Customer' }, { key: 'items', label: 'Items' }, { key: 'total', label: 'Total', num: true }, { key: 'status', label: 'Status' }] });
  const open = RETAIL_ORDERS.filter((o) => !['delivered', 'cancelled', 'returned', 'refunded'].includes(o.state)).length;
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Orders from the store, website, marketplace and social commerce in one list, with an explicit status timeline. States are illustrative; no order service is connected.',
      actions: `<a class="btn btn--primary" href="#/commerce/pos">${icon('plus')}<span>New sale in POS</span></a>${askAiButton('Which orders need follow-up today?', 'Sales Copilot')}` })}
      ${demoBanner()}
      <section class="section grid grid--4" aria-label="Order summary">
        ${metricCard({ label: 'Orders (sample)', value: String(RETAIL_ORDERS.length), note: 'Last 7 days' })}
        ${metricCard({ label: 'Open orders', value: String(open), note: 'Not yet delivered' })}
        ${metricCard({ label: 'Returns / cancels', value: '2', note: 'Need review' })}
        ${metricCard({ label: 'Order service', value: 'Not connected', note: 'UI only', demo: false })}
      </section>
      <section class="section card" aria-labelledby="ro-tl">
        <div class="card__head"><h2 class="card__title" id="ro-tl">Order lifecycle</h2><label class="small" for="ro-pick">Preview order</label></div>
        <select id="ro-pick" class="select" style="max-width:420px">${RETAIL_ORDERS.map((o) => `<option value="${o.id}">${o.id} · ${esc(o.customer)} · ${STATE_LABEL[o.state]}</option>`).join('')}</select>
        <div id="ro-detail" style="margin-top:16px">${orderDetail(RETAIL_ORDERS[0])}</div>
      </section>
      <section class="section card" aria-labelledby="ro-list"><div class="card__head"><h2 class="card__title" id="ro-list">All orders</h2></div>${dt.render()}</section>
      ${b3Footer()}`,
    mount(root) {
      dt.mount(root);
      root.querySelector('#ro-pick').addEventListener('change', (e) => { root.querySelector('#ro-detail').innerHTML = orderDetail(RETAIL_ORDERS.find((o) => o.id === e.target.value)); });
    },
  };
}
function orderDetail(o) {
  return `${timeline(o.state)}
    <div class="grid grid--3" style="margin-top:16px">
      <div><div class="caption">Items</div><div class="small">${esc(linesLabel(o.lines))}</div></div>
      <div><div class="caption">Payment</div><div class="small">${esc(o.payment)}</div></div>
      <div><div class="caption">Retail value</div><div class="small">${money(linesRetail(o.lines))}</div></div>
    </div>`;
}

/* ============================ CRM ============================ */
export function crmView({ portal, module }) {
  const seg = { Loyal: 'gold', Returning: 'success', New: 'neutral', 'At risk': 'warn' };
  const rows = RETAIL_CUSTOMERS.map((c) => ({ name: c.name, city: c.city, fav: c.favourite, orders: c.orders, ltv: money(c.ltv), last: c.last, status: { label: c.segment, tone: seg[c.segment] } }));
  const dt = filterableTable({ caption: 'Retail customers (demo)', rows, columns: [
    { key: 'name', label: 'Customer' }, { key: 'city', label: 'City' }, { key: 'fav', label: 'Favourite' }, { key: 'orders', label: 'Orders', num: true }, { key: 'ltv', label: 'Lifetime value', num: true }, { key: 'last', label: 'Last order' }, { key: 'status', label: 'Segment' }] });
  const atRisk = RETAIL_CUSTOMERS.filter((c) => c.segment === 'At risk');
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Customer profiles reused across POS and orders so details are typed once. Follow-up suggestions are scripted examples; messages are never sent.',
      actions: `${demoButton('Add customer', { icon: 'plus', variant: 'primary', action: 'Add customer (form with consent capture)' })}${askAiButton('Suggest customer follow-ups', 'Sales Copilot')}` })}
      ${demoBanner('Names and phone numbers are fictional. Marketing follow-up requires recorded consent.')}
      <section class="section grid grid--4" aria-label="CRM summary">
        ${metricCard({ label: 'Customers', value: String(RETAIL_CUSTOMERS.length), note: 'Sample profiles' })}
        ${metricCard({ label: 'Loyal', value: String(RETAIL_CUSTOMERS.filter((c) => c.segment === 'Loyal').length), note: '≥ 8 orders' })}
        ${metricCard({ label: 'At risk', value: String(atRisk.length), note: 'No order in 60+ days' })}
        ${metricCard({ label: 'Avg. lifetime value', value: moneyShort(RETAIL_CUSTOMERS.reduce((a, c) => a + c.ltv, 0) / RETAIL_CUSTOMERS.length), note: 'Sample' })}
      </section>
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="crm-list"><div class="card__head"><h2 class="card__title" id="crm-list">Customers</h2></div>${dt.render()}</section>
        <section class="card" aria-labelledby="crm-ai">
          <div class="card__head"><div><div class="eyebrow">AI suggestion · scripted</div><h2 class="card__title" id="crm-ai">Follow-up ideas</h2></div></div>
          <ul class="list">${atRisk.map((c) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(c.name)}</div><div class="list__meta">Last bought ${esc(c.favourite)} on ${esc(c.last)}.${c.consent ? ' Suggest a gentle restock reminder.' : ' No marketing consent: do not contact.'}</div></div>
            ${c.consent ? `<button type="button" class="btn btn--secondary btn--sm" data-crm-draft="${c.id}">Draft message</button>` : '<span class="pill pill--neutral">Blocked</span>'}</li>`).join('')}</ul>
          <div id="crm-draft"></div>
        </section>
      </div>
      ${b3Footer()}`,
    mount(root) {
      dt.mount(root);
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-crm-draft]');
        if (!b) return;
        const c = RETAIL_CUSTOMERS.find((x) => x.id === b.dataset.crmDraft);
        root.querySelector('#crm-draft').innerHTML = `<div class="b3-summary" style="margin-top:12px"><div class="eyebrow">Draft · not sent</div>
          <p class="small">“Hi ${esc(c.name.split(' ')[0])}, your ${esc(c.favourite)} may be running low. Would you like us to set one aside at the store this week? — ESSENCE”</p>
          ${approvalCard('Send WhatsApp message · requires approval', [['To', c.name], ['Channel', 'WhatsApp (not connected)'], ['Consent', 'Recorded (demo)']], 'Messaging is not connected. Nothing will be sent.')}</div>`;
      });
    },
  };
}

/* ============================ Promotions ============================ */
export function promotionsView({ portal, module }) {
  const rows = PROMOTIONS.map((p) => ({ name: p.name, rate: pct(p.rate), scope: p.scope, channel: p.channel, period: p.period, status: { label: p.state, tone: /Active/.test(p.state) ? 'success' : /approval/.test(p.state) ? 'warn' : 'gold' } }));
  const sample = PRODUCTS.find((p) => p.sku === 'YLS-RIT-CMP');
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Retail promotions for the Jaens-owned channel. Promotions never stack on partner wholesale prices; discounts above 20% need Owner approval.',
      actions: `${askAiButton('Suggest a promotion for slow movers', 'Sales Copilot')}` })}
      ${demoBanner()}
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="pr-list"><div class="card__head"><h2 class="card__title" id="pr-list">Promotions</h2></div>
          ${table({ caption: 'Retail promotions (demo)', rows, columns: [{ key: 'name', label: 'Promotion' }, { key: 'rate', label: 'Discount', num: true }, { key: 'scope', label: 'Applies to' }, { key: 'channel', label: 'Channel' }, { key: 'period', label: 'Period' }, { key: 'status', label: 'Status' }] })}
        </section>
        <section class="card" aria-labelledby="pr-new">
          <div class="card__head"><h2 class="card__title" id="pr-new">Promotion preview</h2></div>
          <form id="pr-form" class="stack" novalidate>
            <div class="field"><label for="pr-name">Name</label><input id="pr-name" class="input" required maxlength="40" placeholder="e.g. Weekend Glow"></div>
            <div class="field"><label for="pr-rate">Discount %</label><input id="pr-rate" class="input" type="number" min="1" max="50" value="10" required aria-describedby="pr-hint"><span class="caption" id="pr-hint">1–50%. Above 20% requires approval.</span></div>
            <div class="field"><label for="pr-sku">Example product</label><select id="pr-sku" class="select">${PRODUCTS.map((p) => `<option value="${p.sku}"${p === sample ? ' selected' : ''}>${esc(p.name)} · ${money(p.price)}</option>`).join('')}</select></div>
            <div id="pr-out" aria-live="polite"></div>
            <button class="btn btn--primary" type="submit">${icon('check')}<span>Preview promotion</span></button>
          </form>
        </section>
      </div>
      ${b3Footer()}`,
    mount(root) {
      const f = root.querySelector('#pr-form');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = f.querySelector('#pr-name'); const rate = Number(f.querySelector('#pr-rate').value);
        const out = root.querySelector('#pr-out');
        const errs = [];
        if (!name.value.trim()) errs.push('Enter a promotion name.');
        if (!(rate >= 1 && rate <= 50)) errs.push('Discount must be between 1% and 50%.');
        name.setAttribute('aria-invalid', String(!name.value.trim()));
        if (errs.length) { out.innerHTML = `<div class="demo-banner" role="alert">${icon('info')}<div>${errs.map(esc).join(' ')}</div></div>`; return; }
        const p = PRODUCTS.find((x) => x.sku === f.querySelector('#pr-sku').value);
        const price = Math.round(p.price * (1 - rate / 100));
        out.innerHTML = `<div class="b3-summary"><div class="row row--between"><strong>${esc(name.value)}</strong><span class="pill pill--demo">DEMO</span></div>
          <p class="small">${esc(p.name)}: <s>${money(p.price)}</s> → <strong>${money(price)}</strong> at retail. Not applied to partner orders.</p></div>
          ${rate > 20 ? approvalCard('Promotion above 20% · requires approval', [['Promotion', name.value], ['Discount', `${rate}%`]], 'Nothing is published; approval workflow arrives with the backend.') : ''}`;
      });
    },
  };
}

/* ============================ Payments & returns ============================ */
export function paymentsView({ portal, module }) {
  const tone = (s) => (/Settled|Exchanged/.test(s) ? 'success' : /Awaiting|Held|approval/.test(s) ? 'warn' : 'neutral');
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Payment and return status for retail orders. Refunds require approval; no payment gateway is connected, so nothing is captured or refunded here.',
      actions: `${askAiButton('Explain the refund approval flow', 'Sales Copilot')}` })}
      ${demoBanner('Payment states are illustrative. Financial settlement and refunds are not implemented in Batch 3.')}
      <section class="section grid grid--4" aria-label="Payment summary">
        ${metricCard({ label: 'Settled (sample)', value: money(PAYMENTS.filter((p) => /Settled/.test(p.state)).reduce((a, p) => a + p.amount, 0)), note: '2 payments' })}
        ${metricCard({ label: 'Awaiting / held', value: '2', note: 'Follow up' })}
        ${metricCard({ label: 'Returns open', value: String(RETURNS.filter((r) => /approval/.test(r.state)).length), note: 'Needs approval' })}
        ${metricCard({ label: 'Gateway', value: 'Not connected', note: 'UI only', demo: false })}
      </section>
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="pm-list"><div class="card__head"><h2 class="card__title" id="pm-list">Payments</h2></div>
          ${table({ caption: 'Payments (demo)', rows: PAYMENTS.map((p) => ({ id: p.id, order: p.order, method: p.method, amount: money(p.amount), status: { label: p.state, tone: tone(p.state) } })), columns: [{ key: 'id', label: 'Payment' }, { key: 'order', label: 'Order' }, { key: 'method', label: 'Method' }, { key: 'amount', label: 'Amount', num: true }, { key: 'status', label: 'Status' }] })}
        </section>
        <section class="card" aria-labelledby="rt-list"><div class="card__head"><h2 class="card__title" id="rt-list">Returns</h2></div>
          <ul class="list">${RETURNS.map((r) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(r.id)} · ${esc(r.order)}</div><div class="list__meta">${esc(r.reason)} · ${money(r.amount)}</div></div>
            ${/approval/.test(r.state) ? `<button type="button" class="btn btn--secondary btn--sm" data-refund="${r.id}">Review refund</button>` : `<span class="pill pill--success">${esc(r.state)}</span>`}</li>`).join('')}</ul>
          <div id="rt-out"></div>
        </section>
      </div>
      ${b3Footer()}`,
    mount(root) {
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-refund]');
        if (!b) return;
        const r = RETURNS.find((x) => x.id === b.dataset.refund);
        root.querySelector('#rt-out').innerHTML = `<div style="margin-top:12px">${timeline('returned', { compact: true })}${approvalCard('Refund · requires approval', [['Return', r.id], ['Order', r.order], ['Refund amount', money(r.amount)], ['Commission impact', 'None (retail order)']], 'Refunds are not implemented in Batch 3. No money moves.')}</div>`;
      });
    },
  };
}

/* ============================ Sales reports ============================ */
export function salesReportView({ portal, module }) {
  const rows = CHANNEL_REPORT.map((c) => {
    const wholesale = /wholesale/i.test(c.channel);
    const net = wholesale ? c.gmv * (1 - AVG_WHOLESALE_DISCOUNT_ASSUMPTION) : /Marketplace/.test(c.channel) ? c.gmv * (1 - MARKETPLACE_FEE_ASSUMPTION) : c.gmv;
    return { ...c, net: Math.round(net * 10) / 10 };
  });
  const gmv = rows.reduce((a, r) => a + r.gmv, 0); const net = rows.reduce((a, r) => a + r.net, 0);
  const ex = revenueView(draftOrder([{ sku: 'YLS-RIT-CMP', qty: 1 }], null));
  return `${pageHead({ portal, module, badge: BADGE, description: 'Channel performance for Q1 2027 to date. Retail GMV (value at retail price) is shown separately from Jaens net revenue (what Jaens invoices after partner discounts and marketplace fees).',
    actions: `${demoButton('Export CSV', { icon: 'download', action: 'Export sales report' })}${askAiButton('Summarise channel performance', 'Sales Copilot')}` })}
    ${demoBanner('All figures are simulated, in Rp juta, Jan–Mar 2027 to date. They are not actual results.')}
    <section class="section grid grid--4" aria-label="Report summary">
      ${metricCard({ label: 'Retail GMV (sample)', value: `Rp${gmv.toFixed(1)} jt`, note: 'At retail price' })}
      ${metricCard({ label: 'Jaens net revenue (sample)', value: `Rp${net.toFixed(1)} jt`, note: 'After discounts & fees' })}
      ${metricCard({ label: 'Orders', value: String(rows.reduce((a, r) => a + r.orders, 0)), note: 'All channels' })}
      ${metricCard({ label: 'Example', value: money(ex.net), note: `Complete Ritual at POS = GMV ${money(ex.gmv)}` })}
    </section>
    <div class="section grid grid--split">
      <section class="card" aria-labelledby="rep-chart"><div class="card__head"><h2 class="card__title" id="rep-chart">Retail GMV by channel</h2><span class="caption">Rp juta · Q1 2027 to date · DEMO</span></div>
        ${barChart({ labels: rows.map((r) => r.channel.replace('Social Commerce', 'Social').replace('Partner wholesale', 'Partners')), values: rows.map((r) => r.gmv), unit: ' jt', title: 'Retail GMV by channel, Rp juta, Q1 2027 to date (demo)' })}
        <div class="legend caption">Bars show GMV at retail price, not net revenue.</div>
      </section>
      <section class="card" aria-labelledby="rep-tbl"><div class="card__head"><h2 class="card__title" id="rep-tbl">GMV vs net revenue</h2></div>
        ${table({ caption: 'GMV vs Jaens net revenue by channel, Rp juta (demo)', rows: rows.map((r) => ({ channel: r.channel, orders: r.orders, gmv: r.gmv.toFixed(1), net: r.net.toFixed(1) })), columns: [{ key: 'channel', label: 'Channel' }, { key: 'orders', label: 'Orders', num: true }, { key: 'gmv', label: 'GMV', num: true }, { key: 'net', label: 'Net revenue', num: true }] })}
        <p class="caption" style="margin-top:8px">Assumptions: marketplace fee ${pct(MARKETPLACE_FEE_ASSUMPTION)}; partner wholesale invoiced at an average ${pct(AVG_WHOLESALE_DISCOUNT_ASSUMPTION)} below retail. Shipping, tax and COGS excluded.</p>
      </section>
    </div>
    ${b3Footer()}`;
}

export function openOrderInfo(o) { openInfo(o.id, timeline(o.state)); }

/** F07 Distributor and F08 Agent & Seller — stock-holding partner workspaces. DEMO, UI only. */
import { PRODUCTS, findProduct } from '../../../data/catalog.js';
import { findTier } from '../../../data/partners.js';
import { money, moneyShort, pct } from '../../../data/format.js';
import { LOTS } from '../../../data/operations.js';
import { availableMap } from '../../../data/operations-calc.js';
import { esc } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { askAiButton, demoBanner, demoButton, metricCard, table } from '../../../ui/components.js';
import { filterableTable } from '../../../ui/datatable.js';
import { barChart } from '../../../ui/chart.js';
import { toast } from '../../../ui/toast.js';
import { pageHead } from '../../../views/shared.js';
import { benefitLabel, componentDemand, draftOrder, nextTierProgress, qualifyingTier, reorderSuggestion, sanitizeQty, sellableBySku, simulateMargin, stockShortfalls, targetPace, unitPriceFor } from '../logic.js';
import { B2B_CUSTOMERS, DAILY_SALES, PARTNER_PROFILE, PARTNER_PURCHASES, PARTNER_SALES, PARTNER_STOCK, QUARTER_MONTHS, QUARTER_SERIES, SELLER_CUSTOMERS } from '../fixtures.js';
import { b3Footer, bindSteppers, cartLines, linesLabel, productGrid, stateCell, summaryCard, timeline } from '../components.js';

const BADGE = 'DEMO · UI PREVIEW';
const tierOf = (portal) => findTier(portal.tier);
const profileOf = (portal) => PARTNER_PROFILE[portal.id];

function tierCard(portal) {
  const tier = tierOf(portal); const prof = profileOf(portal);
  const prog = nextTierProgress(tier.id, prof.cumulative);
  return `<section class="card b3-tier" aria-labelledby="tier-${portal.id}">
    <div class="card__head"><div><div class="eyebrow">Your partner tier · demo</div><h2 class="card__title" id="tier-${portal.id}">${esc(tier.name)}</h2></div><span class="pill pill--gold">${esc(benefitLabel(tier))}</span></div>
    <p class="small">${esc(prof.name)} · ${esc(prof.region)} · tier since ${esc(prof.sinceUpgrade)}. Purchases in the qualification window: <strong>${money(prof.cumulative)}</strong>.</p>
    ${prog.next ? `<div class="progress" role="progressbar" aria-label="Progress to ${esc(prog.next.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog.ratio * 100)}"><span style="width:${Math.round(prog.ratio * 100)}%"></span></div>
      <p class="caption">${money(prog.remaining)} more in cumulative purchases (30-day window) reaches ${esc(prog.next.name)} (${pct(prog.next.rate)}). Upgrades apply to future orders only; tiers are reviewed quarterly.</p>`
      : '<p class="caption">Highest tier. Tier is reviewed quarterly; no automatic retroactive pricing.</p>'}
  </section>`;
}

/* ============================ Purchase / reorder ============================ */
const buy = { distributor: { cart: {}, filter: '', stage: 'build' }, agent: { cart: {}, filter: '', stage: 'build' } };

export function partnerPurchaseView({ portal, module }) {
  const st = buy[portal.id];
  const tier = tierOf(portal); const prof = profileOf(portal);
  const hq = availableMap(LOTS, 'ALL');
  const hqSellable = sellableBySku(hq);
  const side = () => {
    const lines = cartLines(st.cart);
    const d = draftOrder(lines, tier);
    const short = stockShortfalls(lines, hq);
    const after = qualifyingTier([prof.cumulative, d.total]);
    const upgrade = after && after.minPurchase > tier.minPurchase ? after : null;
    if (st.stage === 'submitted') {
      return `<div class="b3-panel"><div class="eyebrow">Demo purchase order</div><h2 class="card__title">Submitted for review (simulated)</h2>
        ${timeline('submitted')}
        <p class="small">In production this PO would wait for prepayment confirmation and HQ allocation. Here, nothing was saved and no stock was reserved.</p>
        <button type="button" class="btn btn--secondary" data-buy="new">${icon('plus')}<span>Start another draft</span></button></div>`;
    }
    if (st.stage === 'review') {
      return `<div class="b3-panel"><div class="eyebrow">Step 2 of 2 · review</div><h2 class="card__title">Purchase order review</h2>
        ${summaryCard(d, tier, { title: `Draft PO · ${tier.name}`, note: 'New partner purchases are prepaid. Shipping is quoted separately and excluded here.' })}
        <dl class="b3-kv"><div><dt>Seller</dt><dd>ESSENCE HQ (demo)</dd></div><div><dt>Ship to</dt><dd>${esc(prof.name)} · ${esc(prof.region)} (prefilled)</dd></div><div><dt>Units</dt><dd>${d.units}</dd></div><div><dt>Component units</dt><dd>${Object.values(componentDemand(lines)).reduce((a, b) => a + b, 0)}</dd></div></dl>
        ${upgrade ? `<div class="demo-banner" role="note">${icon('sparkles')}<div><strong>Tier upgrade preview.</strong> With this order your 30-day cumulative reaches ${esc(upgrade.name)} (${pct(upgrade.rate)}). The new rate would apply to your <em>next</em> order, not this one.</div></div>` : ''}
        <div class="row" style="margin-top:12px"><button type="button" class="btn btn--ghost" data-buy="back">Back</button><button type="button" class="btn btn--primary" data-buy="submit">${icon('send')}<span>Submit demo PO</span></button></div></div>`;
    }
    return `<div class="b3-panel"><div class="eyebrow">Step 1 of 2 · build order</div><h2 class="card__title">Your draft</h2>
      ${summaryCard(d, tier, { title: `Draft PO · ${pct(tier.rate)} wholesale` })}
      ${short.length ? `<div class="demo-banner" role="alert">${icon('info')}<div><strong>HQ stock is short (demo).</strong> ${short.map((s) => `${esc(findProduct(s.sku).name)}: need ${s.need}, available ${s.have}`).join('; ')}. Reduce quantities or ask Operations.</div></div>` : ''}
      <div class="row" style="margin-top:12px">
        <button type="button" class="btn btn--secondary" data-buy="suggest">${icon('sparkles')}<span>Recommended reorder</span></button>
        <button type="button" class="btn btn--ghost" data-buy="clear"${d.items.length ? '' : ' disabled'}>Clear</button>
        <button type="button" class="btn btn--primary" data-buy="review"${d.items.length && !short.length ? '' : ' disabled'}>${icon('arrow')}<span>Review</span></button>
      </div></div>`;
  };
  const grid = () => productGrid({ tier, cart: st.cart, sellable: hqSellable, filter: st.filter });
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: `Order stock from ESSENCE HQ at your ${tier.name} price (${pct(tier.rate)} off retail). Availability reads the Operations demo inventory; bundles are limited by their components. No PO is saved.`,
      actions: `${askAiButton('Recommend my reorder', 'Partner Copilot')}` })}
      ${demoBanner('Prices are planning inputs. Prepayment, allocation and shipping are not connected.')}
      <div class="section">${tierCard(portal)}</div>
      <div class="section b3-pos">
        <section class="card" aria-labelledby="buy-products"><div class="card__head"><h2 class="card__title" id="buy-products">Wholesale catalog</h2><span class="caption">Your price · HQ available</span></div>
          <div class="toolbar" role="search" aria-label="Find products"><div class="input-icon">${icon('search')}<label class="visually-hidden" for="buy-q">Search products</label><input id="buy-q" class="input" type="search" placeholder="Search name or SKU…" value="${esc(st.filter)}" autocomplete="off"></div></div>
          <div id="buy-grid">${grid()}</div></section>
        <aside class="card" id="buy-side" aria-label="Purchase order draft">${side()}</aside>
      </div>
      <section class="section card" aria-labelledby="po-hist"><div class="card__head"><h2 class="card__title" id="po-hist">Recent purchase orders</h2></div>
        ${table({ caption: 'Your purchase orders (demo)', rows: PARTNER_PURCHASES[portal.id].map((o) => { const d = draftOrder(o.lines, tier); return { id: o.id, date: o.date, items: linesLabel(o.lines), total: money(d.total), status: stateCell(o.state) }; }), columns: [{ key: 'id', label: 'PO' }, { key: 'date', label: 'Date' }, { key: 'items', label: 'Items' }, { key: 'total', label: 'Invoice', num: true }, { key: 'status', label: 'Status' }] })}
      </section>
      ${b3Footer()}`,
    mount(root) {
      const g = root.querySelector('#buy-grid'); const s = root.querySelector('#buy-side');
      const refresh = () => { g.innerHTML = grid(); s.innerHTML = side(); };
      bindSteppers(g, (sku, q) => { st.cart[sku] = q; st.stage = 'build'; refresh(); g.querySelector(`[data-qty-input="${CSS.escape(sku)}"]`)?.focus(); });
      root.querySelector('#buy-q').addEventListener('input', (e) => { st.filter = e.target.value; g.innerHTML = grid(); });
      s.addEventListener('click', (e) => {
        const a = e.target.closest('[data-buy]')?.dataset.buy;
        if (!a) return;
        if (a === 'suggest') {
          const sales = DAILY_SALES[portal.id]; const stock = PARTNER_STOCK[portal.id];
          st.cart = {};
          let capped = false;
          for (const sku of Object.keys(sales)) {
            const r = reorderSuggestion({ onHand: stock[sku] ?? 0, dailySales: sales[sku] });
            const qty = Math.min(r.qty, Math.max(0, hq[sku] ?? 0));
            if (qty < r.qty) capped = true;
            if (qty) st.cart[sku] = qty;
          }
          toast(`Recommended reorder drafted to cover 30 days of sample sales${capped ? ', capped at HQ availability' : ''}. Review before submitting.`);
        }
        if (a === 'clear') st.cart = {};
        if (a === 'review') st.stage = 'review';
        if (a === 'back') st.stage = 'build';
        if (a === 'submit') { st.stage = 'submitted'; toast('Demo PO previewed as submitted. Nothing was saved.'); }
        if (a === 'new') { st.cart = {}; st.stage = 'build'; }
        refresh();
        s.querySelector('h2')?.setAttribute('tabindex', '-1'); s.querySelector('h2')?.focus();
      });
    },
  };
}

/* ============================ Own stock ============================ */
export function partnerStockView({ portal, module }) {
  const stock = PARTNER_STOCK[portal.id]; const sales = DAILY_SALES[portal.id];
  const sellable = sellableBySku(stock);
  const rows = PRODUCTS.map((p) => {
    if (p.type === 'bundle') return { name: p.name, type: 'Ritual (from components)', onHand: sellable[p.sku], cover: '—', reorder: '—', status: { label: sellable[p.sku] ? 'Can assemble' : 'Missing component', tone: sellable[p.sku] ? 'gold' : 'warn' } };
    const r = reorderSuggestion({ onHand: stock[p.sku] ?? 0, dailySales: sales[p.sku] });
    return { name: p.name, type: 'Single', onHand: stock[p.sku] ?? 0, cover: `${r.daysOfCover} days`, reorder: r.qty ? `${r.qty} units` : '—', status: r.daysOfCover < 14 ? { label: 'Reorder soon', tone: 'warn' } : { label: 'Healthy', tone: 'success' } };
  });
  const dt = filterableTable({ caption: 'Your stock (demo)', rows, columns: [{ key: 'name', label: 'Product' }, { key: 'type', label: 'Type' }, { key: 'onHand', label: 'On hand', num: true }, { key: 'cover', label: 'Days of cover', num: true }, { key: 'reorder', label: 'Suggested reorder', num: true }, { key: 'status', label: 'Status' }] });
  const low = rows.filter((r) => r.status.label === 'Reorder soon').length;
  const value = Object.entries(stock).reduce((a, [sku, q]) => a + unitPriceFor(findProduct(sku).price, tierOf(portal)) * q, 0);
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Stock you hold as a partner. Rituals are not stocked separately: they are assembled from your singles. Days of cover use illustrative sales rates.',
      actions: `<a class="btn btn--primary" href="#/${portal.id}/${portal.id === 'distributor' ? 'reorder' : 'buy'}">${icon('cart')}<span>Reorder</span></a>${demoButton('Stock count', { icon: 'clipboard', action: 'Partner stock count' })}${askAiButton('Which products should I reorder?', 'Partner Copilot')}` })}
      ${demoBanner('Partner stock is simulated. No stock movement is recorded.')}
      <section class="section grid grid--4" aria-label="Stock summary">
        ${metricCard({ label: 'Units on hand', value: String(Object.values(stock).reduce((a, b) => a + b, 0)), note: 'Singles' })}
        ${metricCard({ label: 'Stock value (cost)', value: moneyShort(value), note: 'At your tier price' })}
        ${metricCard({ label: 'Reorder soon', value: String(low), note: '< 14 days cover' })}
        ${metricCard({ label: 'Rituals you can assemble', value: String(Math.min(...['YLS-RIT-SHW', 'YLS-RIT-SKN'].map((s) => sellable[s]))), note: 'Limited by components' })}
      </section>
      <section class="section card" aria-labelledby="stk"><div class="card__head"><h2 class="card__title" id="stk">Stock positions</h2></div>${dt.render()}</section>
      ${b3Footer()}`,
    mount: (root) => dt.mount(root),
  };
}

/* ============================ Seller flow (sell to customers) ============================ */
const SELL_STEPS = ['Products', 'Quantity', 'Price', 'Customer', 'Review'];
const sell = { distributor: { step: 0, cart: {}, price: {}, customer: '', done: false }, agent: { step: 0, cart: {}, price: {}, customer: '', done: false } };

export function partnerSalesView({ portal, module }) {
  const st = sell[portal.id];
  const tier = tierOf(portal);
  const customers = portal.id === 'distributor' ? B2B_CUSTOMERS : SELLER_CUSTOMERS;
  const stock = PARTNER_STOCK[portal.id];
  const sellable = sellableBySku(stock);
  const selected = () => Object.keys(st.cart).filter((s) => st.cart[s] !== undefined);
  const priceOf = (sku) => st.price[sku] ?? findProduct(sku).price;
  const totals = () => {
    let revenue = 0; let cost = 0;
    for (const sku of selected()) { const q = sanitizeQty(st.cart[sku]); const m = simulateMargin({ retail: findProduct(sku).price, tier, resalePrice: priceOf(sku), qty: q }); revenue += m.sellPrice * q; cost += m.capital; }
    return { revenue, cost, margin: revenue - cost };
  };
  const body = () => {
    if (st.done) return `<div class="b3-flow__done">${icon('check')}<h3>Demo sale recorded locally</h3><p class="small">Nothing was saved, and your stock did not change.</p>${timeline('confirmed', { compact: true })}<button type="button" class="btn btn--primary" data-sell="restart">New sale</button></div>`;
    const sel = selected();
    switch (st.step) {
      case 0: return `<p class="small">Choose what the customer is buying.</p><div class="b3-pick">${PRODUCTS.map((p) => `<label class="b3-pick__item"><input type="checkbox" value="${p.sku}"${st.cart[p.sku] !== undefined ? ' checked' : ''} data-sell-pick> <span><strong>${esc(p.name)}</strong><span class="caption"> · ${money(p.price)} · ${sellable[p.sku]} in stock</span></span></label>`).join('')}</div>`;
      case 1: return `<p class="small">How many of each?</p><ul class="list">${sel.map((sku) => `<li class="list__row"><span>${esc(findProduct(sku).name)} <span class="caption">(${sellable[sku]} available)</span></span><input class="input b3-num" type="number" min="1" max="${Math.max(1, sellable[sku])}" value="${sanitizeQty(st.cart[sku])}" data-sell-qty="${sku}" aria-label="${esc(findProduct(sku).name)} quantity"></li>`).join('')}</ul>`;
      case 2: return `<p class="small">Price preview. Retail is suggested; resale price policy is pending Owner review.</p><ul class="list">${sel.map((sku) => { const m = simulateMargin({ retail: findProduct(sku).price, tier, resalePrice: priceOf(sku), qty: st.cart[sku] }); return `<li class="list__row b3-price-row"><div class="list__main"><div class="list__title">${esc(findProduct(sku).name)} × ${sanitizeQty(st.cart[sku])}</div><div class="list__meta">Your cost ${money(m.unitCost)} · margin ${money(m.perUnit)}/unit (${pct(m.marginRate)})${m.aboveRetail ? ' · above retail: needs policy review' : ''}</div></div><label class="visually-hidden" for="sp-${sku}">Selling price for ${esc(findProduct(sku).name)}</label><input id="sp-${sku}" class="input b3-num" type="number" min="0" step="1000" value="${priceOf(sku)}" data-sell-price="${sku}"></li>`; }).join('')}</ul>`;
      case 3: return `<div class="field"><label for="sell-cust">Customer (reuse saved)</label><select id="sell-cust" class="select"><option value="">Choose a customer…</option>${customers.map((c) => `<option value="${c.id}"${c.id === st.customer ? ' selected' : ''}>${esc(c.name)} · ${esc(c.city)}</option>`).join('')}</select></div><p class="caption">Address and phone are prefilled from the saved profile (demo). ${demoButton('Add new customer', { action: 'Add customer', size: 'sm' })}</p>`;
      default: {
        const t = totals(); const c = customers.find((x) => x.id === st.customer);
        return `<dl class="b3-kv"><div><dt>Customer</dt><dd>${esc(c?.name ?? '—')}</dd></div><div><dt>Items</dt><dd>${esc(linesLabel(sel.map((s) => ({ sku: s, qty: sanitizeQty(st.cart[s]) }))))}</dd></div><div><dt>Customer pays</dt><dd>${money(t.revenue)}</dd></div><div><dt>Your stock cost</dt><dd>${money(t.cost)}</dd></div><div class="is-total"><dt>Your margin</dt><dd>${money(t.margin)}</dd></div></dl><p class="caption">Margin is your resale profit, not an ESSENCE commission. No referral commission applies to your own sales (no stacking).</p>`;
      }
    }
  };
  const canNext = () => (st.step === 0 ? selected().length > 0 : st.step === 3 ? !!st.customer : true);
  const flow = () => `<ol class="b3-steps" aria-label="Sale steps">${SELL_STEPS.map((s, i) => `<li class="${i < st.step ? 'is-done' : i === st.step ? 'is-current' : ''}"${i === st.step ? ' aria-current="step"' : ''}><span>${i + 1}</span>${s}</li>`).join('')}</ol>
    <div class="b3-flow__body" id="sell-body"><h3 class="b3-flow__title" tabindex="-1">${st.done ? 'Done' : SELL_STEPS[st.step]}</h3>${body()}</div>
    ${st.done ? '' : `<div class="b3-flow__foot"><button type="button" class="btn btn--ghost" data-sell="back"${st.step ? '' : ' disabled'}>Back</button>
      <button type="button" class="btn btn--primary" data-sell="next"${canNext() ? '' : ' disabled'}>${st.step === 4 ? 'Confirm demo sale' : 'Continue'}</button></div>`}`;
  const history = PARTNER_SALES[portal.id].map((o) => {
    const retail = o.lines.reduce((a, l) => a + findProduct(l.sku).price * l.qty, 0);
    const sellAt = Math.round(retail * (1 - o.resaleRate));
    const cost = draftOrder(o.lines, tier).total;
    return { id: o.id, date: o.date, customer: o.customer, items: linesLabel(o.lines), revenue: money(sellAt), margin: money(sellAt - cost), status: stateCell(o.state) };
  });
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: portal.id === 'agent' ? 'Sell from your own stock in five quick steps: products, quantity, price preview, customer and review. One main action per step; nothing is saved.' : 'Record B2B sales from your stock with tier-aware cost and margin preview. Nothing is saved.',
      actions: `${askAiButton('Draft a sale for my best customer', 'Partner Copilot')}` })}
      ${demoBanner('Customers, prices and margins are illustrative. No order or stock movement is created.')}
      <div class="section grid grid--split b3-sell">
        <section class="card b3-flow" aria-labelledby="sell-title"><div class="card__head"><h2 class="card__title" id="sell-title">${portal.id === 'agent' ? 'New customer sale' : 'New B2B sale'}</h2><span class="pill pill--demo">DEMO</span></div><div id="sell-flow">${flow()}</div></section>
        <section class="card" aria-labelledby="sell-sum"><div class="card__head"><h2 class="card__title" id="sell-sum">This period (sample)</h2></div>
          <div class="grid grid--2">${metricCard({ label: 'Sales', value: String(history.length), note: 'Last 7 days' })}${metricCard({ label: 'Your tier cost', value: pct(1 - tier.rate), note: 'of retail' })}</div>
          <p class="caption" style="margin-top:12px">At retail price your margin is ${pct(tier.rate)} of the selling price. Promotions or a lower resale price reduce it.</p></section>
      </div>
      <section class="section card" aria-labelledby="sell-hist"><div class="card__head"><h2 class="card__title" id="sell-hist">Recent sales</h2></div>
        ${table({ caption: 'Your recent sales with margin (demo)', rows: history, columns: [{ key: 'id', label: 'Sale' }, { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' }, { key: 'items', label: 'Items' }, { key: 'revenue', label: 'Revenue', num: true }, { key: 'margin', label: 'Your margin', num: true }, { key: 'status', label: 'Status' }] })}
      </section>
      ${b3Footer()}`,
    mount(root) {
      const box = root.querySelector('#sell-flow');
      const redraw = (focusTitle = true) => { box.innerHTML = flow(); if (focusTitle) box.querySelector('.b3-flow__title')?.focus(); };
      box.addEventListener('change', (e) => {
        const t = e.target;
        if (t.matches('[data-sell-pick]')) { if (t.checked) st.cart[t.value] = 1; else { delete st.cart[t.value]; delete st.price[t.value]; } }
        if (t.matches('[data-sell-qty]')) st.cart[t.dataset.sellQty] = Math.min(sanitizeQty(t.value), Math.max(1, sellable[t.dataset.sellQty]));
        if (t.matches('[data-sell-price]')) st.price[t.dataset.sellPrice] = Math.max(0, Math.round(Number(t.value) || 0));
        if (t.id === 'sell-cust') st.customer = t.value;
        const id = t.id || null; const val = t.dataset.sellQty || t.dataset.sellPrice;
        redraw(false);
        (id ? box.querySelector(`#${CSS.escape(id)}`) : box.querySelector(`[data-sell-qty="${val}"],[data-sell-price="${val}"],[data-sell-pick][value="${t.value}"]`))?.focus();
      });
      box.addEventListener('click', (e) => {
        const a = e.target.closest('[data-sell]')?.dataset.sell;
        if (!a) return;
        if (a === 'back') st.step = Math.max(0, st.step - 1);
        if (a === 'next') { if (st.step === 4) { st.done = true; toast('Demo sale confirmed locally. Nothing was saved.'); } else st.step += 1; }
        if (a === 'restart') Object.assign(st, { step: 0, cart: {}, price: {}, customer: '', done: false });
        redraw();
      });
    },
  };
}

/* ============================ Customers ============================ */
export function partnerCustomersView({ portal, module }) {
  const b2b = portal.id === 'distributor';
  const list = b2b ? B2B_CUSTOMERS : SELLER_CUSTOMERS;
  const rows = list.map((c) => ({ name: c.name, city: c.city, type: b2b ? c.type : c.segment, orders: c.orders, ltv: money(c.ltv), last: c.last, status: c.orders >= 5 ? { label: 'Key account', tone: 'gold' } : { label: 'Active', tone: 'success' } }));
  const dt = filterableTable({ caption: `${b2b ? 'B2B customers' : 'Your customers'} (demo)`, rows, columns: [{ key: 'name', label: 'Customer' }, { key: 'city', label: 'City' }, { key: 'type', label: b2b ? 'Type' : 'Segment' }, { key: 'orders', label: 'Orders', num: true }, { key: 'ltv', label: 'Purchases', num: true }, { key: 'last', label: 'Last order' }, { key: 'status', label: 'Status' }] });
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: b2b ? 'Stores, salons and downline agents you supply. Customer data is saved once and reused when you record a sale.' : 'Your own customers, reused in the sale flow so details are typed once.',
      actions: `<a class="btn btn--primary" href="#/${portal.id}/${b2b ? 'sales' : 'orders'}">${icon('plus')}<span>New sale</span></a>${askAiButton('Who should I follow up with this week?', 'Partner Copilot')}` })}
      ${demoBanner('Customer names are fictional.')}
      <section class="section card" aria-labelledby="pc"><div class="card__head"><h2 class="card__title" id="pc">Customers</h2></div>${dt.render()}</section>
      ${b3Footer()}`,
    mount: (root) => dt.mount(root),
  };
}

/* ============================ Targets & margin simulator ============================ */
export function partnerTargetsView({ portal, module }) {
  const tier = tierOf(portal); const prof = profileOf(portal);
  const pace = targetPace({ achieved: prof.quarterAchieved, target: prof.quarterTarget, dayOfQuarter: prof.dayOfQuarter });
  const sim = () => {
    const sku = document.getElementById('ms-sku')?.value ?? 'YLS-RIT-CMP';
    const p = findProduct(sku);
    return { p, qty: Number(document.getElementById('ms-qty')?.value ?? 10), price: Number(document.getElementById('ms-price')?.value ?? p.price) };
  };
  const simOut = ({ p, qty, price }) => {
    const m = simulateMargin({ retail: p.price, tier, resalePrice: price, qty });
    return `<dl class="b3-kv"><div><dt>Your unit cost (${pct(tier.rate)} off)</dt><dd>${money(m.unitCost)}</dd></div><div><dt>Capital needed</dt><dd>${money(m.capital)}</dd></div><div><dt>Margin per unit</dt><dd>${money(m.perUnit)} (${pct(m.marginRate)})</dd></div><div class="is-total"><dt>Total margin for ${sanitizeQty(qty)} units</dt><dd>${money(m.total)}</dd></div></dl>
      ${m.aboveRetail ? '<p class="caption b3-warn">Selling above retail needs resale-price policy review.</p>' : ''}${m.perUnit < 0 ? '<p class="caption b3-warn">This price is below your cost.</p>' : ''}`;
  };
  return {
    html: `${pageHead({ portal, module, badge: BADGE, description: 'Quarterly target, pace and tier status, plus a margin simulator. Figures are simulated, not actual performance.',
      actions: `${askAiButton('How can I reach my quarterly target?', 'Partner Copilot')}` })}
      ${demoBanner('Targets and achievements are sample values for Q1 2027. Tier rates are planning inputs pending Owner approval.')}
      <section class="section grid grid--4" aria-label="Target summary">
        ${metricCard({ label: 'Q1 target (purchases)', value: moneyShort(prof.quarterTarget), note: 'Sample' })}
        ${metricCard({ label: 'Achieved', value: moneyShort(prof.quarterAchieved), note: `${pct(pace.ratio)} of target` })}
        ${metricCard({ label: 'Projected at this pace', value: moneyShort(pace.projected), note: `Day ${prof.dayOfQuarter} of 90` })}
        ${metricCard({ label: 'Status', value: pace.onTrack ? 'On track' : 'Behind pace', note: `${money(pace.gap)} to go` })}
      </section>
      <div class="section grid grid--split">
        <section class="card" aria-labelledby="tg-chart"><div class="card__head"><h2 class="card__title" id="tg-chart">Purchases by month</h2><span class="caption">Rp juta · Q1 2027 · DEMO</span></div>
          ${barChart({ labels: QUARTER_MONTHS.map((m, i) => (i === 2 ? `${m} (to date)` : m)), values: QUARTER_SERIES[portal.id], unit: ' jt', title: 'Partner purchases by month, Rp juta, Q1 2027 (demo)', highlightLast: true })}
          <div class="progress" role="progressbar" aria-label="Quarter target progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pace.ratio * 100)}"><span style="width:${Math.round(pace.ratio * 100)}%"></span></div>
          <p class="caption">Expected by today: ${pct(pace.expected)} · achieved ${pct(pace.ratio)}.</p></section>
        ${tierCard(portal)}
      </div>
      <section class="section card" aria-labelledby="ms"><div class="card__head"><div><div class="eyebrow">Calculator</div><h2 class="card__title" id="ms">Margin simulator</h2></div><span class="pill pill--demo">DEMO</span></div>
        <div class="b3-sim">
          <div class="field"><label for="ms-sku">Product</label><select id="ms-sku" class="select">${PRODUCTS.map((p) => `<option value="${p.sku}"${p.sku === 'YLS-RIT-CMP' ? ' selected' : ''}>${esc(p.name)} · ${money(p.price)}</option>`).join('')}</select></div>
          <div class="field"><label for="ms-qty">Units</label><input id="ms-qty" class="input" type="number" min="1" max="999" value="10"></div>
          <div class="field"><label for="ms-price">Your selling price</label><input id="ms-price" class="input" type="number" min="0" step="1000" value="799000"></div>
        </div>
        <div id="ms-out" aria-live="polite">${simOut({ p: findProduct('YLS-RIT-CMP'), qty: 10, price: 799000 })}</div>
        <p class="caption">Excludes shipping, tax, promotions and returns. Dropship sellers earn 15% commission instead and are not modelled here.</p>
      </section>
      ${b3Footer()}`,
    mount(root) {
      const out = root.querySelector('#ms-out');
      root.querySelector('#ms-sku').addEventListener('change', (e) => { root.querySelector('#ms-price').value = findProduct(e.target.value).price; out.innerHTML = simOut(sim()); });
      ['#ms-qty', '#ms-price'].forEach((s) => root.querySelector(s).addEventListener('input', () => { out.innerHTML = simOut(sim()); }));
    },
  };
}

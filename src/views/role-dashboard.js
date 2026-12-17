/**
 * Role dashboard (Batch-5 role demo): replaces the portal overview with a workspace tailored to the
 * active role — hero, KPIs, a focus panel, work queue, quick actions, access preview and AI prompts.
 */
import { MONTHLY_PLAN_MILLIONS, MONTHS } from '../data/plan.js';
import { PRODUCTS } from '../data/catalog.js';
import { findTier, partnerPrice } from '../data/partners.js';
import { money, pct } from '../data/format.js';
import { dataset } from '../data/demo.js';
import { roleDataset } from '../data/role-demo.js';
import { SCOPES } from '../data/roles.js';
import { modulesFor } from '../app/role-context.js';
import { esc } from '../ui/dom.js';
import { icon, heroArt } from '../ui/icons.js';
import { demoBanner, demoPill, metricCard, pageFooter, pill } from '../ui/components.js';
import { barChart } from '../ui/chart.js';
import { accessCard, actionButton, roleTiles } from './role-widgets.js';

export function roleDashboard({ portal, role, module }) {
  const mods = modulesFor(portal, role);
  const queue = roleDataset(role.queue, { seedTasks: module?.seedTasks, prefix: role.tier === 'dropship' ? 'DS' : 'PO' });
  const queueRes = mods.find((m) => m.dataset === role.queue)?.resource ?? role.quick[0].resource;
  return {
    html: `
  <section class="hero hero--role" aria-labelledby="page-title">
    <div>
      <div class="eyebrow">${esc(portal.name)} · ${esc(role.name)}</div>
      <h1 id="page-title" tabindex="-1">${esc(module?.dashboard ? module.name : `${role.name} workspace`)}</h1>
      <p>${esc(role.summary)}</p>
      <div class="row" style="gap:8px;margin-top:8px">${pill(`Scope: ${SCOPES[role.scope].label}`, 'gold')}${demoPill('PROPOSED ROLE · DEMO')}</div>
      <div class="hero__actions">
        <button type="button" class="btn btn--primary" data-action="open-ai">${icon('sparkles')}<span>Ask ESSENCE AI</span></button>
        <a class="btn btn--secondary" href="#/${portal.id}/permissions">${icon('shield')}<span>My permissions</span></a>
      </div>
    </div>
    ${heroArt}
  </section>

  ${role.density === 'touch' ? `<div class="section">${focusPanel(portal, role)}</div>` : ''}
  <div class="section">${demoBanner('Figures are illustrative samples for this proposed role, not real business results.')}</div>

  <section class="section grid grid--4" aria-label="Key figures for ${esc(role.name)}">${role.metrics.map(metricCard).join('')}</section>

  <section class="section card" aria-labelledby="qa-title">
    <div class="card__head"><div><div class="eyebrow">Quick actions</div><h2 class="card__title" id="qa-title">What you can start</h2></div>
      <div class="legend" style="margin:0"><span>${icon('plus', { size: 12 })} direct draft</span><span>${icon('shield', { size: 12 })} needs approval</span><span>${icon('lock', { size: 12 })} not permitted</span></div></div>
    <div class="quick-actions">${role.quick.map((q, i) => actionButton(role, q, { variant: i === 0 ? 'primary' : 'secondary' })).join('')}</div>
  </section>

  <div class="section grid grid--split">
    ${role.density === 'touch' ? smartWorkflow() : focusPanel(portal, role)}
    ${accessCard(portal, role, mods.length)}
  </div>

  <section class="section card" aria-labelledby="queue-title">
    <div class="card__head"><div><div class="eyebrow">My work queue</div><h2 class="card__title" id="queue-title">${esc(queue.title)}</h2></div>${demoPill()}</div>
    <ul class="list">${queue.rows.slice(0, 5).map((r, i) => { const k = queue.columns; return `<li class="list__row">
      <div class="list__main"><div class="list__title">${esc(r[k[0].key])}</div><div class="list__meta">${esc(String(r[k[1].key]))} · ${esc(String(r[k[2].key]))}</div></div>
      <div class="row" style="flex-wrap:nowrap">${r.status ? pill(r.status.label, r.status.tone) : ''}
      <button type="button" class="btn btn--ghost btn--sm" data-action="role-detail" data-dataset="${esc(role.queue)}" data-index="${i}" data-resource="${esc(queueRes)}"${module?.seedTasks ? ` data-seed="${esc(module.seedTasks)}"` : ''} aria-label="View ${esc(String(r[k[0].key]))}">View</button></div></li>`; }).join('')}</ul>
  </section>

  <div class="section grid grid--split">
    <section class="card" aria-labelledby="mods-title">
      <div class="card__head"><div><div class="eyebrow">Your menu</div><h2 class="card__title" id="mods-title">Role-specific modules</h2></div></div>
      <ul class="list">${mods.slice(1).map((m) => `<li class="list__row"><div class="row" style="gap:12px;flex-wrap:nowrap;min-width:0"><span class="tile__icon" style="width:34px;height:34px">${icon(m.icon)}</span>
        <div class="list__main"><div class="list__title">${esc(m.name)}</div></div></div><a class="btn btn--secondary btn--sm" href="#/${portal.id}/${m.id}" aria-label="Open ${esc(m.name)}">Open</a></li>`).join('')}</ul>
    </section>
    <section class="card" aria-labelledby="ai-sugg-title">
      <div class="card__head"><div><div class="eyebrow">AI-native · contextual</div><h2 class="card__title" id="ai-sugg-title">Ask about your work</h2></div>${demoPill('SIMULATED AI')}</div>
      <p class="small" style="margin-bottom:16px">Prompts change with the active role. The copilot is scripted and cannot read or write business data.</p>
      <div class="chips">${role.ai.map((s) => `<button type="button" class="chip" data-action="open-ai" data-prompt="${esc(s)}">${icon('sparkles', { size: 12 })} ${esc(s)}</button>`).join('')}</div>
    </section>
  </div>

  ${roleTiles(portal, role)}
  ${pageFooter()}`,
    mount: role.focus === 'pos' ? mountPos : undefined,
  };
}

function focusPanel(portal, role) {
  if (role.focus === 'plan') {
    return `<section class="card" aria-labelledby="plan-title">
      <div class="card__head"><div><div class="eyebrow">Illustrative data</div><h2 class="card__title" id="plan-title">2027 Revenue Plan</h2></div>${demoPill('PLANNING SCENARIO')}</div>
      ${barChart({ labels: MONTHS.map((m) => m[0] + m.slice(1, 3)), values: MONTHLY_PLAN_MILLIONS, unit: ' jt', title: '2027 monthly net revenue plan, IDR millions (demo)', highlightLast: true })}
      <p class="caption" style="margin-top:8px">Target Rp2 miliar net revenue — a planning scenario, not actual sales.</p></section>`;
  }
  if (role.focus === 'stock') {
    const ds = dataset('stock', { scale: 4 });
    return `<section class="card" aria-labelledby="stock-title">
      <div class="card__head"><div><div class="eyebrow">Sample stock health</div><h2 class="card__title" id="stock-title">Inventory snapshot</h2></div>${demoPill()}</div>
      <ul class="list">${ds.rows.slice(0, 6).map((r) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(r.name)}</div><div class="list__meta">${esc(r.sku)} · ${esc(r.location)}</div></div>
        <div class="row" style="flex-wrap:nowrap"><span class="small">${r.onHand} pcs</span>${pill(r.status.label, r.status.tone)}</div></li>`).join('')}</ul></section>`;
  }
  if (role.focus === 'tier') {
    const tier = findTier(role.tier);
    const sample = [PRODUCTS[0], PRODUCTS[2], PRODUCTS[6]];
    const comm = tier.kind === 'commission';
    return `<section class="card" aria-labelledby="tier-title">
      <div class="card__head"><div><div class="eyebrow">Your partner tier (demo)</div><h2 class="card__title" id="tier-title">${esc(tier.name)}${tier.proposed ? ' <span class="caption">(proposed)</span>' : ''}</h2></div>
        ${pill(comm ? `${pct(tier.rate)} commission` : `${pct(tier.rate)} discount`, 'gold')}</div>
      <ul class="list">${sample.map((p) => { const { price, earn } = partnerPrice(p.price, tier); return `<li class="list__row"><div class="list__main"><div class="list__title">${esc(p.name)}</div><div class="list__meta">Retail ${money(p.price)}</div></div>
        <div style="text-align:right"><div class="list__title">${comm ? `+${money(earn)}` : money(price)}</div><div class="list__meta">${comm ? 'Commission' : `Margin ${money(earn)}`}</div></div></li>`; }).join('')}</ul>
      <p class="caption" style="margin-top:12px">${comm ? 'No stock needed. Commission is never combined with a wholesale discount or promotion.' : `Minimum initial purchase ${money(tier.minPurchase)}, cumulative within 30 days. Partner price is not combined with promotions.`} Prices need transaction-level validation in the future backend.</p>
    </section>`;
  }
  if (role.focus === 'pos') {
    return `<section class="card" aria-labelledby="pos-title">
      <div class="card__head"><div><div class="eyebrow">Touch point of sale · demo</div><h2 class="card__title" id="pos-title">Quick sale</h2></div>${demoPill()}</div>
      <div class="pos-grid">${PRODUCTS.map((p) => `<button type="button" class="pos-tile" data-sku="${p.sku}"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></button>`).join('')}</div>
      <div class="pos-basket" aria-live="polite" id="pos-basket"><span class="small">Basket is empty. Tap a product.</span></div>
      <div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" id="pos-clear">Clear</button>
        <button type="button" class="btn btn--primary btn--sm" data-action="role-draft" data-resource="pos" data-act="create" data-label="Checkout">${icon('register')}<span>Checkout (preview)</span></button></div>
      <p class="caption" style="margin-top:8px">The basket lives only in this page. No payment, receipt or stock movement is created.</p>
    </section>`;
  }
  return smartWorkflow();
}

function smartWorkflow() {
  return `<section class="card" aria-labelledby="focus-title">
    <div class="card__head"><div><div class="eyebrow">Today</div><h2 class="card__title" id="focus-title">Smart workflow</h2></div>${demoPill('PREVIEW')}</div>
    <ul class="list">
      <li class="list__row"><span>1. One-time input</span>${pill('Preview')}</li>
      <li class="list__row"><span>2. Validation & business rules</span>${pill('Preview')}</li>
      <li class="list__row"><span>3. Human approval where required</span>${pill('Preview')}</li>
      <li class="list__row"><span>4. Execution & audit</span>${pill('Not live', 'warn')}</li>
    </ul>
    <p class="caption" style="margin-top:12px">Your work queue below shows synthetic records in your data scope only.</p></section>`;
}

function mountPos(root) {
  const basket = new Map();
  const out = root.querySelector('#pos-basket');
  const draw = () => {
    if (!basket.size) { out.innerHTML = '<span class="small">Basket is empty. Tap a product.</span>'; return; }
    let total = 0;
    out.innerHTML = `<ul class="list">${[...basket.values()].map(({ p, q }) => { total += p.price * q; return `<li class="list__row"><span>${esc(p.name)} × ${q}</span><strong>${money(p.price * q)}</strong></li>`; }).join('')}
      <li class="list__row"><span><strong>Total (demo)</strong></span><strong>${money(total)}</strong></li></ul>`;
  };
  root.querySelectorAll('.pos-tile').forEach((b) => b.addEventListener('click', () => {
    const p = PRODUCTS.find((x) => x.sku === b.dataset.sku);
    const cur = basket.get(p.sku) ?? { p, q: 0 };
    basket.set(p.sku, { p, q: cur.q + 1 });
    draw();
  }));
  root.querySelector('#pos-clear')?.addEventListener('click', () => { basket.clear(); draw(); });
}

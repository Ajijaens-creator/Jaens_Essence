import { PORTALS } from '../data/portals.js';
import { MONTHLY_PLAN_MILLIONS, MONTHS } from '../data/plan.js';
import { PRODUCTS } from '../data/catalog.js';
import { findTier, partnerPrice } from '../data/partners.js';
import { money, pct } from '../data/format.js';
import { dataset } from '../data/demo.js';
import { esc } from '../ui/dom.js';
import { icon, heroArt } from '../ui/icons.js';
import { askAiButton, demoBanner, demoPill, metricCard, pageFooter, pill } from '../ui/components.js';
import { barChart } from '../ui/chart.js';
import { suggestions } from '../app/ai-mock.js';

export function overview({ portal }) {
  return `
  <section class="hero" aria-labelledby="page-title">
    <div>
      <div class="eyebrow">ESSENCE · ${esc(portal.name)} portal</div>
      <h1 id="page-title" tabindex="-1">Beautifully intelligent business.</h1>
      <p>${esc(portal.tagline)} You are viewing the ${esc(portal.name.toLowerCase())} workspace as <strong>${esc(portal.role)}</strong>, with sample data only.</p>
      <div class="hero__actions">
        ${askAiButton(null, 'Ask ESSENCE AI', 'primary')}
        <button type="button" class="btn btn--secondary" data-action="open-search">${icon('search')}<span>Find anything</span></button>
      </div>
    </div>
    ${heroArt}
  </section>

  <div class="section">${demoBanner('Metrics below are planning inputs or illustrative samples, not real business results.')}</div>

  <section class="section grid grid--4" aria-label="Key figures">
    ${portal.metrics.map(metricCard).join('')}
  </section>

  <div class="section grid grid--split">
    ${primaryPanel(portal)}
    <section class="card" aria-labelledby="explore-title">
      <div class="card__head"><div><div class="eyebrow">Your workspace</div><h2 class="card__title" id="explore-title">Explore modules</h2></div></div>
      <ul class="list">
        ${portal.modules.slice(1).map((m) => `<li class="list__row">
          <div class="row" style="gap:12px;flex-wrap:nowrap;min-width:0"><span class="tile__icon" style="width:34px;height:34px">${icon(m.icon)}</span>
          <div class="list__main"><div class="list__title">${esc(m.name)}</div><div class="list__meta">${m.kind === 'records' ? 'Demo screen shell · later batch' : 'Interactive demo preview'}</div></div></div>
          <a class="btn btn--secondary btn--sm" href="#/${portal.id}/${m.id}" aria-label="Open ${esc(m.name)}">Open</a></li>`).join('')}
      </ul>
    </section>
  </div>

  <section class="section card" aria-labelledby="ov-ai-title">
    <div class="card__head">
      <div><div class="eyebrow">AI-native</div><h2 class="card__title" id="ov-ai-title">Suggested for you</h2></div>
      ${demoPill('SIMULATED AI')}
    </div>
    <p class="small" style="margin-bottom:16px">One entry point, validated processing, approval for sensitive actions. In Batch 1 the copilot is scripted and cannot read or write business data.</p>
    <div class="chips">${suggestions(portal.id).map((s) => `<button type="button" class="chip" data-action="open-ai" data-prompt="${esc(s)}">${icon('sparkles', { size: 12 })} ${esc(s)}</button>`).join('')}</div>
  </section>

  <section class="section" aria-labelledby="portals-title">
    <div class="row row--between" style="margin-bottom:16px"><h2 id="portals-title" style="font-size:1.5rem">Six connected portals</h2><span class="caption">Single account · contextual role switch (prototype)</span></div>
    <div class="grid grid--3">
      ${PORTALS.map((p) => `<a class="tile" href="#/${p.id}/overview" ${p.id === portal.id ? 'aria-current="true"' : ''}>
        <span class="tile__icon">${icon(p.icon)}</span><strong>${esc(p.name)}</strong><span class="small">${esc(p.role)}</span>
        <span class="tile__more">${p.id === portal.id ? 'You are here' : 'Open workspace →'}</span></a>`).join('')}
    </div>
  </section>
  ${pageFooter()}`;
}

function primaryPanel(portal) {
  if (portal.id === 'management' || portal.id === 'commerce') {
    return `<section class="card" aria-labelledby="plan-title">
      <div class="card__head"><div><div class="eyebrow">Illustrative data</div><h2 class="card__title" id="plan-title">2027 Revenue Plan</h2></div>${demoPill('PLANNING SCENARIO')}</div>
      ${barChart({ labels: MONTHS.map((m) => m[0] + m.slice(1, 3)), values: MONTHLY_PLAN_MILLIONS, unit: ' jt', title: '2027 monthly net revenue plan, IDR millions (demo)', highlightLast: true })}
      <p class="caption" style="margin-top:8px">IDR juta per month. Target total Rp2 miliar — a planning scenario, not actual sales.</p>
    </section>`;
  }
  if (portal.id === 'operations') {
    const ds = dataset('stock', { scale: 4 });
    const low = ds.rows.filter((r) => r.status.label === 'Reorder');
    return `<section class="card" aria-labelledby="stock-title">
      <div class="card__head"><div><div class="eyebrow">Sample stock health</div><h2 class="card__title" id="stock-title">Inventory snapshot</h2></div>${demoPill()}</div>
      <ul class="list">${ds.rows.slice(0, 6).map((r) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(r.name)}</div><div class="list__meta">${esc(r.sku)} · ${esc(r.location)}</div></div>
        <div class="row" style="flex-wrap:nowrap"><span class="small">${r.onHand} pcs</span>${pill(r.status.label, r.status.tone)}</div></li>`).join('')}</ul>
      <p class="caption" style="margin-top:8px">${low.length} sample SKU(s) below reorder point. <a href="#/operations/inventory">Open inventory</a></p>
    </section>`;
  }
  const tier = findTier(portal.tier);
  const sample = [PRODUCTS[0], PRODUCTS[2], PRODUCTS[6]];
  return `<section class="card" aria-labelledby="tier-title">
    <div class="card__head"><div><div class="eyebrow">Your partner tier (demo)</div><h2 class="card__title" id="tier-title">${esc(tier.name)}</h2></div>
      ${pill(tier.kind === 'commission' ? `${pct(tier.rate)} commission` : `${pct(tier.rate)} discount`, 'gold')}</div>
    <ul class="list">${sample.map((p) => { const { price, earn } = partnerPrice(p.price, tier); return `<li class="list__row"><div class="list__main"><div class="list__title">${esc(p.name)}</div><div class="list__meta">Retail ${money(p.price)}</div></div>
      <div style="text-align:right"><div class="list__title">${tier.kind === 'commission' ? `+${money(earn)}` : money(price)}</div><div class="list__meta">${tier.kind === 'commission' ? 'Commission' : `Margin ${money(earn)}`}</div></div></li>`; }).join('')}</ul>
    <div style="margin-top:16px"><div class="row row--between"><span class="small">Quarter progress (sample)</span><span class="small"><strong>62%</strong></span></div>
      <div class="progress" role="progressbar" aria-label="Quarter progress, sample" aria-valuenow="62" aria-valuemin="0" aria-valuemax="100" style="margin-top:8px"><span style="width:62%"></span></div></div>
    <p class="caption" style="margin-top:12px">${tier.kind === 'commission' ? 'Commission is never combined with a wholesale discount.' : `Minimum initial purchase ${money(tier.minPurchase)}, cumulative within 30 days.`} <a href="#/${portal.id}/catalog">See full catalog</a></p>
  </section>`;
}

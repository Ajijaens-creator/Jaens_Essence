/** F03 — Pricing & Margin Simulator: promo + channel discount, target margin, channel margin matrix. */
import { OPS_PRODUCTS, findOpsProduct } from '../../data/operations.js';
import { margin, priceForMargin, productHpp, simulatePrice } from '../../data/operations-calc.js';
import { TIERS } from '../../data/partners.js';
import { $, esc } from '../../ui/dom.js';
import { demoBanner, pill } from '../../ui/components.js';
import { barChart } from '../../ui/chart.js';
import { aiPanel, auditCard, bindOps, formDialog, kv, sectionCard } from '../../ui/ops.js';
import { money, opsFooter, opsHead, pct1, stat } from './common.js';

const CHANNELS = [{ id: 'retail', name: 'Retail (direct)', rate: 0, kind: 'discount' }, ...TIERS];

/** Net revenue per unit and margin for a channel. Commission tiers sell at retail and pay commission. */
function channelEconomics(retail, hpp, ch, promoPct = 0) {
  const promo = retail * (1 - promoPct / 100);
  if (ch.kind === 'commission') { const net = promo - promo * ch.rate; return { price: promo, net, ...margin(net, hpp) }; }
  const s = simulatePrice({ retail, hpp, discountPct: promoPct, channelPct: ch.rate * 100 });
  return { price: s.price, net: s.price, gross: s.gross, ratio: s.ratio };
}

function result(state) {
  const p = findOpsProduct(state.sku);
  const hpp = productHpp(p);
  const ch = CHANNELS.find((c) => c.id === state.channel);
  const e = channelEconomics(p.retail, hpp, ch, state.promo);
  const target = priceForMargin(hpp, state.target / 100);
  const neg = e.gross < 0;
  return `${neg ? '<div class="demo-banner" role="alert"><strong>Loss-making scenario.</strong>&nbsp;Net revenue is below HPP. This would need Owner approval and is shown for simulation only.</div>' : ''}
    <div class="stat-row">${stat('Net per unit', money(e.net))}${stat('Gross profit', money(e.gross), neg ? 'warn' : 'good')}${stat('Gross margin', pct1(e.ratio), neg ? 'warn' : 'good')}</div>
    <div class="margin-gauge" role="img" aria-label="Gross margin ${pct1(e.ratio)}"><span style="width:${Math.max(0, Math.min(100, e.ratio * 100))}%"></span></div>
    ${kv([['Retail (plan)', money(p.retail)], ['After promo', money(p.retail * (1 - state.promo / 100))], [ch.kind === 'commission' ? `Commission (${pct1(ch.rate)})` : `Channel discount (${pct1(ch.rate)})`, ch.rate ? `− ${money(ch.kind === 'commission' ? e.price * ch.rate : e.price / (1 - ch.rate) * ch.rate)}` : '—'], ['Total HPP', money(hpp)], [`Retail needed for ${state.target}% margin (direct)`, money(target)]])}`;
}

export function opsPricing({ portal, module }) {
  const state = { sku: OPS_PRODUCTS[0].sku, channel: 'retail', promo: 0, target: 75 };
  const ratios = OPS_PRODUCTS.map((p) => margin(p.retail, productHpp(p)).ratio);
  const matrix = `<div class="table-wrap" tabindex="0" role="region" aria-label="Margin by channel"><table class="table"><caption>Gross margin by channel, no promo (demo planning prices)</caption>
    <thead><tr><th scope="col">Product</th><th scope="col" class="num">HPP</th>${CHANNELS.map((c) => `<th scope="col" class="num">${esc(c.name)}${c.proposed ? ' *' : ''}</th>`).join('')}</tr></thead>
    <tbody>${OPS_PRODUCTS.map((p) => { const hpp = productHpp(p); return `<tr><th scope="row">${esc(p.name)}</th><td class="num">${money(hpp)}</td>${CHANNELS.map((c) => { const r = channelEconomics(p.retail, hpp, c).ratio; return `<td class="num">${r < 0.5 ? pill(pct1(r), 'warn') : pct1(r)}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>
    <p class="caption" style="margin-top:8px">* Proposed tier pending Owner approval. Highlighted cells are below 50% gross margin (visual cue only, not a business rule). Commission tiers sell at retail and pay commission per order.</p>`;

  return {
    html: `${opsHead({ portal, module, feature: 'F03 Pricing & Margin', description: 'Simulate promotions and partner channel prices against total HPP. Deterministic rules own pricing; the simulator changes nothing.', primary: { label: 'Propose price change', key: 'propose', icon: 'send' }, aiPrompt: 'Explain margin per channel' })}
      ${demoBanner('Simulation only. Prices are planning inputs; partner rates come from the Batch 1 tier table. Any real price change needs Owner approval.')}
      ${sectionCard({ id: 'sim-title', eyebrow: 'Interactive', title: 'Pricing & margin simulator', body: `<div class="sim">
        <form class="ops-form" id="sim-form" novalidate>
          <div class="field"><label for="sim-sku">Product</label><select id="sim-sku" class="select">${OPS_PRODUCTS.map((p) => `<option value="${p.sku}">${esc(p.name)} · ${money(p.retail)}</option>`).join('')}</select></div>
          <div class="field"><label for="sim-ch">Sales channel</label><select id="sim-ch" class="select">${CHANNELS.map((c) => `<option value="${c.id}">${esc(c.name)}${c.rate ? ` · ${c.kind === 'commission' ? 'commission' : 'discount'} ${Math.round(c.rate * 100)}%` : ''}</option>`).join('')}</select></div>
          <div class="range-field"><div class="range-field__top"><label for="sim-promo">Promo discount</label><output id="sim-promo-out" for="sim-promo">0%</output></div><input id="sim-promo" type="range" min="0" max="50" step="5" value="0"></div>
          <div class="range-field"><div class="range-field__top"><label for="sim-target">Target margin</label><output id="sim-target-out" for="sim-target">75%</output></div><input id="sim-target" type="range" min="40" max="90" step="5" value="75"></div>
        </form>
        <div id="sim-result" aria-live="polite">${result(state)}</div></div>` })}
      <div class="grid grid--split section">
        <section class="card" aria-labelledby="mchart"><div class="card__head"><div><div class="eyebrow">Direct retail</div><h2 class="card__title" id="mchart">Gross margin by SKU</h2></div>${pill('% of retail', 'neutral')}</div>
          ${barChart({ labels: OPS_PRODUCTS.map((p) => p.name.replace(' Ritual', '').replace('Body ', '')), values: ratios.map((r) => Math.round(r * 100)), unit: '%', title: 'Gross margin by SKU at retail, percent (demo)' })}</section>
        ${aiPanel({ id: 'ai-price', title: 'AI pricing notes', insights: [
          { tag: 'Insight', tone: 'gold', title: 'Bundles carry the lowest margins', text: 'Gift boxes and individual boxes add cost; bundles still save customers money vs separate items.', prompt: 'Explain bundle HPP and margin' },
          { tag: 'Guardrail', tone: 'neutral', title: 'Discounts never stack with commission', text: 'Batch 1 rule: wholesale discount and dropship commission never apply to one transaction.', prompt: 'Partner tiers' },
        ] }).replace('section card', 'card')}
      </div>
      ${sectionCard({ id: 'matrix-title', eyebrow: 'Channel view', title: 'Margin matrix', body: matrix })}
      ${auditCard('products', { id: 'audit-pricing' })}
      ${opsFooter()}`,
    mount(root) {
      const out = $('#sim-result', root);
      const sync = () => {
        state.sku = $('#sim-sku', root).value; state.channel = $('#sim-ch', root).value;
        state.promo = Number($('#sim-promo', root).value); state.target = Number($('#sim-target', root).value);
        $('#sim-promo-out', root).textContent = `${state.promo}%`; $('#sim-target-out', root).textContent = `${state.target}%`;
        out.innerHTML = result(state);
      };
      $('#sim-form', root).addEventListener('input', sync);
      $('#sim-form', root).addEventListener('submit', (e) => e.preventDefault());
      bindOps(root, {
        propose: () => {
          const p = findOpsProduct(state.sku);
          formDialog({
            title: 'Propose price change', area: 'products', intro: 'Price changes go to the Owner for approval and take effect only after sign-off.',
            values: { sku: p.sku, current: p.retail },
            fields: [{ name: 'sku', label: 'Product', type: 'select', options: OPS_PRODUCTS.map((x) => [x.sku, x.name]), required: true },
              { name: 'newRetail', label: 'Proposed retail', type: 'number', prefix: 'Rp', min: 1000, step: 1000, required: true },
              { name: 'effective', label: 'Effective date', type: 'date', required: true },
              { name: 'reason', label: 'Reason', type: 'textarea', full: true, required: true, placeholder: 'Why is this change needed?' }],
            aiFill: { newRetail: Math.round(priceForMargin(productHpp(p), 0.8) / 1000) * 1000, reason: `Bring ${p.name} to an ~80% gross margin at retail (simulation).` },
            aiHint: 'The copilot proposes a price for an 80% margin from total HPP. You decide.',
            preview: (v) => { const x = findOpsProduct(v.sku) ?? p; if (!v.newRetail) return ''; const m = margin(v.newRetail, productHpp(x)); return kv([['Current retail', money(x.retail)], ['Proposed', money(v.newRetail)], ['Change', `${pct1((v.newRetail - x.retail) / x.retail)}`], ['New gross margin', pct1(m.ratio)]]); },
            validate: (v) => (v.newRetail !== '' && v.newRetail <= productHpp(findOpsProduct(v.sku) ?? p) ? { newRetail: 'Proposed price is below total HPP.' } : {}),
            review: (v) => { const x = findOpsProduct(v.sku); return [['Product', x.name], ['Current', money(x.retail)], ['Proposed', money(v.newRetail)], ['Effective', v.effective], ['Reason', v.reason], ['Approver', 'Owner']]; },
            submitLabel: 'Send to Owner for approval',
          });
        },
      });
    },
  };
}

/** F03 — Bundle Builder & BOM: three ritual recipes, per-component HPP, gift box once, live builder. */
import { INDIVIDUAL_BOX_COST, OPS_BUNDLES, OPS_SINGLES, PACKAGING } from '../../data/operations.js';
import { availableMap, bundleBuildable, bundleCost } from '../../data/operations-calc.js';
import { $, $$, esc } from '../../ui/dom.js';
import { demoBanner, metricCard, pill } from '../../ui/components.js';
import { aiPanel, auditCard, bindOps, formDialog, kv, sectionCard, workflow } from '../../ui/ops.js';
import { money, opsFooter, opsHead, pct1, stat } from './common.js';

const GIFT_OPTIONS = [['0', 'No gift box'], ...PACKAGING.filter((p) => p.sku.startsWith('PKG-GFT')).map((p) => [String(p.unitCost), `${p.name} · ${money(p.unitCost)}`])];

function recipeCard(b, avail) {
  const c = bundleCost(b);
  const buildable = bundleBuildable(b, avail);
  return `<article class="card bom-card">
    <div class="card__head"><div><div class="eyebrow">${esc(b.sku)} · BOM ${esc(b.bomVersion)}</div><h2 class="card__title">${esc(b.name)}</h2></div>${pill(`${b.components.length} items`, 'gold')}</div>
    <ul class="list" aria-label="${esc(b.name)} components">${c.lines.map((l) => `<li class="list__row"><div class="list__main"><div class="list__title">${l.qty} × ${esc(l.name)}</div><div class="list__meta">HPP ${money(l.baseHpp)} + box ${money(l.box)}</div></div><span class="small">${money(l.total)}</span></li>`).join('')}
      <li class="list__row"><div class="list__main"><div class="list__title">1 × Gift box</div><div class="list__meta">Added once per bundle</div></div><span class="small">${money(c.giftBox)}</span></li></ul>
    <div class="bom-card__foot">${kv([['Total HPP', money(c.total)], ['Retail', money(b.retail)], ['Gross margin', `${money(c.gross)} · ${pct1(c.ratio)}`]])}
      <div class="row row--between"><span class="caption">Customer saves ${money(c.savings)} vs separate</span>${pill(`${buildable} buildable`, buildable > 20 ? 'success' : 'warn')}</div>
      <div class="row" style="margin-top:12px"><button type="button" class="btn btn--secondary btn--sm" data-ops="load" data-sku="${esc(b.sku)}">Load in builder</button></div></div>
  </article>`;
}

function builderResult(state, avail) {
  const bom = Object.fromEntries(Object.entries(state.qty).filter(([, q]) => q > 0));
  if (!Object.keys(bom).length) return `<div class="empty" style="padding:24px 8px"><h3>Add components</h3><p class="small">Use + to add products. Each component brings its own individual box; the gift box is added once.</p></div>`;
  const draft = { bom, giftBox: state.giftBox, retail: state.retail || 0 };
  const c = bundleCost(draft);
  const units = Object.values(bom).reduce((a, b) => a + b, 0);
  const buildable = bundleBuildable(draft, avail);
  const err = !state.retail ? 'Enter a retail price to see margin.' : c.total >= state.retail ? `Retail price is below total HPP (${money(c.total)}). This bundle would lose money.` : '';
  return `${err ? `<div class="demo-banner" role="alert">${err}</div>` : ''}
    <div class="stat-row">${stat('Total HPP', money(c.total))}${stat('Gross margin', state.retail ? pct1(c.ratio) : '—', c.ratio < 0 ? 'warn' : 'good')}${stat('Buildable now', `${buildable} sets`, buildable ? null : 'warn')}</div>
    ${kv([['Components', `${units} units · ${money(c.components - INDIVIDUAL_BOX_COST * units)}`], [`Individual boxes (${units} × ${money(INDIVIDUAL_BOX_COST)})`, money(INDIVIDUAL_BOX_COST * units)], ['Gift box (once)', money(c.giftBox)], ['Separate retail value', money(c.retailSum)], ['Customer saving', state.retail ? money(c.retailSum - state.retail) : '—']])}`;
}

export function opsBundles({ portal, module }) {
  const avail = availableMap();
  const state = { qty: Object.fromEntries(OPS_SINGLES.map((p) => [p.sku, 0])), giftBox: 15000, retail: 0 };
  const best = OPS_BUNDLES.map((b) => ({ b, c: bundleCost(b) })).sort((x, y) => y.c.ratio - x.c.ratio)[0];

  const builder = `<div class="builder">
    <div>
      <div class="table-wrap" role="region" aria-label="Bundle components" tabindex="0"><table class="table"><caption>Choose component quantities (demo)</caption>
        <thead><tr><th scope="col">Component</th><th scope="col" class="num">HPP + box</th><th scope="col" class="num">Available</th><th scope="col">Qty</th></tr></thead>
        <tbody>${OPS_SINGLES.map((p) => `<tr><th scope="row"><span class="list__title">${esc(p.name)}</span><br><span class="list__meta">${esc(p.sku)}</span></th>
          <td class="num">${money(p.baseHpp + INDIVIDUAL_BOX_COST)}</td><td class="num">${avail[p.sku] ?? 0}</td>
          <td><span class="qty"><button type="button" data-step="-1" data-sku="${p.sku}" aria-label="Remove one ${esc(p.name)}">−</button><output id="q-${p.sku}" aria-live="polite" aria-label="${esc(p.name)} quantity">0</output><button type="button" data-step="1" data-sku="${p.sku}" aria-label="Add one ${esc(p.name)}">+</button></span></td></tr>`).join('')}</tbody></table></div>
      <div class="form-grid" style="margin-top:16px">
        <div class="field"><label for="bb-gift">Gift box</label><select id="bb-gift" class="select">${GIFT_OPTIONS.map(([v, l]) => `<option value="${v}"${v === '15000' ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="field"><label for="bb-retail">Bundle retail price</label><div class="input-affix"><span>Rp</span><input id="bb-retail" class="input" type="number" inputmode="numeric" min="0" step="1000" placeholder="e.g. 349000"></div></div>
      </div>
    </div>
    <div class="card card--flat" style="background:var(--c-surface-2)"><div class="eyebrow">Live calculation</div><h3 class="card__title" style="font-size:1.125rem;margin:4px 0 8px">Bundle preview</h3>
      <div id="bb-result" aria-live="polite">${builderResult(state, avail)}</div>
      <div class="row" style="margin-top:16px"><button type="button" class="btn btn--ghost btn--sm" data-ops="reset">Reset</button><button type="button" class="btn btn--primary btn--sm" data-ops="review">Review bundle draft</button></div>
    </div>
  </div>`;

  return {
    html: `${opsHead({ portal, module, feature: 'F03 Bundle & BOM', description: 'Bundles consume component units through a Bill of Materials. Each component keeps its individual box; one gift box is added per bundle, so stock and HPP are never double counted.', primary: { label: 'New bundle', key: 'new', icon: 'plus' }, aiPrompt: 'Explain bundle HPP and BOM' })}
      ${demoBanner('BOM is a read-only recipe preview. Stock deduction will use a transactional ledger in a later batch. Bundle composition follows NB-JE-OS-B2-001 (Owner review draft).')}
      <section class="section grid grid--4" aria-label="Bundle summary">
        ${metricCard({ label: 'Ritual bundles', value: String(OPS_BUNDLES.length), note: 'BOM v1.0' })}
        ${metricCard({ label: 'Best margin', value: pct1(best.c.ratio), note: best.b.name })}
        ${metricCard({ label: 'Gift boxes', value: '2 sizes', note: 'Rp30.000 large · Rp15.000 medium' })}
        ${metricCard({ label: 'Complete Ritual buildable', value: `${bundleBuildable(OPS_BUNDLES[0], avail)} sets`, note: 'Limited by scarcest component' })}
      </section>
      <section class="section grid grid--3" aria-label="Bundle recipes">${OPS_BUNDLES.map((b) => recipeCard(b, avail)).join('')}</section>
      ${sectionCard({ id: 'bb-title', eyebrow: 'Interactive', title: 'Bundle Builder', body: builder })}
      <div class="grid grid--split section">
        ${aiPanel({ id: 'ai-bundle', title: 'AI suggestions for bundles', insights: [
          { tag: 'Availability', tone: 'warn', title: 'Shower Ritual is limited by Body Wash', text: 'Body Wash has the lowest available stock among its components. Consider the open PO before promotions.', prompt: 'Which component limits bundle availability?' },
          { tag: 'Rule', tone: 'neutral', title: 'Gift box is counted once', text: 'The builder adds individual boxes per component and exactly one gift box per bundle.', prompt: 'Explain bundle HPP and BOM' },
        ] })}
        <section class="card" aria-labelledby="bb-flow"><div class="card__head"><div><div class="eyebrow">Workflow preview</div><h2 class="card__title" id="bb-flow">Bundle change</h2></div></div>
          ${workflow([{ label: 'Compose BOM', kind: 'human', state: 'current' }, { label: 'AI cost & stock check', kind: 'ai' }, { label: 'Owner price approval', kind: 'approval' }, { label: 'Publish BOM version', kind: 'system' }], 'Bundle change workflow')}</section>
      </div>
      ${auditCard('bundling')}
      ${opsFooter()}`,
    mount(root) {
      const out = $('#bb-result', root);
      const sync = () => {
        for (const [sku, q] of Object.entries(state.qty)) $(`#q-${sku}`, root).textContent = q;
        out.innerHTML = builderResult(state, avail);
      };
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-step]');
        if (!b) return;
        state.qty[b.dataset.sku] = Math.max(0, Math.min(9, state.qty[b.dataset.sku] + Number(b.dataset.step)));
        sync();
      });
      $('#bb-gift', root).addEventListener('change', (e) => { state.giftBox = Number(e.target.value); sync(); });
      $('#bb-retail', root).addEventListener('input', (e) => { state.retail = Number(e.target.value) || 0; sync(); });
      const review = () => {
        const bom = Object.fromEntries(Object.entries(state.qty).filter(([, q]) => q > 0));
        if (!Object.keys(bom).length) { out.innerHTML = `<div class="demo-banner" role="alert">Add at least one component before reviewing.</div>${builderResult(state, avail)}`; return; }
        const c = bundleCost({ bom, giftBox: state.giftBox, retail: state.retail });
        formDialog({
          title: 'New bundle draft', area: 'bundling',
          intro: `${Object.entries(bom).map(([s, q]) => `${q} × ${OPS_SINGLES.find((p) => p.sku === s).name}`).join(' + ')} · total HPP ${money(c.total)}`,
          fields: [{ name: 'name', label: 'Bundle name', required: true, placeholder: 'e.g. Travel Ritual' }, { name: 'sku', label: 'Bundle SKU', required: true, placeholder: 'YLS-RIT-XXX' },
            { name: 'retail', label: 'Retail price', type: 'number', prefix: 'Rp', min: 1000, step: 1000, required: true, value: state.retail || '' }],
          aiFill: { name: 'Travel Ritual', sku: 'YLS-RIT-TRV' },
          validate: (v) => (v.retail !== '' && v.retail <= c.total ? { retail: `Retail must be above total HPP ${money(c.total)}.` } : v.sku && !/^YLS-RIT-[A-Z]{3}$/.test(v.sku) ? { sku: 'Bundle SKU must look like YLS-RIT-ABC.' } : {}),
          review: (v) => [['Bundle', v.name], ['SKU', v.sku], ['Components', Object.entries(bom).map(([s, q]) => `${q}× ${s}`).join(', ')], ['Gift box', money(state.giftBox)], ['Total HPP', money(c.total)], ['Retail', money(v.retail)], ['Margin', pct1((v.retail - c.total) / v.retail)], ['Approval', 'Owner']],
          submitLabel: 'Submit bundle for approval',
        });
      };
      bindOps(root, {
        load: (b) => {
          const src = OPS_BUNDLES.find((x) => x.sku === b.dataset.sku);
          Object.keys(state.qty).forEach((k) => (state.qty[k] = src.bom[k] ?? 0));
          state.giftBox = src.giftBox; state.retail = src.retail;
          $('#bb-gift', root).value = String(src.giftBox);
          $('#bb-retail', root).value = String(src.retail);
          sync();
          $('#bb-title', root).scrollIntoView({ behavior: 'smooth', block: 'start' });
          $$('[data-step="1"]', root)[0]?.focus({ preventScroll: true });
        },
        reset: () => { Object.keys(state.qty).forEach((k) => (state.qty[k] = 0)); state.retail = 0; $('#bb-retail', root).value = ''; sync(); },
        review,
        new: () => { $('#bb-title', root).scrollIntoView({ behavior: 'smooth', block: 'start' }); $$('[data-step="1"]', root)[0]?.focus({ preventScroll: true }); },
      });
    },
  };
}

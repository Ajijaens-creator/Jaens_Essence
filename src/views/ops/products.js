/** F03 — Product & SKU Master: 6 singles + 3 bundles, detail, smart create/edit form, AI Product Copilot. */
import { CATEGORIES, INDIVIDUAL_BOX_COST, OPS_PRODUCTS, OPS_SINGLES, PRODUCT_STATUSES, SUPPLIERS, findOpsProduct, findWarehouse } from '../../data/operations.js';
import { availableMap, bundleBuildable, bundleCost, margin, productHpp, stockBySku } from '../../data/operations-calc.js';
import { esc } from '../../ui/dom.js';
import { demoBanner, metricCard, pill } from '../../ui/components.js';
import { openDialog } from '../../ui/dialog.js';
import { aiPanel, auditCard, bindOps, formDialog, kv, sectionCard, statusPill, workflow } from '../../ui/ops.js';
import { money, opsFooter, opsHead, opsTable, pct1, productCell } from './common.js';

const typeOf = (p) => (p.bom ? 'Bundle' : 'Single');

export function skuForm(product) {
  const editing = Boolean(product);
  formDialog({
    title: editing ? `Edit SKU · ${product.name}` : 'New SKU',
    area: 'products',
    intro: editing ? 'Changes to price or HPP need Owner approval before they reach any portal.' : 'Create a single-product SKU. Bundles are composed in Bundle Builder & BOM.',
    values: editing ? { name: product.name, sku: product.sku, category: product.category, size: product.size, barcode: product.barcode, retail: product.retail, baseHpp: product.baseHpp ?? '', status: product.status, supplier: product.supplier ?? 'SUP-MKL-A' } : {},
    aiFill: editing ? null : { name: 'Hand Cream', sku: 'YLS-HCR-050', category: 'Body Care', size: '50 ml', barcode: '8990000100073', supplier: 'SUP-MKL-A', status: 'Draft' },
    aiHint: 'Type a product idea; the copilot drafts SKU code, category and barcode from naming rules (demo).',
    fields: [
      { name: 'name', label: 'Product name', required: true, placeholder: 'e.g. Hand Cream' },
      { name: 'sku', label: 'SKU code', required: true, placeholder: 'YLS-XXX-000', hint: 'Format YLS-AAA-000. Stable once published.' },
      { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, required: true, placeholder: 'Choose…' },
      { name: 'size', label: 'Size', required: true, placeholder: 'e.g. 100 ml' },
      { name: 'retail', label: 'Retail price', type: 'number', min: 1000, step: 1000, required: true, prefix: 'Rp' },
      { name: 'baseHpp', label: 'Base HPP (excl. box)', type: 'number', min: 0, step: 250, required: true, prefix: 'Rp', hint: `Individual box Rp${INDIVIDUAL_BOX_COST.toLocaleString('id-ID')} is added automatically.` },
      { name: 'barcode', label: 'Barcode (EAN-13)', placeholder: '13 digits' },
      { name: 'supplier', label: 'Supplier', type: 'select', options: SUPPLIERS.map((s) => [s.id, s.name]) },
      { name: 'status', label: 'Status', type: 'select', options: PRODUCT_STATUSES, value: 'Draft' },
    ],
    validate: (v) => {
      const e = {};
      if (v.sku && !/^YLS-[A-Z]{3}-\d{3}$/.test(v.sku)) e.sku = 'SKU code must look like YLS-ABC-123.';
      else if (v.sku && !editing && findOpsProduct(v.sku)) e.sku = `SKU ${v.sku} already exists.`;
      if (v.barcode && !/^\d{13}$/.test(v.barcode)) e.barcode = 'Barcode must be 13 digits.';
      if (v.retail !== '' && v.baseHpp !== '' && v.baseHpp + INDIVIDUAL_BOX_COST >= v.retail) e.baseHpp = 'Total HPP must be lower than the retail price.';
      return e;
    },
    preview: (v) => {
      if (v.retail === '' || v.baseHpp === '' || v.retail == null || v.baseHpp == null) return '<p class="caption">Enter retail price and base HPP to preview total HPP and margin.</p>';
      const hpp = Number(v.baseHpp) + INDIVIDUAL_BOX_COST;
      const m = margin(Number(v.retail), hpp);
      return kv([['Base HPP', money(v.baseHpp)], ['Individual box', money(INDIVIDUAL_BOX_COST)], ['Total HPP', money(hpp)], ['Gross margin', `${money(m.gross)} · ${pct1(m.ratio)}`]]);
    },
    review: (v) => [['Product', v.name], ['SKU', v.sku], ['Category', v.category], ['Size', v.size], ['Retail', money(v.retail)], ['Total HPP', money(Number(v.baseHpp) + INDIVIDUAL_BOX_COST)], ['Status', v.status || 'Draft'], ['Approval', 'Owner (price & HPP)']],
    submitLabel: editing ? 'Submit change for approval' : 'Submit SKU for approval',
  });
}

function detail(p) {
  const hpp = productHpp(p);
  const m = margin(p.retail, hpp);
  let body;
  if (p.bom) {
    const c = bundleCost(p);
    const buildable = bundleBuildable(p, availableMap());
    body = `${kv([['Retail', money(p.retail)], ['Components (HPP + boxes)', money(c.components)], ['Gift box (once)', money(c.giftBox)], ['Total HPP', money(c.total)], ['Gross margin', `${money(m.gross)} · ${pct1(m.ratio)}`], ['Customer saving vs separate', money(c.savings)], ['Buildable now (all warehouses)', `${buildable} sets`]])}
      <h3 class="small" style="margin:12px 0 4px">Bill of materials · ${esc(p.bomVersion)}</h3>
      <ul class="list">${c.lines.map((l) => `<li class="list__row"><span class="list__title">${l.qty} × ${esc(l.name)}</span><span class="small">${money(l.total)}</span></li>`).join('')}</ul>`;
  } else {
    const s = stockBySku()[p.sku];
    body = `${kv([['Retail', money(p.retail)], ['Base HPP', money(p.baseHpp)], ['Individual box', money(INDIVIDUAL_BOX_COST)], ['Total HPP', money(hpp)], ['Gross margin', `${money(m.gross)} · ${pct1(m.ratio)}`], ['Barcode', esc(p.barcode)], ['Reorder point', `${p.reorderPoint} units`]])}
      <h3 class="small" style="margin:12px 0 4px">Stock by warehouse (demo)</h3>
      <ul class="list">${(s?.lots ?? []).map((l) => `<li class="list__row"><span class="list__title">${esc(findWarehouse(l.wh).name)} · ${esc(l.lot)}</span><span class="small">${l.onHand - l.reserved} available · exp ${esc(l.expiry)}</span></li>`).join('') || '<li class="list__row small">No stock recorded.</li>'}</ul>
      ${p.note ? `<div class="demo-banner" role="note" style="margin-top:12px"><div><strong>Owner review:</strong> ${esc(p.note)}</div></div>` : ''}`;
  }
  openDialog({
    title: `${p.name} · ${p.sku}`, wide: true,
    body: `<div class="row" style="gap:8px;margin-bottom:8px">${statusPill(p.status)}${pill(typeOf(p), p.bom ? 'gold' : 'neutral')}${pill(p.category)}${pill(p.size)}</div>
      ${body}
      <div class="dialog-actions"><button type="button" class="btn btn--ghost" data-action="open-ai" data-prompt="${esc(`Explain HPP and margin for ${p.name}`)}">Ask AI about this SKU</button>
        <div class="row"><button type="button" class="btn btn--ghost" data-action="close-layer">Close</button>${p.bom ? '<a class="btn btn--secondary" href="#/operations/bundling">Open BOM</a>' : '<button type="button" class="btn btn--primary" data-edit>Edit SKU</button>'}</div></div>`,
    onMount(b) { b.querySelector('[data-edit]')?.addEventListener('click', () => skuForm(p)); },
  });
}

export function opsProducts({ portal, module }) {
  const rows = OPS_PRODUCTS.map((p) => { const hpp = productHpp(p); return { ...p, type: typeOf(p), hpp, ratio: margin(p.retail, hpp).ratio }; });
  const avg = rows.reduce((a, r) => a + r.ratio, 0) / rows.length;
  const lowest = [...rows].sort((a, b) => a.ratio - b.ratio)[0];
  const drafts = rows.filter((r) => r.status === 'Draft');
  const dt = opsTable({
    caption: 'Product master — Your Love Scent (demo)',
    rows,
    search: (r) => `${r.name} ${r.sku} ${r.category} ${r.type} ${r.size}`,
    filters: [{ key: 'category', label: 'Category', options: CATEGORIES }, { key: 'type', label: 'Type', options: ['Single', 'Bundle'] }, { key: 'status', label: 'Status', options: PRODUCT_STATUSES }],
    columns: [
      { key: 'name', label: 'Product', render: (r) => productCell(r.name, r.sku) },
      { key: 'category', label: 'Category' },
      { key: 'size', label: 'Size' },
      { key: 'retail', label: 'Retail', num: true, render: (r) => money(r.retail) },
      { key: 'hpp', label: 'Total HPP', num: true, render: (r) => money(r.hpp) },
      { key: 'ratio', label: 'Margin', num: true, render: (r) => pct1(r.ratio) },
      { key: 'type', label: 'Type', render: (r) => pill(r.type, r.bom ? 'gold' : 'neutral') },
      { key: 'status', label: 'Status', render: (r) => statusPill(r.status) },
      { key: 'actions', label: 'Actions', render: (r) => `<div class="row"><button type="button" class="btn btn--ghost btn--sm" data-ops="view" data-sku="${esc(r.sku)}" aria-label="View ${esc(r.name)}">View</button>${r.bom ? '' : `<button type="button" class="btn btn--secondary btn--sm" data-ops="edit" data-sku="${esc(r.sku)}" aria-label="Edit ${esc(r.name)}">Edit</button>`}</div>` },
    ],
  });

  return {
    html: `${opsHead({ portal, module, feature: 'F03 Product & SKU', description: 'Six single SKUs and three ritual bundles with size, category, retail price and HPP. HPP includes a separate Rp3.000 individual box; bundles add one gift box.', primary: { label: 'New SKU', key: 'new', icon: 'plus' }, secondary: [{ label: 'Import / Export', icon: 'download', demo: 'Import / Export — product master (CSV)' }], aiPrompt: 'Which SKUs need attention?' })}
      ${demoBanner('Prices and HPP are planning inputs from NB-JE-OS-B2-001, not an approved launch price list. Edits open a draft that is never saved.')}
      <section class="section grid grid--4" aria-label="Product summary">
        ${metricCard({ label: 'Sales SKUs', value: String(rows.length), note: '6 singles · 3 bundles' })}
        ${metricCard({ label: 'Active / Draft', value: `${rows.length - drafts.length} / ${drafts.length}`, note: drafts.map((d) => d.name).join(', ') || 'All active' })}
        ${metricCard({ label: 'Average gross margin', value: pct1(avg), note: 'Retail vs total HPP' })}
        ${metricCard({ label: 'Lowest margin', value: pct1(lowest.ratio), note: lowest.name })}
      </section>
      ${sectionCard({ id: 'pm-title', eyebrow: 'Master data', title: 'Product master', body: dt.render() })}
      <div class="grid grid--split section">
        ${aiPanel({ id: 'ai-product', title: 'AI Product Copilot', insights: [
          { tag: 'Data quality', tone: 'warn', title: 'Confirm Body Lotion unit (100 g vs 100 ml)', text: 'NB flags the unit for verification before the SKU is locked.', prompt: 'Why should the Body Lotion unit be verified?' },
          { tag: 'Status', tone: 'neutral', title: `${drafts.length} SKUs still in Draft`, text: `${drafts.map((d) => d.name).join(' and ')} need formula and price sign-off before they can sell.`, prompt: 'Which products are still in draft?' },
          { tag: 'Margin', tone: 'gold', title: `${lowest.name} has the lowest margin (${pct1(lowest.ratio)})`, text: 'Bundles carry gift-box cost; review price with the Pricing & Margin simulator.', prompt: 'Explain bundle HPP and margin' },
        ] })}
        ${sectionCard({ id: 'pm-flow', eyebrow: 'Workflow preview', title: 'New SKU lifecycle', cls: 'flow-card', body: workflow([
          { label: 'Draft SKU', kind: 'human', state: 'done' }, { label: 'AI completeness check', kind: 'ai', state: 'done' },
          { label: 'Ops review', kind: 'human', state: 'current' }, { label: 'Owner price & HPP approval', kind: 'approval' }, { label: 'Publish to portals', kind: 'system' },
        ], 'New SKU lifecycle') }).replace('section card', 'card')}
      </div>
      ${auditCard('products')}
      ${opsFooter()}`,
    mount(root) {
      dt.mount(root);
      bindOps(root, {
        new: () => skuForm(),
        view: (b) => detail(findOpsProduct(b.dataset.sku)),
        edit: (b) => skuForm(OPS_SINGLES.find((p) => p.sku === b.dataset.sku)),
      });
    },
  };
}


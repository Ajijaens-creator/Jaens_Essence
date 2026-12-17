// F12 Marketing & Campaign screens. Planning only: nothing is published, no ad spend, no ROAS.
import { money, moneyShort } from '../../../data/format.js';
import { hrefFor } from '../../../app/router.js';
import { PRODUCTS } from '../../../data/catalog.js';
import { checkCampaign, campaignsInMonth, roas } from '../logic/marketing.js';
import { eligibleAudience, splitProfiles, consentFor } from '../logic/crm.js';
import { nextApprovalState } from '../logic/finance.js';
import { CUSTOMERS, SEGMENTS, CREATIVES, STOCK_SNAPSHOT } from '../data/mock.js';
import { session } from '../data/session.js';
import { approvalButtons } from './finance.js';
import { esc, icon, pill, toast, kpi, head, guardrail, footer, htmlTable, card, select, statusPill, missing, lockedButton, audit, wireLocked } from './ui.js';

const { consumers } = splitProfiles(CUSTOMERS);
const SKUS = PRODUCTS.map((p) => ({ id: p.sku }));
const CTX = () => ({ customers: CUSTOMERS, stock: STOCK_SNAPSHOT, skus: SKUS });
const skuName = (id) => PRODUCTS.find((p) => p.sku === id)?.name ?? id;
const stateTone = { draft: 'neutral', submitted: 'warn', returned: 'warn', approved: 'success', rejected: 'neutral' };
const statePill = (s) => pill(s[0].toUpperCase() + s.slice(1), stateTone[s] ?? 'neutral');
const page = (ctx, opts, body, mount) => ({ html: `${head(ctx, opts)}${body}${footer()}`, mount: (root) => { wireLocked(root); mount?.(root); } });
const MONTH_OPTS = [['2027-03', 'March 2027'], ['2027-04', 'April 2027'], ['2027-05', 'May 2027'], ['2027-06', 'June 2027'], ['2027-07', 'July 2027']];

function overview(ctx) {
  const budget = session.campaigns.reduce((s, c) => s + c.budget, 0);
  const blocked = session.campaigns.filter((c) => !checkCampaign(c, CTX()).ok).length;
  const tiles = ctx.module.pages.slice(1).map((pg) => `<a class="tile" href="${hrefFor(ctx.portal.id, ctx.module.id, pg.id)}"><span class="tile__icon">${icon(pg.icon)}</span><strong>${esc(pg.name)}</strong><span class="tile__more">Open →</span></a>`).join('');
  return page(ctx, { description: 'Plan campaigns, promotions and audiences with built-in checks for consent, stock, pricing governance and discount stacking.' }, `
    ${guardrail('No ad platform, marketplace or messaging tool is connected. Campaigns cannot be published and ROAS is not calculated.')}
    <section class="section grid grid--4" aria-label="Marketing key figures">
      ${kpi({ label: 'Campaigns in plan', value: String(session.campaigns.length), period: 'Mar–Jun 2027', unit: 'campaigns', source: 'Sample plan', status: 'demo' })}
      ${kpi({ label: 'Planned budget', value: moneyShort(budget), period: 'Mar–Jun 2027', unit: 'IDR', source: 'Sample plan', status: 'planning', note: 'Not actual spend' })}
      ${kpi({ label: 'ROAS', value: null, period: 'FY2027', unit: 'ratio', source: 'Needs real spend + attributed revenue', status: 'missing', note: 'Not calculated' })}
      ${kpi({ label: 'Campaigns with blocking issues', value: String(blocked), period: 'Demo session', unit: 'campaigns', source: 'Rule checks', status: 'demo' })}
    </section>
    <div class="section">${card('Campaign pipeline', htmlTable({ caption: 'Campaigns (DEMO)', columns: [{ label: 'Campaign' }, { label: 'Channel' }, { label: 'Dates' }, { label: 'Budget', num: true }, { label: 'Checks' }, { label: 'State' }], rows: session.campaigns.map((c) => { const r = checkCampaign(c, CTX()); return [esc(c.name), esc(c.channel), `${esc(c.start)} → ${esc(c.end)}`, money(c.budget), r.ok ? pill('Pass', 'success') : pill(`${r.blocking.length} blocking`, 'warn'), statePill(c.state)]; }) }), { eyebrow: 'Planning', aside: statusPill('demo') })}</div>
    <section class="section" aria-labelledby="mk-explore"><h2 id="mk-explore" class="card__title" style="margin-bottom:16px">Explore Marketing & Campaign</h2><div class="grid grid--3 b4-tiles">${tiles}</div></section>`);
}

function planner(ctx) {
  const render = (root) => {
    const ym = root.querySelector('#pl-m').value;
    const list = campaignsInMonth(session.campaigns, ym);
    const [y, m] = ym.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    root.querySelector('#pl-cal').innerHTML = list.length ? `<ul class="b4-timeline" aria-label="Campaigns active in ${esc(ym)}">${list.map((c) => {
      const s = c.start.slice(0, 7) < ym ? 1 : Number(c.start.slice(8));
      const e = c.end.slice(0, 7) > ym ? days : Number(c.end.slice(8));
      return `<li><span class="b4-timeline__label">${esc(c.name)} <span class="caption">${esc(c.channel)} · day ${s}–${e}</span></span><span class="b4-timeline__track"><span class="b4-timeline__bar" style="left:${((s - 1) / days) * 100}%;width:${((e - s + 1) / days) * 100}%"></span></span></li>`;
    }).join('')}</ul>` : `<div class="empty" role="status">${icon('calendar')}<h3>No campaigns this month</h3><p>Use the Promotion Builder to draft one.</p></div>`;
  };
  return page(ctx, { description: 'Campaign calendar by month. Dates and budgets are planning inputs.', actions: `<a class="btn btn--primary" href="${hrefFor('management', 'marketing', 'promotions')}">${icon('plus')}<span>New campaign draft</span></a>` }, `
    <div class="b4-toolbar">${select('pl-m', 'Month', MONTH_OPTS, '2027-03')}${statusPill('planning')}</div>
    <section class="card" aria-label="Campaign calendar"><div id="pl-cal" aria-live="polite"></div></section>
    <div class="section">${htmlTable({ caption: 'All planned campaigns (DEMO)', columns: [{ label: 'Campaign' }, { label: 'Start' }, { label: 'End' }, { label: 'SKUs' }, { label: 'Offer' }], rows: session.campaigns.map((c) => [esc(c.name), esc(c.start), esc(c.end), esc(c.skus.map(skuName).join(', ')), c.offers.length ? esc(c.offers.map((o) => `${o.percent}% off`).join(' + ')) : 'No discount']) })}</div>`, (root) => { render(root); root.querySelector('#pl-m').addEventListener('change', () => render(root)); });
}

function promotions(ctx) {
  const form = `<form id="pb" class="card" novalidate aria-labelledby="pb-t"><h2 class="card__title" id="pb-t">Promotion draft</h2>
    <div class="grid grid--2" style="margin-top:12px">
      <div class="field"><label for="pb-name">Campaign name</label><input id="pb-name" class="input" value="Ritual Raya" maxlength="60"></div>
      ${select('pb-ch', 'Channel', [['email', 'Email'], ['whatsapp', 'WhatsApp'], ['social', 'Social (organic)'], ['partner', 'Partner network']], 'email')}
      <div class="field"><label for="pb-start">Start</label><input id="pb-start" type="date" class="input" value="2027-04-10"></div>
      <div class="field"><label for="pb-end">End</label><input id="pb-end" type="date" class="input" value="2027-04-20"></div>
      <div class="field"><label for="pb-disc">Discount %</label><input id="pb-disc" type="number" min="0" max="80" class="input" value="10"></div>
      <div class="field"><label for="pb-budget">Planned budget (IDR)</label><input id="pb-budget" class="input" inputmode="numeric" value="5000000"></div>
    </div>
    <fieldset class="b4-fieldset"><legend>Products</legend><div class="b4-checks">${PRODUCTS.map((p, i) => `<label><input type="checkbox" name="sku" value="${p.sku}"${i === 6 ? ' checked' : ''}> ${esc(p.name)} <span class="caption">stock ${STOCK_SNAPSHOT[p.sku] ?? 0}</span></label>`).join('')}</div></fieldset>
    <fieldset class="b4-fieldset"><legend>Rules to test</legend><div class="b4-checks">
      <label><input type="checkbox" id="pb-stack"> Add a second discount (stacking)</label>
      <label><input type="checkbox" id="pb-partner"> Apply on partner wholesale pricing</label></div></fieldset>
    ${select('pb-seg', 'Audience segment', [['all', 'All consumers'], ...SEGMENTS.map((s) => [s.id, s.name])], 'all')}
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button type="submit" class="btn btn--primary">${icon('check')}<span>Submit for approval (session)</span></button>${lockedButton('Publish', 'Publishing needs connected channels and approval; disabled in Batch 4.')}</div></form>`;
  const read = (root) => {
    const disc = Number(root.querySelector('#pb-disc').value) || 0;
    const seg = root.querySelector('#pb-seg').value;
    const skus = [...root.querySelectorAll('input[name=sku]:checked')].map((x) => x.value);
    return { name: root.querySelector('#pb-name').value.trim(), channel: root.querySelector('#pb-ch').value, start: root.querySelector('#pb-start').value, end: root.querySelector('#pb-end').value,
      budget: Number(root.querySelector('#pb-budget').value.replace(/\D/g, '')) || 0, skus, appliesToPartnerPricing: root.querySelector('#pb-partner').checked,
      offers: [...(disc ? [{ type: 'discount', percent: disc }] : []), ...(root.querySelector('#pb-stack').checked ? [{ type: 'discount', percent: 5 }] : [])],
      audience: consumers.filter((c) => seg === 'all' || c.segment === seg).map((c) => c.id), state: 'draft' };
  };
  const render = (root) => {
    const c = read(root);
    const r = checkCampaign(c, CTX());
    root.querySelector('#pb-out').innerHTML = `<div class="row" style="margin-bottom:8px">${r.ok ? pill('Ready for approval', 'success') : pill(`${r.blocking.length} blocking issue(s)`, 'warn')}</div>
      ${r.blocking.length ? `<h3 class="b4-h3">Blocking</h3><ul class="b4-issues">${r.blocking.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${r.warnings.length ? `<h3 class="b4-h3">Warnings</h3><ul class="b4-issues b4-issues--warn">${r.warnings.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${r.audience ? `<p class="small">Audience on ${esc(c.channel)}: <strong>${r.audience.eligible.length}</strong> eligible, ${r.audience.excluded.length} excluded for consent.</p>` : '<p class="small">No direct audience: consent check not required for this channel.</p>'}
      <p class="caption">Checks are deterministic rules. Prices and stock come from the shared demo catalog.</p>`;
    return { c, r };
  };
  return page(ctx, { description: 'Build a promotion and see governance checks live: one discount per campaign, no promos on partner pricing, a 30% cap, stock and consent.' }, `
    <div class="grid grid--split">${form}<section class="card" aria-labelledby="pb-ct"><div class="card__head"><h2 class="card__title" id="pb-ct">Pre-approval checks</h2>${statusPill('demo')}</div><div id="pb-out" role="status" aria-live="polite"></div></section></div>`, (root) => {
    render(root);
    root.querySelector('#pb').addEventListener('input', () => render(root));
    root.querySelector('#pb').addEventListener('change', () => render(root));
    root.querySelector('#pb').addEventListener('submit', (e) => {
      e.preventDefault();
      const { c, r } = render(root);
      if (!r.ok) { toast('Fix the blocking issues before submitting.'); return; }
      const id = `CAM-DEMO-${String(session.campaigns.length + 1).padStart(3, '0')}`;
      session.campaigns.push({ ...c, id, state: 'submitted' });
      audit('Submitted campaign', id);
      toast(`${id} submitted for approval in this session. Nothing was published.`);
    });
  });
}

function audience(ctx) {
  const preset = sessionStorage.getItem('b4-seg') || 'all';
  sessionStorage.removeItem('b4-seg');
  const render = (root) => {
    const seg = root.querySelector('#au-seg').value, ch = root.querySelector('#au-ch').value;
    const members = consumers.filter((c) => seg === 'all' || c.segment === seg);
    const a = eligibleAudience(members, ch);
    root.querySelector('#au-sum').innerHTML = `<div class="b4-buckets"><div class="b4-bucket"><span class="caption">In segment</span><strong>${members.length}</strong></div><div class="b4-bucket"><span class="caption">Eligible on ${esc(ch)}</span><strong>${a.eligible.length}</strong></div><div class="b4-bucket"><span class="caption">Excluded</span><strong>${a.excluded.length}</strong></div></div>`;
    root.querySelector('#au-body').innerHTML = htmlTable({ caption: `Audience preview on ${ch} (DEMO)`, empty: 'This segment has no profiles.', columns: [{ label: 'Customer' }, { label: 'Segment' }, { label: 'Result' }, { label: 'Reason' }],
      rows: members.map((c) => { const ok = consentFor(c, ch); const had = (c.consent || []).some((e) => e.channel === ch); return [esc(c.name), esc(c.segment), ok ? pill('Included', 'success') : pill('Excluded', 'warn'), ok ? 'Consent granted' : had ? 'Opted out' : 'No consent recorded']; }) });
  };
  return page(ctx, { description: 'Choose a segment and channel to preview who may be contacted. Anyone without consent on that channel is excluded automatically.' }, `
    <div class="b4-toolbar">${select('au-seg', 'Segment', [['all', 'All consumers'], ...SEGMENTS.map((s) => [s.id, s.name])], preset)}${select('au-ch', 'Channel', [['email', 'Email'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS']], 'email')}</div>
    <div id="au-sum" aria-live="polite"></div><div class="section" id="au-body"></div>`, (root) => { render(root); root.addEventListener('change', () => render(root)); });
}

function creatives(ctx) {
  const render = (root) => {
    const st = root.querySelector('#cr-s').value;
    const list = CREATIVES.filter((c) => st === 'all' || c.state === st);
    root.querySelector('#cr-body').innerHTML = list.length ? `<ul class="b4-gallery">${list.map((c) => `<li class="card card--flat"><div class="b4-thumb" role="img" aria-label="Placeholder artwork for ${esc(c.title)}"><span>${esc(c.format)}</span></div><strong>${esc(c.title)}</strong><div class="row"><span class="caption">${esc(c.campaign)}</span>${pill(c.state, c.state === 'approved' ? 'success' : c.state === 'review' ? 'warn' : 'neutral')}</div></li>`).join('')}</ul>` : `<div class="empty" role="status">${icon('image')}<h3>No creatives in this state</h3><p>Change the filter.</p></div>`;
  };
  return page(ctx, { description: 'Placeholder creative assets linked to campaigns. Real artwork, brand review and upload come later.', actions: lockedButton('Upload creative', 'File storage is not connected in Batch 4.') }, `
    <div class="b4-toolbar">${select('cr-s', 'Review state', [['all', 'All'], ['draft', 'Draft'], ['review', 'In review'], ['approved', 'Approved']], 'all')}</div><div id="cr-body" aria-live="polite"></div>`, (root) => { render(root); root.addEventListener('change', () => render(root)); });
}

function attribution(ctx) {
  return page(ctx, { description: 'Attribution and ROI framework. ROAS appears only when real ad spend and attributed revenue are both verified.' }, `
    ${guardrail('No ad accounts or order attribution are connected, so actual spend, attributed revenue and ROAS are intentionally empty.')}
    <div class="section">${htmlTable({ caption: 'Campaign ROI readiness (DEMO)', columns: [{ label: 'Campaign' }, { label: 'Planned budget', num: true }, { label: 'Actual spend', num: true }, { label: 'Attributed revenue', num: true }, { label: 'ROAS', num: true }, { label: 'Status' }],
      rows: session.campaigns.map((c) => { const r = roas({ spend: null, spendStatus: 'missing', attributedRevenue: null, revenueStatus: 'missing' }); return [esc(c.name), `${money(c.budget)} ${statusPill('planning')}`, missing('No ad account'), missing('No attribution'), r.value == null ? missing(r.reason) : String(r.value), statusPill(r.status)]; }) })}</div>
    <div class="section">${card('Attribution model (proposed)', `<ul class="list"><li class="list__row"><span class="list__title">Partner orders</span><span class="list__meta">Attributed to partner referral code (Batch 3)</span></li><li class="list__row"><span class="list__title">Direct commerce</span><span class="list__meta">UTM + last non-direct click, 7-day window</span></li><li class="list__row"><span class="list__title">Social organic</span><span class="list__meta">Assisted only, not counted in ROAS</span></li></ul>`, { eyebrow: 'Owner decision needed', aside: statusPill('planning') })}</div>`);
}

function approvals(ctx) {
  const render = (root) => {
    root.querySelector('#ca-body').innerHTML = `<div class="grid grid--2">${session.campaigns.map((c) => {
      const r = checkCampaign(c, CTX());
      const buttons = c.state === 'submitted' && !r.ok ? `<button type="button" class="btn btn--secondary btn--sm" aria-disabled="true" data-blocked="${esc(c.id)}">Approve</button><button type="button" class="btn btn--ghost btn--sm" data-approve="return" data-id="${esc(c.id)}">Return</button>` : approvalButtons(c.id, c.state);
      return `<article class="card" aria-labelledby="ca-${esc(c.id)}"><div class="card__head"><div><div class="eyebrow">${esc(c.id)} · ${esc(c.channel)}</div><h2 class="card__title" id="ca-${esc(c.id)}">${esc(c.name)}</h2></div>${statePill(c.state)}</div>
        ${r.blocking.length ? `<ul class="b4-issues">${r.blocking.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : `<p class="small">${icon('check')} All governance checks pass.</p>`}
        ${r.warnings.length ? `<ul class="b4-issues b4-issues--warn">${r.warnings.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        <div class="row" style="margin-top:12px">${buttons}${lockedButton('Publish', 'Campaigns are never published from Batch 4.')}</div></article>`;
    }).join('')}</div>`;
  };
  return page(ctx, { description: 'Approve or return campaign drafts. Approval is blocked while governance checks fail; publishing is always disabled.' }, `<div id="ca-body"></div>`, (root) => {
    render(root);
    root.addEventListener('click', (e) => {
      const blk = e.target.closest('[data-blocked]');
      if (blk) { toast('Cannot approve: resolve the blocking issues first.'); return; }
      const b = e.target.closest('[data-approve]');
      if (!b) return;
      const c = session.campaigns.find((x) => x.id === b.dataset.id);
      const r = nextApprovalState(c.state, b.dataset.approve);
      if (r.ok) { c.state = r.state; audit(b.dataset.approve, c.id, `${r.state} (session only)`); toast(`${c.name}: ${r.state} in this session. Not published.`); render(root); } else toast(r.reason);
    });
  });
}

export const MARKETING_PAGES = { overview, planner, promotions, audience, creatives, attribution, approvals };

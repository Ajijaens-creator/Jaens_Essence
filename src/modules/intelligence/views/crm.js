// F11 CRM & Loyalty screens. Fictional DEMO profiles; consent enforced; no messages are sent.
import { money } from '../../../data/format.js';
import { hrefFor } from '../../../app/router.js';
import { findProduct } from '../../../data/catalog.js';
import { findTier } from '../../../data/partners.js';
import { splitProfiles, searchCustomers, consentFor, consentState, eligibleAudience, LOYALTY_TIERS, pointsFor, loyaltyTier } from '../logic/crm.js';
import { CUSTOMERS, SEGMENTS, SERVICE_CASES } from '../data/mock.js';
import { esc, icon, pill, kpi, head, guardrail, footer, htmlTable, card, select, search, statusPill, lockedButton, openDrawer, wireLocked } from './ui.js';

const { consumers, partners } = splitProfiles(CUSTOMERS);
const CHANNELS = ['email', 'whatsapp', 'sms'];
const consentPill = (c, ch) => {
  const has = (c.consent || []).some((e) => e.channel === ch);
  return consentFor(c, ch) ? pill('Granted', 'success') : has ? pill('Opted out', 'warn') : pill('None', 'neutral');
};
const segName = (id) => SEGMENTS.find((s) => s.id === id)?.name ?? id;
const page = (ctx, opts, body, mount) => ({ html: `${head(ctx, opts)}${body}${footer()}`, mount: (root) => { wireLocked(root); mount?.(root); } });

function profile(c) {
  const pts = pointsFor(c.spend);
  const link = partners.find((p) => p.linkedConsumerId === c.id);
  return `${guardrail('Fictional sample profile. Personal data handling will follow consent and privacy policy in the backend.')}
    <dl class="b4-dl"><div><dt>Segment</dt><dd>${esc(segName(c.segment))}</dd></div><div><dt>City</dt><dd>${esc(c.city)}</dd></div><div><dt>Orders</dt><dd>${c.orders}</dd></div><div><dt>Lifetime spend</dt><dd>${money(c.spend)} ${statusPill('demo')}</dd></div>
    <div><dt>Loyalty</dt><dd>${esc(loyaltyTier(pts).name)} · ${pts} pts</dd></div><div><dt>Favourite</dt><dd>${esc(c.favoriteSku ? findProduct(c.favoriteSku)?.name ?? c.favoriteSku : '—')}</dd></div></dl>
    <h3 class="b4-h3">Consent by channel</h3>
    <div class="row">${CHANNELS.map((ch) => `<span class="b4-chip">${esc(ch)} ${consentPill(c, ch)}</span>`).join('')}</div>
    <h3 class="b4-h3">Consent history</h3>
    ${(c.consent || []).length ? `<ul class="list">${[...c.consent].sort((a, b) => b.at.localeCompare(a.at)).map((e) => `<li class="list__row"><span class="list__title">${esc(e.channel)} ${e.granted ? 'granted' : 'withdrawn'}</span><span class="list__meta">${esc(e.at)}</span></li>`).join('')}</ul>` : '<p class="small">No consent recorded. Outbound marketing is not allowed.</p>'}
    ${link ? `<h3 class="b4-h3">Linked partner profile</h3><p class="small">${esc(link.name)} · ${esc(findTier(link.tierId)?.name ?? link.tierId)}. B2B partner data is kept in a separate profile and only referenced here.</p>` : ''}
    <div class="row" style="margin-top:16px"><button type="button" class="btn btn--secondary" data-action="open-ai" data-prompt="Send message to ${esc(c.id)}">${icon('sparkles')}<span>Draft message with AI</span></button>${lockedButton('Edit profile', 'Profile editing needs the CRM backend and permissions.')}</div>`;
}

function overview(ctx) {
  const email = eligibleAudience(consumers, 'email');
  const tiles = ctx.module.pages.slice(1).map((pg) => `<a class="tile" href="${hrefFor(ctx.portal.id, ctx.module.id, pg.id)}"><span class="tile__icon">${icon(pg.icon)}</span><strong>${esc(pg.name)}</strong><span class="tile__more">Open →</span></a>`).join('');
  const counts = SEGMENTS.map((s) => [s, consumers.filter((c) => c.segment === s.id).length]);
  return page(ctx, { description: 'Unified view of end-consumer relationships, segments, consent and loyalty. Partner (B2B) profiles stay separate and are linked by reference.' }, `
    ${guardrail('All customers are fictional samples. Consent is required for every outbound channel; opt-outs are always respected.')}
    <section class="section grid grid--4" aria-label="CRM key figures">
      ${kpi({ label: 'Consumer profiles', value: String(consumers.length), period: 'Demo snapshot', unit: 'profiles', source: 'Sample CRM data', status: 'demo' })}
      ${kpi({ label: 'Email-eligible', value: `${email.eligible.length} of ${consumers.length}`, period: 'Demo snapshot', unit: 'profiles', source: 'Consent ledger (sample)', status: 'demo' })}
      ${kpi({ label: 'Linked partner profiles', value: String(partners.length), period: 'Demo snapshot', unit: 'profiles', source: 'Partner directory (sample)', status: 'demo', note: 'B2B kept separate' })}
      ${kpi({ label: 'Repeat purchase rate', value: null, period: 'FY2027', unit: '%', source: 'Needs real order history', status: 'missing', note: 'Not calculated from samples' })}
    </section>
    <div class="section grid grid--split">
      ${card('Segments (sample)', `<ul class="list">${counts.map(([s, n]) => `<li class="list__row"><div class="list__main"><div class="list__title">${esc(s.name)}</div><div class="list__meta">${esc(s.rule)}</div></div><strong>${n}</strong></li>`).join('')}</ul>`, { eyebrow: 'Segmentation', aside: statusPill('demo') })}
      ${card('Open service cases', `<ul class="list">${SERVICE_CASES.filter((s) => s.state === 'open').map((s) => `<li class="list__row"><span class="list__title">${esc(s.topic)}</span><span class="list__meta">${esc(s.id)}</span></li>`).join('') || '<li class="list__row">None</li>'}</ul>`, { eyebrow: 'Service' })}
    </div>
    <section class="section" aria-labelledby="crm-explore"><h2 id="crm-explore" class="card__title" style="margin-bottom:16px">Explore CRM & Loyalty</h2><div class="grid grid--4 b4-tiles">${tiles}</div></section>`);
}

function directory(ctx) {
  const render = (root) => {
    const list = searchCustomers(consumers, root.querySelector('#cd-q').value, { segment: root.querySelector('#cd-seg').value, consent: root.querySelector('#cd-con').value });
    root.querySelector('#cd-n').textContent = `${list.length} of ${consumers.length} profiles`;
    root.querySelector('#cd-body').innerHTML = htmlTable({ caption: 'Consumer directory (fictional DEMO profiles)', empty: 'No customers match. Clear the search or filters.', columns: [{ label: 'Customer' }, { label: 'Name' }, { label: 'City' }, { label: 'Segment' }, { label: 'Orders', num: true }, { label: 'Spend', num: true }, { label: 'Consent' }, { label: 'Details' }],
      rows: list.map((c) => [esc(c.id), esc(c.name), esc(c.city), esc(segName(c.segment)), String(c.orders), money(c.spend), consentState(c) === 'granted' ? pill('Granted', 'success') : consentState(c) === 'opted_out' ? pill('Opted out', 'warn') : pill('None', 'neutral'), `<button type="button" class="btn btn--ghost btn--sm" data-view="${esc(c.id)}">View<span class="visually-hidden"> ${esc(c.name)}</span></button>`]) });
  };
  return page(ctx, { description: 'Search and filter sample consumer profiles. Open a profile to see consent history and loyalty.', actions: lockedButton('Import customers', 'Imports need the CRM backend, deduplication and a privacy review.') }, `
    <div class="b4-toolbar">${search('cd-q', 'Search customers', 'Name, ID, city or segment…')}${select('cd-seg', 'Segment', [['all', 'All segments'], ...SEGMENTS.map((s) => [s.id, s.name])], 'all')}${select('cd-con', 'Consent', [['all', 'Any consent'], ['granted', 'Granted'], ['opted_out', 'Opted out'], ['none', 'None']], 'all')}<span class="caption" id="cd-n" aria-live="polite"></span></div>
    <div id="cd-body"></div>`, (root) => {
    render(root);
    root.addEventListener('input', () => render(root));
    root.addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => { const v = e.target.closest('[data-view]'); if (v) { const c = consumers.find((x) => x.id === v.dataset.view); openDrawer(c.name, profile(c), { eyebrow: `${c.id} · DEMO`, mount: wireLocked }); } });
  });
}

function segments(ctx) {
  return page(ctx, { description: 'Rule-based segments computed from sample orders and recency. Use them in the Marketing audience builder.' }, `
    <div class="grid grid--3">${SEGMENTS.map((s) => { const members = consumers.filter((c) => c.segment === s.id); const e = eligibleAudience(members, 'email'); return card(s.name, `<p class="small">${esc(s.rule)}</p><div class="b4-stat"><strong>${members.length}</strong><span class="caption">profiles · ${e.eligible.length} email-eligible</span></div><a class="btn btn--secondary btn--sm" href="${hrefFor('management', 'marketing', 'audience')}" data-seg="${esc(s.id)}">Build audience</a>`, { aside: statusPill('demo') }); }).join('')}</div>`, (root) => {
    root.addEventListener('click', (e) => { const a = e.target.closest('[data-seg]'); if (a) { e.preventDefault(); sessionStorage.setItem('b4-seg', a.dataset.seg); location.hash = hrefFor('management', 'marketing', 'audience'); } });
  });
}

function journey(ctx) {
  const stages = [['Discover', 'Social, partner referral, marketplace', 100], ['First purchase', 'Retail or partner order', 38], ['Repeat', '2nd order within 120 days', 16], ['Loyal', '4+ orders', 6], ['Advocate', 'Reviews, referrals', 2]];
  return page(ctx, { description: 'Illustrative customer journey for Your Love Scent. Stage values are an index (Discover = 100), not measured conversion.' }, `
    ${guardrail('Journey values are illustrative and must be replaced by measured events from orders and campaigns.')}
    <section class="card section" aria-labelledby="jr-t"><div class="card__head"><h2 class="card__title" id="jr-t">Journey funnel (index)</h2>${statusPill('scenario')}</div>
      <ol class="b4-funnel">${stages.map(([n, d, v]) => `<li><div class="b4-funnel__bar" style="--w:${v}%"><span>${esc(n)}</span><strong>${v}</strong></div><span class="caption">${esc(d)}</span></li>`).join('')}</ol></section>`);
}

function loyalty(ctx) {
  return page(ctx, { description: 'Draft loyalty tiers and a points calculator. The earning rule (1 point per Rp10.000) is a placeholder pending Owner approval.' }, `
    <div class="grid grid--split">
      ${card('Loyalty tiers (draft)', htmlTable({ caption: 'Proposed loyalty tiers', columns: [{ label: 'Tier' }, { label: 'Minimum points', num: true }, { label: 'Profiles (sample)', num: true }], rows: LOYALTY_TIERS.map((t, i) => [esc(t.name), String(t.minPoints), String(consumers.filter((c) => { const p = pointsFor(c.spend); return p >= t.minPoints && (i === LOYALTY_TIERS.length - 1 || p < LOYALTY_TIERS[i + 1].minPoints); }).length)]) }), { aside: statusPill('planning') })}
      ${card('Points calculator', `<div class="field"><label for="ly-spend">Spend (IDR)</label><input id="ly-spend" class="input" inputmode="numeric" value="1500000"></div><p class="b4-stat" role="status" aria-live="polite" id="ly-out"></p><p class="caption">Points are not issued or redeemed in Batch 4.</p>`, { eyebrow: 'Simulation' })}
    </div>`, (root) => {
    const out = () => { const p = pointsFor(Number(root.querySelector('#ly-spend').value.replace(/\D/g, ''))); root.querySelector('#ly-out').innerHTML = `<strong>${p} pts</strong><span class="caption">${esc(loyaltyTier(p).name)} tier</span>`; };
    out(); root.querySelector('#ly-spend').addEventListener('input', out);
  });
}

function retention(ctx) {
  const atRisk = consumers.filter((c) => c.segment === 'dormant' || c.daysSinceLast > 90 || (c.segment === 'new' && c.orders === 1));
  return page(ctx, { description: 'Win-back and second-purchase candidates. Messages are AI drafts that require consent and approval; nothing is sent.' }, `
    ${htmlTable({ caption: 'Retention candidates (DEMO)', columns: [{ label: 'Customer' }, { label: 'Segment' }, { label: 'Days since last order', num: true }, { label: 'Email' }, { label: 'WhatsApp' }, { label: 'Next step' }],
      rows: atRisk.map((c) => { const ok = CHANNELS.some((ch) => consentFor(c, ch)); return [esc(c.name), esc(segName(c.segment)), String(c.daysSinceLast), consentPill(c, 'email'), consentPill(c, 'whatsapp'), ok ? `<button type="button" class="btn btn--secondary btn--sm" data-action="open-ai" data-prompt="Send message win-back to ${esc(c.id)}">Draft win-back</button>` : `<span class="caption">No consent: do not contact</span>`]; }) })}`);
}

function consent(ctx) {
  return page(ctx, { description: 'Consent and preference matrix by channel. The latest event per channel wins; no record means no consent.' }, `
    ${guardrail('Opt-outs are honoured immediately. Campaign audiences exclude anyone without consent on that channel.')}
    <div class="section">${htmlTable({ caption: 'Channel consent (DEMO)', columns: [{ label: 'Customer' }, ...CHANNELS.map((c) => ({ label: c })), { label: 'History' }], rows: consumers.map((c) => [esc(c.name), ...CHANNELS.map((ch) => consentPill(c, ch)), `<button type="button" class="btn btn--ghost btn--sm" data-view="${esc(c.id)}">History<span class="visually-hidden"> ${esc(c.name)}</span></button>`]) })}</div>`, (root) => {
    root.addEventListener('click', (e) => { const v = e.target.closest('[data-view]'); if (v) { const c = consumers.find((x) => x.id === v.dataset.view); openDrawer(c.name, profile(c), { eyebrow: 'Consent history · DEMO', mount: wireLocked }); } });
  });
}

function service(ctx) {
  const render = (root) => {
    const st = root.querySelector('#sv-s').value;
    const list = SERVICE_CASES.filter((s) => st === 'all' || s.state === st);
    root.querySelector('#sv-body').innerHTML = htmlTable({ caption: 'Service cases (DEMO)', empty: 'No service cases in this state.', columns: [{ label: 'Case' }, { label: 'Customer' }, { label: 'Topic' }, { label: 'State' }], rows: list.map((s) => [esc(s.id), esc(consumers.find((c) => c.id === s.customer)?.name ?? s.customer), esc(s.topic), pill(s.state, s.state === 'open' ? 'warn' : 'success')]) });
  };
  return page(ctx, { description: 'Customer service cases linked to profiles. Refunds and replacements are never issued from here.', actions: lockedButton('Issue refund', 'Refunds need payment integration, policy and human approval.') }, `
    <div class="b4-toolbar">${select('sv-s', 'Case state', [['all', 'All'], ['open', 'Open'], ['resolved', 'Resolved'], ['escalated', 'Escalated']], 'all')}</div><div id="sv-body"></div>`, (root) => { render(root); root.addEventListener('change', () => render(root)); });
}

export const CRM_PAGES = { overview, directory, segments, journey, loyalty, retention, consent, service };

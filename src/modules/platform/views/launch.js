// F15 QA, UAT & Launch Readiness screens. The release gate is LOCKED; ticks and practice results are not evidence.
import { PORTALS } from '../../../data/portals.js';
import { TEST_CASES, UAT_RUNS, RELEASE_ITEMS, TRAINING, ENVIRONMENTS, ENV_CHECKS, MONITORS, ROLLBACK, FEATURES, PORTAL_IDS } from '../data/mock.js';
import { platformSession as S, logAction } from '../data/session.js';
import { SEVERITY, TEST_TYPE, isBlocking, filterDefects, validateDefect, checklistProgress, releaseGate, coverageMatrix, UAT_RESULT, uatSummary, envReadiness } from '../logic/launch.js';
import { esc, icon, pill, toast, kpi, head, htmlTable, card, select, search, statusPill, missing, lockedButton, openDialog, page, guard, tiles, tonePill, dl, bullets } from './shared.js';

const P = (ctx, opts, body, mount) => page(head, ctx, opts, body, mount);
const portalName = (id) => PORTALS.find((p) => p.id === id)?.name ?? id;
const gate = () => releaseGate({ items: RELEASE_ITEMS, defects: S.defects, environments: ENVIRONMENTS });
const LOCK_EVIDENCE = 'Evidence must come from real test runs on a backend (logs, reports, sign-offs). The prototype cannot produce or store evidence.';
const LOCK_GOLIVE = 'Go-live needs verified evidence, security validation, provisioned production and a signed Owner approval in a future scope.';
const caseById = (id) => TEST_CASES.find((c) => c.id === id);

function gateBanner() {
  const g = gate();
  return `<section class="card b5-gate" aria-labelledby="gate-t"><div class="b5-gate__head">${icon('lock')}<div><div class="eyebrow">Release gate</div><h2 class="card__title" id="gate-t">Production release: ${esc(g.status)}</h2></div></div>
    <p class="small">Go-live requires verified evidence, not checked boxes. The gate cannot be opened from this prototype.</p>${bullets(g.reasons)}</section>`;
}

/* ---------------- Overview ---------------- */
function overview(ctx) {
  const auto = TEST_CASES.filter((t) => t.type === 'automated-ui').length;
  const blocking = S.defects.filter(isBlocking).length;
  return P(ctx, { description: 'Plan tests and UAT, track defects, prepare training and environments, and govern the go/no-go decision. No release date is assumed.' }, `
    ${guard('Nothing here deploys anything. Checklist ticks and practice UAT results are not formal verification.')}
    ${gateBanner()}
    <section class="section grid grid--4" aria-label="Launch readiness key figures">
      ${kpi({ label: 'Test cases', value: String(TEST_CASES.length), note: 'Acceptance areas from NB', period: 'Batch 5', unit: 'cases', source: 'Test case library', status: 'demo' })}
      ${kpi({ label: 'Automated (prototype)', value: String(auto), note: 'UI logic only, not production evidence', period: 'Batch 5', unit: 'cases', source: 'Repo test suites', status: 'unverified' })}
      ${kpi({ label: 'Open S1/S2 defects', value: String(blocking), note: 'Block release', period: 'Demo session', unit: 'defects', source: 'Defect tracker', status: 'demo' })}
      ${kpi({ label: 'Owner approval', value: 'Not granted', note: 'Signature needed', period: 'Batch 5', unit: 'decision', source: 'Go-live record', status: 'missing' })}
    </section>
    <section class="section" aria-labelledby="f15-explore"><h2 id="f15-explore" class="card__title" style="margin-bottom:16px">Explore QA, UAT & Launch</h2>${tiles(ctx)}</section>`);
}

/* ---------------- Test cases ---------------- */
function tests(ctx) {
  const areas = [...new Set(TEST_CASES.map((t) => t.area))];
  const render = (root) => {
    const q = root.querySelector('#tc-q').value.trim().toLowerCase();
    const area = root.querySelector('#tc-area').value;
    const type = root.querySelector('#tc-type').value;
    const list = TEST_CASES.filter((t) => (area === 'all' || t.area === area) && (type === 'all' || t.type === type) && (!q || `${t.id} ${t.title} ${t.area} ${t.feature}`.toLowerCase().includes(q)));
    root.querySelector('#tc-count').textContent = `${list.length} of ${TEST_CASES.length} test cases`;
    root.querySelector('#tc-table').innerHTML = htmlTable({ caption: 'Test case library (DEMO)', columns: [{ label: 'ID' }, { label: 'Test' }, { label: 'Area' }, { label: 'Feature' }, { label: 'Portals' }, { label: 'Type' }, { label: 'Priority' }, { label: 'Automated check' }],
      rows: list.map((t) => [esc(t.id), esc(t.title), esc(t.area), esc(t.feature), esc(t.portals.length === PORTAL_IDS.length ? 'All six' : t.portals.map(portalName).join(', ') || 'Platform'), tonePill(TEST_TYPE[t.type]), pill(t.priority, t.priority === 'P1' ? 'warn' : 'neutral'), t.ref ? `<code>${esc(t.ref)}</code>` : missing('No automated check')]),
      empty: 'No test cases match. Clear the filters.' });
  };
  return P(ctx, { description: 'Test cases covering the NB acceptance areas: inventory, partner pricing, ledger, consent, RBAC, API security, accessibility, performance, backup and training.' }, `
    ${guard('“Automated (prototype)” means a test in this repo checks the UI prototype logic. It is not evidence that a production system works.')}
    <div class="b4-toolbar">${search('tc-q', 'Search tests', 'Search ID, title, area…')}${select('tc-area', 'Area', [['all', 'All areas'], ...areas.map((a) => [a, a])], 'all')}${select('tc-type', 'Type', [['all', 'All types'], ...Object.entries(TEST_TYPE).map(([k, v]) => [k, v[0]])], 'all')}</div>
    <p class="caption" id="tc-count" aria-live="polite"></p><div id="tc-table"></div>`, (root) => {
    render(root);
    ['#tc-q', '#tc-area', '#tc-type'].forEach((s) => root.querySelector(s).addEventListener(s === '#tc-q' ? 'input' : 'change', () => render(root)));
  });
}

/* ---------------- UAT runs ---------------- */
function uat(ctx) {
  const render = (root) => {
    root.querySelector('#uat-list').innerHTML = UAT_RUNS.map((r) => {
      const s = uatSummary(r, S.uat);
      return `<section class="card" aria-labelledby="${r.id}-t"><div class="card__head"><div><div class="eyebrow">${esc(r.cycle)} · ${esc(r.window)}</div><h2 class="card__title" id="${r.id}-t">${esc(r.id)} · ${esc(r.name)}</h2></div>${pill(`${s.notRun} not run`, 'neutral')}</div>
        <p class="small">Testers: ${esc(r.testers)}</p>
        ${htmlTable({ caption: `${r.id} cases`, columns: [{ label: 'Case' }, { label: 'Test' }, { label: 'Type' }, { label: 'Practice result' }],
          rows: r.cases.map((id) => { const c = caseById(id); const key = `${r.id}:${id}`; const v = S.uat[key] ?? 'not-run';
            return [esc(id), esc(c.title), tonePill(TEST_TYPE[c.type]), `<label class="visually-hidden" for="u-${key}">Practice result for ${esc(id)} in ${esc(r.id)}</label><select class="select b5-sel" id="u-${key}" data-uat="${key}">${Object.entries(UAT_RESULT).map(([k, [l]]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`]; }) })}
        <div class="row" style="justify-content:space-between;margin-top:12px"><span class="caption">${s.pass} practice pass · ${s.fail} practice fail · ${s.blocked} blocked</span>${lockedButton('Sign off run', LOCK_EVIDENCE)}</div></section>`;
    }).join('');
  };
  return P(ctx, { description: 'Planned UAT cycles by area. Dates are not set. You can rehearse recording results; they stay in this session and are not evidence.' }, `
    ${guard('Practice results are for walkthroughs only. Formal UAT needs real testers, a staging backend and attached evidence.')}
    <div id="uat-list" class="stack"></div>`, (root) => {
    render(root);
    root.addEventListener('change', (e) => {
      const s = e.target.closest('[data-uat]');
      if (!s) return;
      S.uat[s.dataset.uat] = s.value;
      logAction('Practice UAT result', s.dataset.uat, `${UAT_RESULT[s.value][0]} (not evidence)`);
      const id = s.id;
      render(root);
      root.querySelector(`#${CSS.escape(id)}`)?.focus();
    });
  });
}

/* ---------------- Defects ---------------- */
const DSTATUS = [['open', 'Open'], ['in-progress', 'In progress'], ['fixed', 'Fixed (unverified)'], ['deferred', 'Deferred']];
const AREAS = ['Platform', 'SKU / BOM inventory', 'Partner pricing', 'Ledger integrity', 'CRM consent', 'RBAC', 'API security', 'Accessibility', 'Performance', 'AI', 'Training', 'UI'];

function defectForm() {
  openDialog('Log a defect (session only)', `<form id="df" novalidate class="stack">
      <div class="field"><label for="df-title">What is wrong?</label><input id="df-title" class="input" maxlength="120" aria-describedby="df-title-e"><span class="caption b5-err" id="df-title-e"></span></div>
      <div class="grid grid--2">
        ${select('df-sev', 'Severity', [['', 'Choose…'], ...Object.entries(SEVERITY).map(([k, v]) => [k, v.label])], '')}
        ${select('df-area', 'Area', [['', 'Choose…'], ...AREAS.map((a) => [a, a])], '')}
      </div>
      ${select('df-portal', 'Portal', [['All', 'All portals'], ...PORTALS.map((p) => [p.name, p.name])], 'All')}
      <span class="caption b5-err" id="df-sel-e" aria-live="polite"></span>
      <p class="caption">Kept in this browser session. No issue tracker is connected.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn btn--ghost" data-action="close-layer">Cancel</button><button type="submit" class="btn btn--primary">Log defect</button></div>
    </form>`, { mount: (body, close) => {
    body.querySelector('#df').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = { title: body.querySelector('#df-title').value, severity: body.querySelector('#df-sev').value, area: body.querySelector('#df-area').value, portal: body.querySelector('#df-portal').value };
      const err = validateDefect(d);
      body.querySelector('#df-title-e').textContent = err.title ?? '';
      body.querySelector('#df-title').setAttribute('aria-invalid', String(!!err.title));
      body.querySelector('#df-sel-e').textContent = [err.severity, err.area].filter(Boolean).join(' ');
      if (Object.keys(err).length) { body.querySelector(err.title ? '#df-title' : err.severity ? '#df-sev' : '#df-area').focus(); return; }
      const id = `DEF-NEW-${String(S.defects.filter((x) => x.id.startsWith('DEF-NEW')).length + 1).padStart(2, '0')}`;
      S.defects.unshift({ id, title: d.title.trim(), severity: d.severity, area: d.area, portal: d.portal, status: 'open', note: 'Logged in this session' });
      logAction('Logged defect', id);
      close();
      toast(`${id} logged in this session.`);
      document.dispatchEvent(new CustomEvent('b5:defects'));
    });
  } });
}

function defects(ctx) {
  const render = (root) => {
    const list = filterDefects(S.defects, { severity: root.querySelector('#df-fsev').value, status: root.querySelector('#df-fst').value, q: root.querySelector('#df-q').value });
    const blocking = S.defects.filter(isBlocking).length;
    root.querySelector('#df-sum').innerHTML = `${pill(`${blocking} release-blocking (open S1/S2)`, blocking ? 'warn' : 'success')} <span class="caption">${list.length} shown</span>`;
    root.querySelector('#df-table').innerHTML = htmlTable({ caption: 'Issues and defects (DEMO, session)', columns: [{ label: 'ID' }, { label: 'Issue' }, { label: 'Severity' }, { label: 'Area' }, { label: 'Portal' }, { label: 'Status' }, { label: 'Note' }],
      rows: list.map((d) => [esc(d.id), esc(d.title), pill(SEVERITY[d.severity].label, SEVERITY[d.severity].tone), esc(d.area), esc(d.portal),
        `<label class="visually-hidden" for="ds-${d.id}">Status of ${esc(d.id)}</label><select class="select b5-sel" id="ds-${d.id}" data-dst="${d.id}">${DSTATUS.map(([k, l]) => `<option value="${k}"${k === d.status ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`, esc(d.note)]),
      empty: 'No defects match these filters.' });
  };
  return P(ctx, { description: 'Track issues by severity. Open S1 and S2 defects block release. Several sample rows describe real gaps of the prototype.', actions: `<button type="button" class="btn btn--primary" id="df-new">${icon('plus')}<span>Log defect</span></button>` }, `
    ${guard('Defects are kept in this session. “Fixed” stays unverified until a retest produces evidence.')}
    <div class="b4-toolbar">${search('df-q', 'Search defects', 'Search ID, issue, area…')}${select('df-fsev', 'Severity', [['all', 'All severities'], ...Object.entries(SEVERITY).map(([k, v]) => [k, v.label])], 'all')}${select('df-fst', 'Status', [['all', 'All statuses'], ...DSTATUS], 'all')}</div>
    <p id="df-sum" aria-live="polite"></p><div id="df-table"></div>`, (root) => {
    render(root);
    const rerender = () => render(root);
    root.querySelector('#df-q').addEventListener('input', rerender);
    root.querySelector('#df-fsev').addEventListener('change', rerender);
    root.querySelector('#df-fst').addEventListener('change', rerender);
    root.querySelector('#df-new').addEventListener('click', defectForm);
    document.addEventListener('b5:defects', rerender);
    window.addEventListener('hashchange', () => document.removeEventListener('b5:defects', rerender), { once: true });
    root.addEventListener('change', (e) => {
      const s = e.target.closest('[data-dst]');
      if (!s) return;
      const d = S.defects.find((x) => x.id === s.dataset.dst);
      d.status = s.value;
      logAction('Defect status', d.id, s.value);
      render(root);
      root.querySelector(`#ds-${CSS.escape(d.id)}`)?.focus();
      toast(`${d.id} set to ${s.selectedOptions[0].text} (session only).`);
    });
  });
}

/* ---------------- Regression matrix ---------------- */
const LEVEL = { automated: ['A', 'success', 'Automated prototype check'], manual: ['M', 'gold', 'Manual UAT planned'], backend: ['B', 'neutral', 'Needs backend'], none: ['—', 'none', 'No test case yet'] };

function matrix(ctx) {
  const rows = coverageMatrix(FEATURES, PORTAL_IDS, TEST_CASES);
  const gaps = rows.reduce((s, r) => s + r.cells.filter((c) => c.level === 'none').length, 0);
  return P(ctx, { description: 'Regression and traceability matrix across the six portals and features F00–F14, built from the test case library.' }, `
    ${guard('Coverage shows where test cases exist, not whether anything passed.')}
    <div class="legend b5-legend">${Object.values(LEVEL).map(([s, t, l]) => `<span><i class="b5-cell b5-cell--${t}" aria-hidden="true">${s}</i>${esc(l)}</span>`).join('')}</div>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Regression matrix"><table class="table b5-matrix"><caption>Feature × portal coverage (${gaps} gaps)</caption>
      <thead><tr><th scope="col">Feature</th>${PORTAL_IDS.map((p) => `<th scope="col" class="num">${esc(portalName(p))}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr><th scope="row"><strong>${esc(r.id)}</strong> ${esc(r.name)}</th>${r.cells.map((c) => { const [s, t, l] = LEVEL[c.level]; return `<td class="num"><span class="b5-cell b5-cell--${t}" title="${esc(l)}" aria-hidden="true">${s}</span><span class="visually-hidden">${esc(l)}${c.count ? `, ${c.count} case(s)` : ''}</span></td>`; }).join('')}</tr>`).join('')}</tbody>
    </table></div>`);
}

/* ---------------- Release checklist ---------------- */
function checklist(ctx) {
  const render = (root) => {
    const pr = checklistProgress(RELEASE_ITEMS, S.ticked);
    root.querySelector('#rc-bar').style.width = `${pr.percent}%`;
    root.querySelector('#rc-bar').parentElement.setAttribute('aria-valuenow', String(pr.percent));
    root.querySelector('#rc-count').textContent = pr.label;
    root.querySelector('#rc-gate').innerHTML = gateBanner();
  };
  return P(ctx, { description: 'Acceptance items required before launch. Tick items as a personal review aid; each one still needs attached, verified evidence.' }, `
    ${guard('Ticking is a self-review for this session only. It does not certify anything and never unlocks the release.')}
    <section class="card" aria-labelledby="rc-t"><div class="card__head"><h2 class="card__title" id="rc-t">Release readiness checklist</h2>${statusPill('demo')}</div>
      <div class="progress b5-progress" role="progressbar" aria-label="Self-review progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="rc-bar"></span></div>
      <p class="caption" id="rc-count" aria-live="polite"></p>
      <ul class="b5-checklist">${RELEASE_ITEMS.map((i) => `<li><label class="b5-check"><input type="checkbox" data-rc="${i.id}"${S.ticked.has(i.id) ? ' checked' : ''}><span><strong>${esc(i.label)}</strong><span class="caption">${i.tests.length ? `Tests: ${esc(i.tests.join(', '))}` : 'Owner signature'} · Evidence: none attached</span></span></label>${lockedButton('Attach evidence', LOCK_EVIDENCE)}</li>`).join('')}</ul>
    </section>
    <div class="section" id="rc-gate"></div>`, (root) => {
    render(root);
    root.addEventListener('change', (e) => {
      const c = e.target.closest('[data-rc]');
      if (!c) return;
      if (c.checked) S.ticked.add(c.dataset.rc); else S.ticked.delete(c.dataset.rc);
      render(root);
    });
  });
}

/* ---------------- Training ---------------- */
function training(ctx) {
  return P(ctx, { description: 'Training and adoption plan per portal role. Completion is not tracked yet, so it is shown as missing.' }, `
    ${guard('No learning platform is connected. Materials are outlines for Owner review.')}
    ${htmlTable({ caption: 'Training plan by role (DEMO)', columns: [{ label: 'Role' }, { label: 'Portal' }, { label: 'Modules' }, { label: 'Material' }, { label: 'Completion' }],
      rows: TRAINING.map((t) => [esc(t.role), esc(portalName(t.portal)), esc(t.modules.join(', ')), pill(t.material, t.material === 'Not started' ? 'neutral' : 'gold'), t.completed == null ? missing('Not tracked yet') : esc(t.completed)]) })}
    <div class="section grid grid--2">
      ${card('Adoption signals to watch (proposed)', bullets(['First order placed in each partner portal', 'Approval queue cleared within agreed time', 'Support questions per role per week', 'Opt-out and complaint rates after messages']), { eyebrow: 'Planning' })}
      ${card('Actions', `<div class="row">${lockedButton('Assign training', 'Needs user accounts and a learning platform in a future scope.', 'primary')}${lockedButton('Export materials', 'Materials are still outlines; export comes after Owner review.')}</div>`, { eyebrow: 'Locked' })}
    </div>`);
}

/* ---------------- Environments ---------------- */
function environments(ctx) {
  return P(ctx, { description: 'What exists in each environment today. Only the UI prototype runs; staging and production are not provisioned.' }, `
    ${guard('No environment is production-ready. A green check means the item exists, not that it was validated.')}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Environment readiness"><table class="table"><caption>Environment readiness (factual for the prototype)</caption>
      <thead><tr><th scope="col">Environment</th>${ENV_CHECKS.map(([, l]) => `<th scope="col" class="num">${esc(l)}</th>`).join('')}<th scope="col">Ready</th></tr></thead>
      <tbody>${ENVIRONMENTS.map((e) => { const r = envReadiness(e, ENV_CHECKS); return `<tr><th scope="row"><strong>${esc(e.name)}</strong><br><span class="caption">${esc(e.note)}</span></th>${ENV_CHECKS.map(([k, l]) => `<td class="num">${e.checks[k] ? `<span class="perm-yes" aria-hidden="true">✓</span><span class="visually-hidden">${esc(l)} present</span>` : `<span class="perm-no" aria-hidden="true">—</span><span class="visually-hidden">${esc(l)} missing</span>`}</td>`).join('')}<td>${pill(`${r.ok}/${r.total}`, r.ready ? 'success' : 'neutral')}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="section">${card('Before staging can exist', bullets(['Choose hosting and backend stack', 'Provision database with backups and point-in-time restore', 'Set up a server-side secret manager', 'Monitoring, logging and alerting', 'Deployment pipeline with rollback']), { eyebrow: 'Open decisions' })}</div>`);
}

/* ---------------- Go-live ---------------- */
function golive(ctx) {
  const g = gate();
  return P(ctx, { description: 'The Owner go/no-go decision. It stays LOCKED until evidence, security validation and a signed approval exist in a future scope.' }, `
    ${gateBanner()}
    <div class="section grid grid--split">
      ${card('Decision record', `${dl([['Decision', 'None recorded'], ['Release date', 'Not set (no assumed date)'], ['Approver', 'Owner / Director'], ['Signature', 'Not signed'], ['Evidence pack', `${RELEASE_ITEMS.length} items, 0 verified`], ['Open blockers', String(g.reasons.length)]])}
        <div class="row">${lockedButton('Approve go-live', LOCK_GOLIVE, 'primary')}${lockedButton('Sign decision', 'Signed approvals need verified identity and an audit backend.')}</div>`, { eyebrow: 'Owner approval', aside: pill('LOCKED', 'warn') })}
      ${card('Go-live needs', bullets(['Verified evidence for every acceptance item', 'No open S1/S2 defects', 'Security review: RBAC, API, secrets, webhooks', 'Backup restore rehearsed', 'Staging and production provisioned', 'Training completed per role', 'Signed Owner approval']), { eyebrow: 'Criteria' })}
    </div>`);
}

/* ---------------- Monitoring & rollback ---------------- */
function monitoring(ctx) {
  return P(ctx, { description: 'Proposed post-launch signals, alert thresholds and the rollback plan. Preview only: nothing is monitored yet.' }, `
    ${guard('No monitoring is connected. Thresholds are proposals for Owner review.')}
    ${htmlTable({ caption: 'Proposed monitors (DEMO)', columns: [{ label: 'Signal' }, { label: 'Alert when' }, { label: 'Response' }, { label: 'Current value' }, { label: 'Status' }],
      rows: MONITORS.map((m) => [esc(m.signal), esc(m.threshold), esc(m.action), missing('Not monitored'), statusPill('planning')]) })}
    <div class="section grid grid--2">
      ${card('Rollback plan (preview)', `<ol class="b5-ol">${ROLLBACK.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`, { eyebrow: 'Runbook draft' })}
      ${card('Actions', `<div class="row">${lockedButton('Trigger rollback', 'There is no deployment to roll back. Needs a deployment pipeline in a future scope.', 'primary')}${lockedButton('Pause all automations', 'Automations are not running. Kill switches live in the AI Agent Registry preview.')}</div>`, { eyebrow: 'Locked' })}
    </div>`);
}

export const LAUNCH_PAGES = { overview, tests, uat, defects, matrix, checklist, training, environments, golive, monitoring };

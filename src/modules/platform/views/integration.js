// F14 Integration & Automation screens. Every connector is disconnected; nothing is executed.
import { money } from '../../../data/format.js';
import { CONNECTORS, WORKFLOWS, EVENTS, RUN_SCENARIOS } from '../data/mock.js';
import { platformSession as S, logAction } from '../data/session.js';
import { STATUS_META, connectEligibility, connectorSummary, validateWorkflow, simulateRun, RUN_OUTCOME, agentDecision, nextQueueState, EVENT_OUTCOME, vaultRows } from '../logic/automation.js';
import { esc, icon, pill, toast, kpi, head, htmlTable, card, select, search, statusPill, missing, lockedButton, openDrawer, wireLocked, B5, page, guard, tiles, tonePill, dl, bullets } from './shared.js';

const P = (ctx, opts, body, mount) => page(head, ctx, opts, body, mount);
const connectorName = (id) => CONNECTORS.find((c) => c.id === id)?.name ?? id;
const statusPillFor = (s) => tonePill([STATUS_META[s].label, STATUS_META[s].tone, STATUS_META[s].note]);
const KIND = { trigger: 'Trigger', condition: 'Condition', rule: 'Business rule', ai: 'AI suggestion', approval: 'Approval gate', action: 'Action', verify: 'Verification', audit: 'Audit' };
const LOCK_CONNECT = 'Connecting needs a selected vendor, a backend with a secret manager, and Owner approval. Not available in the UI prototype.';
const pendingCount = () => S.queue.filter((q) => q.state === 'pending').length;

/* ---------------- Overview ---------------- */
function overview(ctx) {
  const sum = connectorSummary(CONNECTORS);
  const stages = ['trigger', 'condition', 'rule', 'ai', 'approval', 'action', 'verify', 'audit'];
  return P(ctx, { description: 'Preview connectors, automation workflows, AI agents and approval gates before any real integration is switched on.' }, `
    ${guard('All connectors are disconnected. No API calls, payments, messages, AI model calls or deployments happen in this batch.')}
    <section class="section grid grid--4" aria-label="Integration key figures">
      ${kpi({ label: 'Connectors', value: `${sum.disconnected} / ${sum.total}`, note: 'Disconnected (proposed categories)', period: 'Batch 5', unit: 'connectors', source: 'Connector registry', status: 'demo' })}
      ${kpi({ label: 'Workflow templates', value: String(WORKFLOWS.length), note: 'Simulation only', period: 'Batch 5', unit: 'workflows', source: 'NB-JE-OS-B5-001 examples', status: 'demo' })}
      ${kpi({ label: 'AI agents running', value: '0', note: 'No model connected; all start stopped', period: 'Batch 5', unit: 'agents', source: 'Agent registry', status: 'demo' })}
      ${kpi({ label: 'Pending approvals', value: String(pendingCount()), note: 'Sample queue, this session', period: 'Demo session', unit: 'items', source: 'Approval queue', status: 'demo' })}
    </section>
    <div class="section grid grid--split">
      ${card('Controlled automation', `<p class="small">Every workflow follows the same path. AI may suggest; a person approves; every step is audited.</p>
        <ol class="b5-flow" aria-label="Automation stages">${stages.map((k) => `<li class="b5-flow__step b5-kind--${k}">${esc(KIND[k])}</li>`).join('')}</ol>
        ${dl([['Idempotency', 'Required for external actions'], ['Retry', 'Exponential backoff, capped'], ['Failures', 'Dead-letter queue + compensation'], ['Override', 'Manual, audited'], ['Kill switch', 'Per workflow and per agent'], ['Observability', 'Event monitor + run history']])}`, { eyebrow: 'Policy', aside: statusPill('planning') })}
      ${card('What is real today', `<ul class="list">${[['Draft and simulate', 'Enabled', 'success'], ['Human approval', 'Session preview', 'gold'], ['External execution', 'Disabled', 'neutral'], ['Credentials', 'Never handled by the UI', 'neutral'], ['Production deployment', 'Locked', 'warn']].map(([k, v, t]) => `<li class="list__row"><span>${esc(k)}</span>${pill(v, t)}</li>`).join('')}</ul>`, { eyebrow: 'Safety' })}
    </div>
    <section class="section" aria-labelledby="f14-explore"><h2 id="f14-explore" class="card__title" style="margin-bottom:16px">Explore Integration & Automation</h2>${tiles(ctx)}</section>`);
}

/* ---------------- Registry ---------------- */
function connectorDrawer(c) {
  const el = connectEligibility(c);
  openDrawer(c.name, `
    <div class="row" style="gap:8px">${statusPillFor(c.status)}${pill(c.category, 'gold')}${pill('Proposed category', 'demo')}</div>
    <p class="small" style="margin-top:12px">${esc(c.purpose)}</p>
    ${dl([['Environment', esc(c.environment)], ['Owner', esc(c.owner)], ['Vendor', esc(c.vendor)], ['Last successful sync', 'Never'], ['Error queue', String(c.errorQueue)], ['Credential', 'Not configured (stored server-side in future)']])}
    <h3 class="b4-h3">Permission scope (least privilege, proposed)</h3>${bullets(c.scopes)}
    <h3 class="b4-h3">Data in / out</h3>${dl([['Receives', esc(c.dataIn.join(', ') || 'Nothing')], ['Sends', esc(c.dataOut.join(', ') || 'Nothing')]])}
    <h3 class="b4-h3">Contract gaps to close</h3>${bullets(c.contractGaps)}
    <h3 class="b4-h3">Why it cannot connect yet</h3>${bullets(el.reasons)}
    <h3 class="b4-h3">Audit trail</h3><div class="empty" role="status">${icon('inbox')}<h3>No activity</h3><p>This connector has never been connected.</p></div>
    <div class="row" style="justify-content:flex-end;margin-top:16px">${lockedButton('Connect', LOCK_CONNECT, 'primary')}</div>`, { eyebrow: 'Connector · DEMO', mount: (body) => wireLocked(body, { label: B5 }) });
}

function registry(ctx) {
  const cats = [...new Set(CONNECTORS.map((c) => c.category))];
  const render = (root) => {
    const q = root.querySelector('#ir-q').value.trim().toLowerCase();
    const cat = root.querySelector('#ir-cat').value;
    const list = CONNECTORS.filter((c) => (cat === 'all' || c.category === cat) && (!q || `${c.name} ${c.purpose} ${c.owner}`.toLowerCase().includes(q)));
    root.querySelector('#ir-list').innerHTML = list.length ? list.map((c) => `<article class="card b5-conn">
        <div class="card__head"><div><div class="eyebrow">${esc(c.category)}</div><h2 class="card__title">${esc(c.name)}</h2></div>${statusPillFor(c.status)}</div>
        <p class="small">${esc(c.purpose)}</p>
        ${dl([['Environment', esc(c.environment)], ['Owner', esc(c.owner)], ['Last sync', 'Never'], ['Error queue', String(c.errorQueue)], ['Credential', 'Not configured'], ['Scopes', esc(c.scopes.length)]])}
        <div class="row"><button type="button" class="btn btn--secondary btn--sm" data-conn="${c.id}">${icon('info')}<span>Details<span class="visually-hidden"> for ${esc(c.name)}</span></span></button>${lockedButton('Connect', LOCK_CONNECT)}</div>
      </article>`).join('') : `<div class="empty" role="status">${icon('inbox')}<h3>No connectors match</h3><p>Clear the search or choose another category.</p></div>`;
  };
  return P(ctx, { description: 'Proposed integration categories with environment, owner, permission scope, sync status and credential status. No vendor is selected or connected.' }, `
    ${guard('Connector names are categories, not confirmed vendors. Connect is disabled and no credential can be entered.')}
    <div class="b4-toolbar">${search('ir-q', 'Search connectors', 'Search by name, purpose or owner…')}${select('ir-cat', 'Category', [['all', 'All categories'], ...cats.map((c) => [c, c])], 'all')}</div>
    <div id="ir-list" class="grid grid--3 b5-cards" aria-live="polite"></div>`, (root) => {
    render(root);
    root.querySelector('#ir-q').addEventListener('input', () => render(root));
    root.querySelector('#ir-cat').addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-conn]'); if (b) connectorDrawer(CONNECTORS.find((c) => c.id === b.dataset.conn)); });
  });
}

/* ---------------- Workflow builder ---------------- */
const SIM = [['ok', 'Succeeds first time'], ['retry', 'Fails twice, then succeeds'], ['fail', 'Always fails'], ['dup', 'Duplicate event']];

function workflows(ctx) {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const render = (root) => {
    const wf = S.draftWorkflow;
    root.querySelector('#wb-steps').innerHTML = wf.steps.length ? wf.steps.map((s, i) => `<li class="b5-step b5-kind--${s.kind}">
        <div class="b5-step__main"><span class="b5-step__kind">${i + 1}. ${esc(KIND[s.kind])}${s.external ? ' · external' : ''}</span><strong>${esc(s.label)}</strong><span class="caption">${esc(s.detail)}</span></div>
        <div class="b5-step__ctl">
          <button type="button" class="icon-btn" data-step="up" data-i="${i}" aria-label="Move step ${i + 1} up"${i === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" class="icon-btn" data-step="down" data-i="${i}" aria-label="Move step ${i + 1} down"${i === wf.steps.length - 1 ? ' disabled' : ''}>↓</button>
          <button type="button" class="icon-btn" data-step="remove" data-i="${i}" aria-label="Remove step ${i + 1}">${icon('close')}</button>
        </div></li>`).join('') : `<li class="empty" role="status">${icon('inbox')}<h3>No steps</h3><p>Add a trigger to begin.</p></li>`;
    const v = validateWorkflow(wf);
    root.querySelector('#wb-check').innerHTML = `<div class="row" style="margin-bottom:8px">${v.ok ? pill('Passes safety checks', 'success') : pill(`${v.blocking.length} blocking issue(s)`, 'warn')}</div>
      ${v.blocking.length ? `<ul class="b4-issues">${v.blocking.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${v.warnings.length ? `<ul class="b4-issues b4-issues--warn">${v.warnings.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${dl([['Idempotency key', esc(wf.idempotencyKey || 'None')], ['Retry', `${wf.retry.maxAttempts} attempts, ${wf.retry.baseSeconds}s base, cap ${wf.retry.capSeconds}s`], ['Compensation', esc(wf.compensation || 'None')], ['Consent required', wf.consentRequired ? 'Yes' : 'No'], ['Connectors', esc(wf.connectors.map(connectorName).join(', ') || 'Internal only')], ['Kill switch', 'Available (UI placeholder)']])}`;
    root.querySelector('#wb-key').value = wf.idempotencyKey;
    root.querySelector('#wb-retry').value = wf.retry.maxAttempts;
  };
  const simulate = (root) => {
    const sc = root.querySelector('#wb-sim').value;
    const r = simulateRun(S.draftWorkflow, { failuresBeforeSuccess: sc === 'retry' ? 2 : sc === 'fail' ? Infinity : 0, duplicate: sc === 'dup' });
    const [label, tone] = RUN_OUTCOME[r.outcome];
    root.querySelector('#wb-out').innerHTML = `<div class="row" style="margin-bottom:8px">${pill(label, tone)}${pill('Simulated', 'demo')}</div>
      <ol class="b5-timeline">${r.timeline.map((t) => `<li><strong>Attempt ${t.attempt}</strong>${t.waitSeconds ? ` <span class="caption">after ${t.waitSeconds}s backoff</span>` : ''}<br><span class="small">${esc(t.result)}</span></li>`).join('')}</ol>
      <p class="caption">No connector was called. External steps are simulated.</p>`;
    logAction('Simulated', S.draftWorkflow.name, label);
  };
  return P(ctx, { description: 'Readable blocks: trigger, conditions, business rules, optional AI suggestion, approval gate, action, verification and audit. Edit the draft and run a simulation.' }, `
    ${guard('Workflows can be edited and simulated in this session only. Activation is locked; nothing is saved or executed.')}
    <div class="b4-toolbar">${select('wb-tpl', 'Template', WORKFLOWS.map((w) => [w.id, w.name]), S.draftWorkflow.id)}<button type="button" class="btn btn--ghost" id="wb-reset">Reset template</button></div>
    <div class="grid grid--split">
      <section class="card" aria-labelledby="wb-t"><div class="card__head"><div><div class="eyebrow">Draft · session only</div><h2 class="card__title" id="wb-t">Steps</h2></div>${statusPill('demo')}</div>
        <ol id="wb-steps" class="b5-steps" aria-live="polite"></ol>
        <form id="wb-add" class="b5-add" aria-label="Add a step">
          ${select('wb-kind', 'Step type', Object.entries(KIND), 'approval')}
          <div class="field b4-field b4-field--grow"><label for="wb-label">Step name</label><input id="wb-label" class="input" maxlength="60" placeholder="e.g. Finance approves"></div>
          <label class="b5-inline"><input type="checkbox" id="wb-ext"> Calls an external system</label>
          <button type="submit" class="btn btn--secondary">${icon('plus')}<span>Add step</span></button>
        </form>
      </section>
      <div class="stack">
        <section class="card" aria-labelledby="wb-c"><div class="card__head"><h2 class="card__title" id="wb-c">Safety checks</h2></div>
          <div class="grid grid--2"><div class="field"><label for="wb-key">Idempotency key</label><input id="wb-key" class="input" maxlength="60"></div>
          <div class="field"><label for="wb-retry">Max attempts</label><input id="wb-retry" class="input" type="number" min="1" max="10"></div></div>
          <div id="wb-check" aria-live="polite" style="margin-top:12px"></div></section>
        <section class="card" aria-labelledby="wb-s"><div class="card__head"><h2 class="card__title" id="wb-s">Simulate a run</h2></div>
          <div class="b4-toolbar">${select('wb-sim', 'Scenario', SIM, 'ok')}<button type="button" class="btn btn--primary" id="wb-run">${icon('sparkles')}<span>Simulate</span></button></div>
          <div id="wb-out" aria-live="polite"><p class="small">Pick a scenario to see retries, backoff, duplicates and dead-letter handling.</p></div>
          <div class="row" style="justify-content:flex-end;margin-top:12px">${lockedButton('Activate workflow', 'Activation needs a backend, connected systems and Owner approval. Not available in the UI prototype.')}</div></section>
      </div>
    </div>`, (root) => {
    render(root);
    root.querySelector('#wb-tpl').addEventListener('change', (e) => { S.draftWorkflow = clone(WORKFLOWS.find((w) => w.id === e.target.value)); root.querySelector('#wb-out').innerHTML = ''; render(root); });
    root.querySelector('#wb-reset').addEventListener('click', () => { S.draftWorkflow = clone(WORKFLOWS.find((w) => w.id === S.draftWorkflow.id)); render(root); toast('Template restored.'); });
    root.querySelector('#wb-steps').addEventListener('click', (e) => {
      const b = e.target.closest('[data-step]');
      if (!b) return;
      const i = Number(b.dataset.i), st = S.draftWorkflow.steps;
      if (b.dataset.step === 'remove') st.splice(i, 1);
      else { const j = b.dataset.step === 'up' ? i - 1 : i + 1; [st[i], st[j]] = [st[j], st[i]]; }
      render(root);
      root.querySelector(`[data-i="${Math.min(i, st.length - 1)}"][data-step="${b.dataset.step === 'remove' ? 'remove' : b.dataset.step}"]`)?.focus();
    });
    root.querySelector('#wb-add').addEventListener('submit', (e) => {
      e.preventDefault();
      const label = root.querySelector('#wb-label').value.trim();
      if (!label) { root.querySelector('#wb-label').focus(); toast('Give the step a name.'); return; }
      const kind = root.querySelector('#wb-kind').value;
      const ext = root.querySelector('#wb-ext').checked && kind === 'action';
      const st = S.draftWorkflow.steps;
      const at = st.at(-1)?.kind === 'audit' ? st.length - 1 : st.length; // keep audit last
      st.splice(at, 0, { kind, label, detail: 'Added in this session', ...(ext ? { external: true } : {}) });
      root.querySelector('#wb-label').value = '';
      render(root);
    });
    root.querySelector('#wb-key').addEventListener('input', (e) => { S.draftWorkflow.idempotencyKey = e.target.value.trim(); render(root); root.querySelector('#wb-key').focus(); });
    root.querySelector('#wb-retry').addEventListener('change', (e) => { S.draftWorkflow.retry.maxAttempts = Number(e.target.value) || 0; render(root); });
    root.querySelector('#wb-run').addEventListener('click', () => simulate(root));
  });
}

/* ---------------- Agents ---------------- */
function agents(ctx) {
  const render = (root) => {
    root.querySelector('#ag-list').innerHTML = S.agents.map((a) => {
      const d = agentDecision(a, { tool: a.allowedTools[0], confidence: 1 });
      return `<article class="card b5-agent">
        <div class="card__head"><div><div class="eyebrow">AI agent · DEMO</div><h2 class="card__title">${esc(a.name)}</h2></div>${a.killSwitch ? pill('Stopped', 'neutral') : pill('Released · idle', 'gold')}</div>
        <p class="small">${esc(a.purpose)}</p>
        ${dl([['Capabilities', esc(a.capabilities.join(', '))], ['Allowed tools', esc(a.allowedTools.join(', '))], ['Data scope', esc(a.dataScope)], ['Min. confidence', `${Math.round(a.minConfidence * 100)}%, below → human`], ['Human approval', esc(a.approval)], ['Rate limit', esc(a.rateLimit)], ['Budget cap', `${money(a.monthlyBudget)} / month ${statusPill('planning')}`], ['Evaluation', a.evaluation == null ? missing('Not evaluated: no model connected') : esc(a.evaluation)]])}
        <details class="b5-details"><summary>Prompt versions (${a.prompts.length})</summary><ul class="list">${a.prompts.map((p) => `<li class="list__row"><span><strong>${esc(p.version)}</strong> · ${esc(p.note)}</span><span class="caption">${esc(p.date)}</span></li>`).join('')}</ul></details>
        <div class="b5-kill">
          <button type="button" class="btn ${a.killSwitch ? 'btn--secondary' : 'btn--primary'} btn--sm" data-kill="${a.id}" aria-pressed="${a.killSwitch}">${icon('lock')}<span>Kill switch: ${a.killSwitch ? 'ON' : 'OFF'}<span class="visually-hidden"> for ${esc(a.name)}</span></span></button>
          <span class="caption">${esc(d.reason)}</span>
        </div>
      </article>`;
    }).join('');
  };
  return P(ctx, { description: 'Registry of proposed AI agents: capabilities, allowed tools, data scope, confidence and provenance, approval needs, rate and budget limits, prompt history, evaluation and kill switch.' }, `
    ${guard('No AI model is connected. Releasing a kill switch only changes this preview: agents stay idle and can never write, pay, send or deploy.')}
    <div id="ag-list" class="grid grid--2 b5-cards" aria-live="polite"></div>`, (root) => {
    render(root);
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kill]');
      if (!b) return;
      const a = S.agents.find((x) => x.id === b.dataset.kill);
      a.killSwitch = !a.killSwitch;
      logAction(a.killSwitch ? 'Kill switch ON' : 'Kill switch OFF', a.name);
      render(root);
      root.querySelector(`[data-kill="${a.id}"]`).focus();
      toast(a.killSwitch ? `${a.name} stopped.` : `${a.name} released in preview. Still idle: no model is connected.`);
    });
  });
}

/* ---------------- Events ---------------- */
const samplePayload = (e) => JSON.stringify({ id: e.id, type: e.type, source: e.source, idempotency_key: e.key, received_at: e.at, data: { note: 'synthetic sample, no personal data' } }, null, 2);

function events(ctx) {
  const render = (root) => {
    const src = root.querySelector('#ev-src').value;
    const out = root.querySelector('#ev-out').value;
    const list = EVENTS.filter((e) => (src === 'all' || e.source === src) && (out === 'all' || e.outcome === out));
    root.querySelector('#ev-table').innerHTML = htmlTable({ caption: 'Sample events (DEMO, not received from real systems)', columns: [{ label: 'Event' }, { label: 'Received' }, { label: 'Source' }, { label: 'Type' }, { label: 'Idempotency key' }, { label: 'Outcome' }, { label: '' }],
      rows: list.map((e) => [esc(e.id), esc(e.at), esc(connectorName(e.source)), `<code>${esc(e.type)}</code>`, `<code>${esc(e.key)}</code>`, tonePill(EVENT_OUTCOME[e.outcome]), `<button type="button" class="btn btn--ghost btn--sm" data-ev="${e.id}">Payload<span class="visually-hidden"> ${esc(e.id)}</span></button>`]),
      empty: 'No events match these filters.' });
  };
  return P(ctx, { description: 'Inbound webhook and event monitor: duplicates, signature checks and schema validation, shown with synthetic events.' }, `
    ${guard('No webhook endpoint exists. These are synthetic events used to preview how duplicates and invalid payloads are handled.')}
    <div class="b4-toolbar">${select('ev-src', 'Source', [['all', 'All sources'], ...CONNECTORS.map((c) => [c.id, c.name])], 'all')}${select('ev-out', 'Outcome', [['all', 'All outcomes'], ...Object.entries(EVENT_OUTCOME).map(([k, v]) => [k, v[0]])], 'all')}</div>
    <div id="ev-table" aria-live="polite"></div>
    <div class="row" style="justify-content:flex-end;margin-top:12px">${lockedButton('Replay event', 'Replays need a backend queue with idempotency. Not available in the UI prototype.')}</div>`, (root) => {
    render(root);
    root.querySelector('#ev-src').addEventListener('change', () => render(root));
    root.querySelector('#ev-out').addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ev]');
      if (!b) return;
      const ev = EVENTS.find((x) => x.id === b.dataset.ev);
      openDrawer(ev.id, `<div class="row" style="gap:8px">${tonePill(EVENT_OUTCOME[ev.outcome])}${pill('Synthetic', 'demo')}</div><p class="small" style="margin-top:12px">${esc(EVENT_OUTCOME[ev.outcome][2])}</p><pre class="b5-code" tabindex="0">${esc(samplePayload(ev))}</pre>`, { eyebrow: 'Event · DEMO' });
    });
  });
}

/* ---------------- Runs ---------------- */
function runs(ctx) {
  const data = RUN_SCENARIOS.map((r) => { const wf = WORKFLOWS.find((w) => w.id === r.workflow); return { ...r, wf, result: simulateRun(wf, r) }; });
  return P(ctx, { description: 'Automation run history from the simulator: attempts, backoff, duplicates skipped and dead-letter items.' }, `
    ${guard('Runs are produced by a deterministic simulator. No connector was called.')}
    <section class="section grid grid--3" aria-label="Run summary">
      ${Object.entries(RUN_OUTCOME).map(([k, [label]]) => kpi({ label, value: String(data.filter((d) => d.result.outcome === k).length), period: 'Demo session', unit: 'runs', source: 'Simulator', status: 'demo' })).join('')}
    </section>
    ${htmlTable({ caption: 'Simulated runs (DEMO)', columns: [{ label: 'Run' }, { label: 'Workflow' }, { label: 'Started' }, { label: 'Attempts', num: true }, { label: 'Outcome' }, { label: '' }],
      rows: data.map((d) => [esc(d.id), esc(d.wf.name), esc(d.startedAt), String(d.result.attempts), pill(...RUN_OUTCOME[d.result.outcome]), `<button type="button" class="btn btn--ghost btn--sm" data-run="${d.id}">Timeline<span class="visually-hidden"> ${esc(d.id)}</span></button>`]) })}`, (root) => {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-run]');
      if (!b) return;
      const d = data.find((x) => x.id === b.dataset.run);
      openDrawer(`${d.id} · ${d.wf.name}`, `<div class="row" style="gap:8px">${pill(...RUN_OUTCOME[d.result.outcome])}${pill('Simulated', 'demo')}</div>
        <ol class="b5-timeline">${d.result.timeline.map((t) => `<li><strong>Attempt ${t.attempt}</strong>${t.waitSeconds ? ` <span class="caption">after ${t.waitSeconds}s backoff</span>` : ''}<br><span class="small">${esc(t.result)}</span></li>`).join('')}</ol>
        ${dl([['Idempotency key', `<code>${esc(d.wf.idempotencyKey)}</code>`], ['Compensation', esc(d.wf.compensation)]])}`, { eyebrow: 'Run · DEMO' });
    });
  });
}

/* ---------------- Approval & exception queue ---------------- */
const RISK = { low: 'neutral', medium: 'gold', high: 'warn' };
const STATE = { pending: 'gold', approved: 'success', returned: 'warn', rejected: 'neutral' };
const queueButtons = (q) => q.state === 'pending'
  ? ['approve', 'return', 'reject'].map((a, i) => `<button type="button" class="btn btn--${i ? 'ghost' : 'secondary'} btn--sm" data-q="${a}" data-id="${q.id}">${a[0].toUpperCase() + a.slice(1)}<span class="visually-hidden"> ${esc(q.id)}</span></button>`).join('')
  : q.state === 'returned' ? `<button type="button" class="btn btn--ghost btn--sm" data-q="resubmit" data-id="${q.id}">Resubmit<span class="visually-hidden"> ${esc(q.id)}</span></button>` : '';

function queue(ctx) {
  const render = (root) => {
    const kind = root.querySelector('#q-kind').value;
    const list = S.queue.filter((q) => kind === 'all' || q.kind === kind);
    root.querySelector('#q-table').innerHTML = htmlTable({ caption: 'Approval and exception queue (DEMO, session only)', columns: [{ label: 'Item' }, { label: 'Type' }, { label: 'Summary' }, { label: 'Raised by' }, { label: 'Risk' }, { label: 'Approver' }, { label: 'State' }, { label: 'Decision' }],
      rows: list.map((q) => [esc(q.id), pill(q.kind === 'approval' ? 'Approval' : 'Exception', q.kind === 'approval' ? 'gold' : 'warn'), esc(q.summary), esc(q.from), pill(q.risk, RISK[q.risk]), esc(q.approver), pill(q.state, STATE[q.state]), `<div class="row" style="gap:4px;flex-wrap:nowrap">${queueButtons(q)}</div>`]) });
    root.querySelector('#q-audit').innerHTML = S.audit.length ? `<ul class="list">${S.audit.slice(0, 8).map((a) => `<li class="list__row"><span><strong>${esc(a.action)}</strong> · ${esc(a.target)}</span><span class="caption">${esc(a.at)} · ${esc(a.result)}</span></li>`).join('')}</ul>` : '<p class="small">No decisions yet in this session.</p>';
  };
  return P(ctx, { description: 'Items waiting for a person: approval gates from workflows and exceptions raised by rules, retries or AI confidence.' }, `
    ${guard('Decisions are recorded in this browser session only. Approving never executes the underlying action.')}
    <div class="b4-toolbar">${select('q-kind', 'Show', [['all', 'All items'], ['approval', 'Approvals'], ['exception', 'Exceptions']], 'all')}</div>
    <div id="q-table" aria-live="polite"></div>
    <div class="section">${card('Session audit log', '<div id="q-audit"></div>', { eyebrow: 'Audit · DEMO' })}</div>`, (root) => {
    render(root);
    root.querySelector('#q-kind').addEventListener('change', () => render(root));
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      const q = S.queue.find((x) => x.id === b.dataset.id);
      q.state = nextQueueState(q.state, b.dataset.q);
      logAction(`Decision: ${b.dataset.q}`, q.id, 'Recorded in session, nothing executed');
      render(root);
      toast(`${q.id} ${q.state}. Recorded in this session only; nothing was executed.`);
      root.querySelector('#page-title')?.focus({ preventScroll: true });
    });
  });
}

/* ---------------- Credential vault ---------------- */
function vault(ctx) {
  const rows = vaultRows(CONNECTORS);
  return P(ctx, { description: 'Where credentials will be governed. This screen lists metadata only and never accepts, stores or displays secret values.' }, `
    <div class="demo-banner b4-guard" role="note">${icon('shield')}<div><strong>No secrets in the frontend.</strong> There is no field to type a key. In a future backend, credentials live in a server-side secret manager; the UI will only ever show status, owner and rotation dates.</div></div>
    ${htmlTable({ caption: 'Credential metadata (DEMO)', columns: [{ label: 'Connector' }, { label: 'Reference name' }, { label: 'Status' }, { label: 'Storage' }, { label: 'Rotation' }, { label: 'Last rotated' }, { label: 'Owner' }],
      rows: rows.map((r) => [esc(r.name), `<code>${esc(r.label)}</code>`, pill(r.status, 'neutral'), esc(r.storage), esc(r.rotation), 'Never', esc(r.owner)]) })}
    <div class="section grid grid--2">
      ${card('Policy (proposed)', bullets(['Secrets are created and rotated only on the server, never in the browser.', 'Least-privilege scopes per connector; separate sandbox and production keys.', 'Access to secrets is logged and reviewed monthly.', 'Leaked or suspected keys are revoked first, investigated second.', 'AI agents never see credential values.']), { eyebrow: 'Governance' })}
      ${card('Actions', `<p class="small">These actions are intentionally unavailable in the UI prototype.</p><div class="row">${lockedButton('Add credential', 'Credentials are never entered in the frontend. A server-side secret manager is required (future backend).', 'primary')}${lockedButton('Rotate', 'Rotation runs server-side in a future backend.')}${lockedButton('Revoke', 'Revocation runs server-side in a future backend.')}</div>`, { eyebrow: 'Locked' })}
    </div>`);
}

/* ---------------- Health ---------------- */
function health(ctx) {
  return P(ctx, { description: 'Connector health at a glance. Without a backend there is nothing to measure, so values are shown as missing rather than invented.' }, `
    ${guard('Health figures need real traffic. Disconnected connectors show no uptime or latency.')}
    ${htmlTable({ caption: 'Connector health (DEMO)', columns: [{ label: 'Connector' }, { label: 'Status' }, { label: 'Uptime 7d' }, { label: 'Latency p95' }, { label: 'Last success' }, { label: 'Error queue', num: true }, { label: 'Dead-letter', num: true }],
      rows: CONNECTORS.map((c) => [esc(c.name), statusPillFor(c.status), missing('No traffic'), missing('No traffic'), 'Never', String(c.errorQueue), '0']) })}
    <div class="section">${card('Status styles (legend)', `<p class="small">How statuses will look once connectors exist. Shown for design review only; no connector is in these states.</p>
      <ul class="list">${Object.entries(STATUS_META).map(([k, m]) => `<li class="list__row"><span>${statusPillFor(k)}</span><span class="caption">${esc(m.note)}</span></li>`).join('')}</ul>`, { eyebrow: 'Design preview', aside: pill('Sample', 'demo') })}</div>`);
}

export const INTEGRATION_PAGES = { overview, registry, workflows, agents, events, runs, queue, vault, health };

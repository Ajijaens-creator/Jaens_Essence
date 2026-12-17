/**
 * Batch 2 reusable UI building blocks for AI-ready operations screens:
 * tabs, workflow stepper, contextual AI panel, smart form dialog, confirmation, approval queue,
 * audit history and loading skeleton. All are framework-free string renderers plus a `mount`.
 * They reuse Batch 1 tokens, classes (.card, .pill, .btn, .table…) and helpers.
 */
import { $, $$, esc } from './dom.js';
import { icon } from './icons.js';
import { demoPill, pill } from './components.js';
import { closeDialog, openDialog } from './dialog.js';
import { toast } from './toast.js';
import { auditFor, decide, decisionFor, logActivity } from '../app/ops-session.js';

/* ---------------- Status tones ---------------- */
const TONES = {
  success: ['paid', 'active', 'approved', 'passed', 'delivered', 'completed', 'matched', 'in stock', 'ok', 'received', 'restock', 'ready to ship', 'recorded', 'healthy'],
  warn: ['low', 'pending', 'awaiting', 'partial', 'variance', 'review', 'hold', 'short', 'critical', 'draft', 'warning', 'under evaluation', 'failed', 'rejected', 'out', 'expired', 'over'],
  gold: ['in transit', 'picking', 'packing', 'bundle', 'gift set', 'subsidized'],
};
/** Map a free-text status to a Batch 1 pill tone. */
export function statusTone(label) {
  const l = String(label).toLowerCase();
  for (const [tone, words] of Object.entries(TONES)) if (words.some((w) => l.includes(w))) return tone;
  return 'neutral';
}
export const statusPill = (label) => pill(label, statusTone(label));
export const st = (label) => ({ label, tone: statusTone(label) });

/* ---------------- Section card ---------------- */
export const sectionCard = ({ id, eyebrow, title, actions = '', body, cls = '' }) => `<section class="section card ${cls}" aria-labelledby="${id}">
  <div class="card__head"><div>${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}<h2 class="card__title" id="${id}">${esc(title)}</h2></div>${actions ? `<div class="row">${actions}</div>` : ''}</div>
  ${body}
</section>`;

/** A button handled by the view (data-ops="key"), visually consistent with Batch 1 buttons. */
export const opsButton = (label, key, { icon: ic, variant = 'secondary', size, attrs = '' } = {}) =>
  `<button type="button" class="btn btn--${variant}${size ? ` btn--${size}` : ''}" data-ops="${esc(key)}" ${attrs}>${ic ? icon(ic) : ''}<span>${esc(label)}</span></button>`;

/** Delegate clicks on [data-ops] inside `root` to `handlers[key](el, event)`. */
export function bindOps(root, handlers) {
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ops]');
    if (!t || !root.contains(t)) return;
    const fn = handlers[t.dataset.ops];
    if (fn) { e.preventDefault(); fn(t, e); }
  });
}

/* ---------------- Tabs ---------------- */
let tabUid = 0;
/** Accessible tabs (roving tabindex, arrow keys, Home/End). items: [{ id, label, html, count? }] */
export function tabs(label, items) {
  const id = `tabs-${++tabUid}`;
  return {
    render: () => `<div class="ops-tabs">
      <div class="tabs" role="tablist" id="${id}-list" aria-label="${esc(label)}">
        ${items.map((t, i) => `<button type="button" class="tab" role="tab" id="${id}-t-${t.id}" aria-controls="${id}-p-${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${t.id}">${esc(t.label)}${t.count != null ? ` <span class="tab__count">${esc(t.count)}</span>` : ''}</button>`).join('')}
      </div>
      ${items.map((t, i) => `<div class="tabpanel" role="tabpanel" id="${id}-p-${t.id}" aria-labelledby="${id}-t-${t.id}" tabindex="0"${i === 0 ? '' : ' hidden'}>${t.html}</div>`).join('')}
    </div>`,
    mount(root) {
      const list = $(`#${id}-list`, root);
      if (!list) return;
      const btns = $$('[role="tab"]', list);
      const select = (b, focus = true) => {
        btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $(`#${x.getAttribute('aria-controls')}`, root).hidden = !on; });
        if (focus) b.focus();
      };
      list.addEventListener('click', (e) => { const b = e.target.closest('[role="tab"]'); if (b) select(b); });
      list.addEventListener('keydown', (e) => {
        const i = btns.indexOf(document.activeElement);
        if (i < 0) return;
        const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: btns.length - 1 }[e.key];
        if (next == null) return;
        e.preventDefault();
        select(btns[(next + btns.length) % btns.length]);
      });
    },
  };
}

/* ---------------- Workflow stepper ---------------- */
const KIND = { human: ['user', 'Human step'], ai: ['sparkles', 'AI assisted'], approval: ['shield', 'Approval gate'], system: ['check', 'Rule-based'] };
/** steps: [{ label, kind: 'human'|'ai'|'approval'|'system', state: 'done'|'current'|'todo' }] */
export const workflow = (steps, caption) => `<ol class="flow" aria-label="${esc(caption ?? 'Workflow preview')}">
  ${steps.map((s, i) => `<li class="flow__step flow__step--${s.kind ?? 'human'}${s.state ? ` is-${s.state}` : ''}"${s.state === 'current' ? ' aria-current="step"' : ''}>
    <span class="flow__num" aria-hidden="true">${s.state === 'done' ? icon('check') : String(i + 1).padStart(2, '0')}</span>
    <span class="flow__label">${esc(s.label)}</span>
    <span class="flow__kind">${icon(KIND[s.kind ?? 'human'][0])}${KIND[s.kind ?? 'human'][1]}</span>
  </li>`).join('')}
</ol>`;

/* ---------------- Contextual AI panel ---------------- */
/** insights: [{ title, text, tone?, prompt? }] — deterministic suggestions, explained by the AI mock. */
export const aiPanel = ({ id = 'ai-panel', title = 'AI Copilot suggestions', insights, note }) => `<section class="section card ai-panel" aria-labelledby="${id}">
  <div class="card__head"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="ai-badge">${icon('sparkles')}</span><div><div class="eyebrow">Contextual · simulated</div><h2 class="card__title" id="${id}">${esc(title)}</h2></div></div>${demoPill('DEMO AI')}</div>
  <ul class="list">${insights.map((x) => `<li class="list__row ai-insight">
    <div class="list__main"><div class="list__title">${x.tone ? pill(x.tag ?? 'Suggestion', x.tone) + ' ' : ''}${esc(x.title)}</div><div class="list__meta">${esc(x.text)}</div></div>
    ${x.prompt ? `<button type="button" class="btn btn--ghost btn--sm" data-action="open-ai" data-prompt="${esc(x.prompt)}" aria-label="Ask AI: ${esc(x.title)}">${icon('sparkles')}<span>Ask AI</span></button>` : ''}
  </li>`).join('')}</ul>
  <p class="caption" style="margin-top:8px">${esc(note ?? 'Suggestions come from deterministic demo rules. AI never posts stock, prices or payments: every change needs human review and approval.')}</p>
</section>`;

/* ---------------- Audit history ---------------- */
const auditItems = (area, limit) => auditFor(area).slice(0, limit).map((a) => `<li class="list__row">
  <div class="list__main"><div class="list__title">${esc(a.action)}</div><div class="list__meta">${esc(a.actor)} · ${esc(a.at)}${a.session ? ' · this session' : ''}</div></div>${statusPill(a.status)}</li>`).join('');

export const auditCard = (area, { id = `audit-${area}`, limit = 6 } = {}) => sectionCard({
  id, eyebrow: 'Traceability', title: 'Activity & audit history', actions: demoPill('SAMPLE LOG'),
  body: `<ul class="list" data-audit="${esc(area)}" data-limit="${limit}" aria-live="polite">${auditItems(area, limit) || '<li class="list__row"><span class="small">No activity yet.</span></li>'}</ul>
    <p class="caption" style="margin-top:8px">Entries marked “this session” disappear on reload. Production audit logs will be immutable and permission-scoped.</p>`,
});

export function refreshAudit(root = document) {
  $$('[data-audit]', root).forEach((ul) => { ul.innerHTML = auditItems(ul.dataset.audit, Number(ul.dataset.limit) || 6); });
}

/* ---------------- Loading skeleton ---------------- */
export const skeleton = (lines = 3, label = 'Loading (simulated)…') =>
  `<div class="skeleton" role="status" aria-live="polite"><span class="visually-hidden">${esc(label)}</span>${Array.from({ length: lines }, (_, i) => `<span class="skeleton__line" style="width:${92 - i * 14}%"></span>`).join('')}</div>`;

/** Simulated async: show a skeleton in `el`, then render `fn()`. Keeps the prototype honest about latency. */
export function simulate(el, fn, { lines = 3, ms = 650, label } = {}) {
  el.innerHTML = skeleton(lines, label);
  el.setAttribute('aria-busy', 'true');
  setTimeout(() => { el.innerHTML = fn(); el.removeAttribute('aria-busy'); }, ms);
}

/* ---------------- Smart form dialog ---------------- */
let formUid = 0;
const fieldValue = (f, values) => values[f.name] ?? f.value ?? '';

function fieldHtml(f, values, uid, aiNames) {
  const id = `${uid}-${f.name}`;
  const v = fieldValue(f, values);
  const describedby = [f.hint ? `${id}-hint` : '', `${id}-err`].filter(Boolean).join(' ');
  const common = `id="${id}" name="${esc(f.name)}" aria-describedby="${describedby}"${f.required ? ' required aria-required="true"' : ''}`;
  let control;
  if (f.type === 'select') {
    control = `<select class="select" ${common}>${f.placeholder ? `<option value="">${esc(f.placeholder)}</option>` : ''}${f.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
  } else if (f.type === 'textarea') {
    control = `<textarea class="input textarea" rows="3" ${common} placeholder="${esc(f.placeholder ?? '')}">${esc(v)}</textarea>`;
  } else {
    const num = f.type === 'number';
    control = `<input class="input" type="${num ? 'number' : f.type ?? 'text'}" ${num ? `inputmode="numeric" step="${f.step ?? 1}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}` : ''} ${common} value="${esc(v)}" placeholder="${esc(f.placeholder ?? '')}" autocomplete="off">`;
  }
  const isAi = aiNames.has(f.name);
  return `<div class="field${f.full ? ' field--full' : ''}${isAi ? ' is-ai' : ''}">
    <label for="${id}">${esc(f.label)}${f.required ? ' <span class="req" aria-hidden="true">*</span>' : ''}${isAi ? ' <span class="ai-tag">AI suggested · review</span>' : ''}</label>
    ${f.prefix ? `<div class="input-affix"><span>${esc(f.prefix)}</span>${control}</div>` : control}
    ${f.hint ? `<p class="caption" id="${id}-hint">${esc(f.hint)}</p>` : ''}
    <p class="field__error" id="${id}-err" hidden></p>
  </div>`;
}

function readValues(form, fields) {
  const out = {};
  for (const f of fields) {
    const el = form.elements[f.name];
    if (!el) continue;
    const raw = el.value.trim();
    out[f.name] = f.type === 'number' ? (raw === '' ? '' : Number(raw)) : raw;
  }
  return out;
}

function validateValues(values, fields, custom) {
  const errors = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.required && (v === '' || v == null)) errors[f.name] = `${f.label} is required.`;
    else if (f.type === 'number' && v !== '') {
      if (Number.isNaN(v)) errors[f.name] = `${f.label} must be a number.`;
      else if (f.min != null && v < f.min) errors[f.name] = `${f.label} must be at least ${f.min}.`;
      else if (f.max != null && v > f.max) errors[f.name] = `${f.label} must be at most ${f.max}.`;
    }
  }
  return { ...errors, ...(custom?.(values) ?? {}) };
}

/**
 * Smart data-entry dialog: inline validation → review step → "submit for approval" (demo, never saved).
 * @param {object} o
 * @param {string} o.title
 * @param {string} [o.intro]
 * @param {Array} o.fields  [{ name, label, type, options, required, min, max, hint, full, prefix, value }]
 * @param {object} [o.aiFill]  values the "Suggest with AI" button fills in (marked for review)
 * @param {(v:object)=>string} [o.preview]  live calculation shown under the form
 * @param {(v:object)=>Array<[string,string]>} [o.review]  rows shown on the review step
 * @param {(v:object)=>object} [o.validate]  extra errors by field name
 * @param {string} o.area  audit area (module id)
 */
export function formDialog(o) {
  const uid = `frm-${++formUid}`;
  let values = { ...(o.values ?? {}) };
  let aiNames = new Set();

  const renderForm = () => openDialog({
    title: o.title, wide: true, initialFocus: 'input, select, textarea',
    body: `<form class="ops-form" id="${uid}" novalidate>
      ${o.intro ? `<p class="small" style="margin-bottom:12px">${esc(o.intro)}</p>` : ''}
      ${o.aiFill ? `<div class="smart-entry"><div><strong>${icon('sparkles')} Smart entry</strong><span class="caption">${esc(o.aiHint ?? 'Let the copilot pre-fill a draft from demo data. You review every field.')}</span></div>
        <button type="button" class="btn btn--secondary btn--sm" data-ai-fill>${icon('sparkles')}<span>Suggest with AI</span></button></div>` : ''}
      <div class="form-errors demo-banner" role="alert" hidden></div>
      <div class="form-grid">${o.fields.map((f) => fieldHtml(f, values, uid, aiNames)).join('')}</div>
      ${o.preview ? `<div class="form-preview" aria-live="polite">${o.preview(values)}</div>` : ''}
      <div class="dialog-actions">
        <span class="caption">${demoPill('DEMO')} Nothing is saved.</span>
        <div class="row"><button type="button" class="btn btn--ghost" data-action="close-layer">Cancel</button>
        <button type="submit" class="btn btn--primary">${icon('check')}<span>Review draft</span></button></div>
      </div>
    </form>`,
    onMount(body) {
      const form = $('form', body);
      const pv = $('.form-preview', body);
      form.addEventListener('input', () => { values = readValues(form, o.fields); if (pv) pv.innerHTML = o.preview(values); });
      $('[data-ai-fill]', body)?.addEventListener('click', (e) => {
        const b = e.currentTarget;
        b.setAttribute('aria-busy', 'true');
        b.disabled = true;
        $('span', b).textContent = 'Suggesting…';
        setTimeout(() => {
          values = { ...readValues(form, o.fields), ...o.aiFill };
          aiNames = new Set(Object.keys(o.aiFill));
          renderForm();
          toast('AI suggestions filled in (simulated). Review each highlighted field.');
        }, 600);
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        values = readValues(form, o.fields);
        const errors = validateValues(values, o.fields, o.validate);
        $$('.field__error', form).forEach((p) => { p.hidden = true; p.textContent = ''; });
        $$('[aria-invalid]', form).forEach((x) => x.removeAttribute('aria-invalid'));
        const box = $('.form-errors', form);
        const keys = Object.keys(errors);
        if (keys.length) {
          for (const k of keys) {
            const ctl = form.elements[k];
            const err = $(`#${uid}-${k}-err`, form);
            if (ctl) ctl.setAttribute('aria-invalid', 'true');
            if (err) { err.hidden = false; err.textContent = errors[k]; }
          }
          box.hidden = false;
          box.innerHTML = `${icon('info')}<div><strong>Please fix ${keys.length} field${keys.length > 1 ? 's' : ''}.</strong> ${keys.map((k) => esc(errors[k])).join(' ')}</div>`;
          form.elements[keys[0]]?.focus();
          return;
        }
        renderReview();
      });
    },
  });

  const renderReview = () => {
    const rows = o.review ? o.review(values) : o.fields.map((f) => [f.label, String(values[f.name] ?? '—') || '—']);
    openDialog({
      title: `Review · ${o.title}`, wide: true, initialFocus: '[data-submit]',
      body: `<div class="demo-banner" role="note">${icon('lock')}<div><strong>Draft only — DEMO.</strong> Submitting does not save or post anything. In production this draft would go to the approval queue with an audit entry.</div></div>
        <dl class="kv">${rows.map(([k, v]) => `<div class="kv__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${aiNames.size ? `<p class="caption">${icon('sparkles', { size: 12 })} ${aiNames.size} field(s) were suggested by AI and reviewed by you.</p>` : ''}
        <div class="dialog-actions"><button type="button" class="btn btn--ghost" data-back>Back to edit</button>
          <button type="button" class="btn btn--primary" data-submit>${icon('send')}<span>${esc(o.submitLabel ?? 'Submit for approval')}</span></button></div>`,
      onMount(body) {
        $('[data-back]', body).addEventListener('click', renderForm);
        $('[data-submit]', body).addEventListener('click', () => {
          closeDialog();
          logActivity(o.area, `${o.title}: draft submitted for approval`, { status: 'Not saved (demo)' });
          refreshAudit();
          toast('Demo only: the draft was not saved. In production it would wait in the approval queue.');
          o.onSubmit?.(values);
        });
      },
    });
  };

  renderForm();
}

/* ---------------- Confirmation ---------------- */
export function confirmDialog({ title, message, rows = [], confirmLabel = 'Confirm', danger = false, onConfirm }) {
  openDialog({
    title, initialFocus: '[data-cancel]',
    body: `<p class="small">${esc(message)}</p>
      ${rows.length ? `<dl class="kv">${rows.map(([k, v]) => `<div class="kv__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      <div class="demo-banner" role="note">${icon('info')}<div>Demo: the decision is kept for this browser session only. No stock, money or records change.</div></div>
      <div class="dialog-actions"><button type="button" class="btn btn--ghost" data-cancel>Cancel</button>
      <button type="button" class="btn btn--primary${danger ? ' btn--danger' : ''}" data-confirm>${esc(confirmLabel)}</button></div>`,
    onMount(body) {
      $('[data-cancel]', body).addEventListener('click', closeDialog);
      $('[data-confirm]', body).addEventListener('click', () => { closeDialog(); onConfirm?.(); });
    },
  });
}

/* ---------------- Approval queue ---------------- */
/**
 * items: [{ id, title, meta, area, risk, by }] — Approve / Reject with confirmation, decision kept per session.
 */
export function approvalQueue(items, { id = 'approvals', title = 'Approval queue', eyebrow = 'Human in the loop' } = {}) {
  const row = (it) => {
    const d = decisionFor(it.id);
    return `<li class="list__row approval-row" data-approval="${esc(it.id)}">
      <div class="list__main"><div class="list__title">${esc(it.title)}</div><div class="list__meta">${esc(it.meta)}${it.by ? ` · prepared by ${esc(it.by)}` : ''}</div></div>
      <div class="row" style="flex-wrap:nowrap">${it.risk ? pill(it.risk, it.risk === 'High' ? 'warn' : 'neutral') : ''}
      ${d ? statusPill(d === 'approved' ? 'Approved (demo)' : 'Rejected (demo)') : `<button type="button" class="btn btn--ghost btn--sm" data-decide="reject" aria-label="Reject ${esc(it.title)}">Reject</button>
        <button type="button" class="btn btn--primary btn--sm" data-decide="approve" aria-label="Approve ${esc(it.title)}">${icon('check')}<span>Approve</span></button>`}</div>
    </li>`;
  };
  const list = () => items.map(row).join('');
  return {
    render: () => sectionCard({ id, eyebrow, title, actions: pill(`${items.filter((i) => !decisionFor(i.id)).length} pending`, 'warn'),
      body: `<ul class="list" data-queue="${id}">${list()}</ul><p class="caption" style="margin-top:8px">Sensitive changes (adjustments, PO approval, returns, price changes) always need a named approver. Decisions here are session-only demo states.</p>` }),
    mount(root) {
      const ul = $(`[data-queue="${id}"]`, root);
      if (!ul) return;
      ul.addEventListener('click', (e) => {
        const b = e.target.closest('[data-decide]');
        if (!b) return;
        const it = items.find((x) => x.id === b.closest('[data-approval]').dataset.approval);
        const approve = b.dataset.decide === 'approve';
        confirmDialog({
          title: `${approve ? 'Approve' : 'Reject'} · ${it.title}`, message: approve ? 'Confirm that you have reviewed this item and approve it.' : 'Reject this item and send it back to the preparer.',
          rows: [['Item', it.title], ['Details', it.meta]], confirmLabel: approve ? 'Approve (demo)' : 'Reject (demo)', danger: !approve,
          onConfirm: () => {
            decide(it.id, approve ? 'approved' : 'rejected');
            logActivity(it.area, `${approve ? 'Approved' : 'Rejected'} ${it.title}`, { status: approve ? 'Approved (demo)' : 'Rejected (demo)' });
            ul.innerHTML = list();
            const badge = ul.closest('.card').querySelector('.card__head .pill');
            if (badge) badge.textContent = `${items.filter((i) => !decisionFor(i.id)).length} pending`;
            refreshAudit(root);
            toast(`${approve ? 'Approved' : 'Rejected'} for this session only (demo). Nothing was posted.`);
          },
        });
      });
    },
  };
}

/** Key/value list. */
export const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<div class="kv__row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

export const progress = (value, label) => `<div class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${Math.round(value)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(0, Math.min(100, value))}%"></span></div>`;

# ESSENCE Batch 4 — F10–F13 Finance & Intelligence (UI only)

Status: **Draft for Owner Review.** Stacked on Batch 3 (`feature/essence-batch3-sales-partners`), which stacks on Batch 2 and Batch 1.
No backend, database writes, live AI, payment or marketing integrations, secrets or production changes.

## Where it lives

Four workspaces inside the existing **Management** portal (no new portal), grouped in the sidebar under
"Intelligence · F10–F13". Each workspace has sub-pages at `#/management/<workspace>/<page>`.

| Workspace | Pages |
|---|---|
| F10 Finance & Accounting | Overview, Chart of Accounts, General Ledger, Accounts Receivable, Accounts Payable, Profit & Loss, Balance Sheet, Cash Flow, Reconciliation, Approval Queue, Audit Trail |
| F11 CRM & Loyalty | Overview, Customer Directory, Segments, Customer Journey, Loyalty Program, Retention & Win-back, Consent & Preferences, Service Cases |
| F12 Marketing & Campaign | Overview, Campaign Planner, Promotion Builder, Audience Builder, Creative Library, Attribution & ROI, Campaign Approvals |
| F13 Executive Command Center | Overview, Revenue Intelligence, SKU Contribution, Channel & Partner, Forecast & Scenarios, Strategic Alerts, AI Decision Brief, Data Sources |

The Batch 1 demo shells "Finance & COA", "Marketing Analytics" and "Reports & Forecast" are replaced by these workspaces.

## Code map

| Path | Purpose |
|---|---|
| `src/modules/intelligence/workspaces.js` | Workspace and sub-page metadata (used by portals, router, search) |
| `src/modules/intelligence/logic/*.js` | Pure deterministic rules: finance, CRM, marketing, executive, data status |
| `src/modules/intelligence/data/mock.js` | The single typed mock source for Batch 4. Customers come from Batch 3 fixtures, stock and HPP from Batch 2, SKUs/tiers/plan from Batch 1 |
| `src/modules/intelligence/data/session.js` | In-memory demo state (approvals, drafts). Lost on reload |
| `src/modules/intelligence/views/*.js` | Screens and shared Batch 4 UI (KPI card contract, provenance badges, drawer, dialog) |
| `src/modules/intelligence/ai.js` | Copilot knowledge for F10–F13 (Management portal only) |
| `src/styles/intelligence.css` | Styles, Batch 1 tokens only |

Shared-file edits: `data/portals.js` (four `workspace` modules with `group`), `app/router.js` (optional third hash
segment), `main.js` (group headings, nested sub-links, page-aware title/breadcrumb/AI context), `app/search.js`
(sub-pages indexed), `app/ai-mock.js` (Batch 4 responder + per-workspace chips), `views/registry.js`, `ui/icons.js` (5 icons).

## Demo vs real matrix

| Capability | In Batch 4 | Real later needs |
|---|---|---|
| 2027 net revenue target Rp2 M (monthly 50…370 jt) | PLANNING, shown everywhere with its badge | Owner-approved budget versioning |
| Opex assumptions 12 / 4 / 5 / 4 % | PLANNING, adjustable within NB ranges, labelled "not a margin" | Actual expense ledger |
| COGS / HPP | MISSING in P&L; Batch 2 BOM HPP shown as UNVERIFIED per unit on SKU page | Validated BOM costs |
| Gross profit, operating result | MISSING unless a COGS % scenario is typed (then SCENARIO) | Posted ledger |
| Balance sheet, cash flow | Structure only, all values MISSING | Ledger, bank feeds |
| Journals | DEMO, double-entry validated, session drafts, Post locked | Ledger backend, approval, audit, idempotency |
| AR / AP | DEMO invoices, aging by as-of date, approval states in session, Pay locked | Invoicing, payment integration |
| Reconciliation | Deterministic match / suggest / exception; confirm in session | Bank feeds |
| CRM profiles | Batch 3 sample customers + Batch 4 consent history; B2B partners separate | CRM backend, privacy review |
| Outbound messages | AI drafts only, consent-filtered, never sent | Messaging provider, consent service |
| Campaigns | Planner, builder with live governance checks, approvals in session, Publish locked | Channel integrations |
| ROAS | Never calculated (needs real spend + attributed revenue) | Ad accounts, attribution |
| Executive KPIs | Every card carries period, unit, source and status | Event model feeding all modules |
| AI Copilot | Scripted local answers; post/send/publish return blocked approval drafts | Model, tools, policy engine |

## Tests

* `npm test` – unit tests, including `tests/unit/intelligence.test.js` (targets sum to Rp2 M, no profit without COGS,
  opex ranges, double entry, aging, reconciliation, approval state machine, consent/opt-out, Batch 3 consent agreement,
  stacking/consent/pricing checks, ROAS guard, scenarios, KPI contract, routing, search, AI guardrails).
* `npm run test:e2e` – the route sweep now visits every workspace sub-page on desktop, tablet and mobile (heading, no console
  errors, no horizontal overflow); `tests/e2e/intelligence.spec.js` covers navigation, P&L, ledger drafts, approvals and
  audit, AR/balance sheet, CRM search and drawer, marketing stacking and approvals, executive filters and the AI drawer.
* `npm run screenshots` – Batch 4 images in `docs/screenshots/batch4/`.

## Open decisions for the Owner

1. Accept the illustrative channel mix (35/25/20/20) for planning, or supply one.
2. Confirm the loyalty tier names and the earning rule (draft: 1 point per Rp10.000).
3. Choose the attribution model (draft: referral code for partners, UTM last non-direct click 7 days for direct).
4. Confirm the promotion discount cap used by pricing governance (draft: 30%).
5. Validate HPP/BOM costs so COGS, gross profit and SKU contribution can move from UNVERIFIED/MISSING.

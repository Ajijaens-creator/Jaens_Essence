# ESSENCE Batch 5 — F14 Integration & Automation, F15 QA/UAT & Launch Readiness (UI only)

Status: **Draft for Owner Review.** Stacked on Batch 4 (`feature/essence-batch4-finance-intelligence`) → Batch 3 → Batch 2 → Batch 1.
Source docs: NB/NV/NP-JE-OS-B5-001 v1.0 and the Batch 5 master prompt.
No backend, real API, live AI, database writes, payments, WhatsApp messages, credentials, deployment or production changes.

## Where it lives

Two cross-portal **platform workspaces inside the Management portal** (Owner / Director), grouped in the sidebar as
"Platform · F14–F15". The six portals are unchanged; no seventh portal and no second navigation.

| Workspace | Route | Pages |
|---|---|---|
| F14 Integration & Automation | `#/management/integration/<page>` | Overview, Integration Registry, Workflow Builder, AI Agent Registry, Event & Webhook Monitor, Automation Runs, Approval & Exception Queue, Credential Vault, Integration Health |
| F15 QA, UAT & Launch | `#/management/launch/<page>` | Overview, Test Case Library, UAT Test Runs, Issue & Defect Tracker, Regression Matrix, Release Checklist, Training & Adoption, Environment Readiness, Go-Live Decision, Post-Launch & Rollback |

Module ids: `integration`, `launch` (portal `management`, module kind `platform`).

## Code map

| Path | Purpose |
|---|---|
| `src/modules/platform/workspaces.js` | Page metadata (used by portals, router, search, tests) |
| `src/modules/platform/data/mock.js` | Typed synthetic data: 6 connector categories, 5 workflows, 4 agents, events, runs, queue, 20 test cases, UAT runs, defects, release items, training, environments, monitors |
| `src/modules/platform/data/session.js` | In-memory demo state (kill switches, queue decisions, defects, draft workflow, checklist ticks, practice UAT results, audit log) |
| `src/modules/platform/logic/automation.js` | Workflow validation, capped exponential backoff, run simulator (duplicates, dead-letter), agent decision rules, queue state machine, vault metadata |
| `src/modules/platform/logic/launch.js` | Release gate, checklist progress, defect severity/filters/validation, coverage matrix, UAT summary, environment readiness |
| `src/modules/platform/views/*.js` | Screens; reuse the Batch 4 UI kit (KPI provenance contract, tables, drawer, dialog, locked buttons) |
| `src/modules/platform/ai.js` | Copilot knowledge for F14–F15 (platform workspaces only) |
| `src/styles/platform.css` | Styles, Batch 1 tokens only |

Shared-file edits (small): `data/portals.js` (two `platform` modules), `views/registry.js` (kind `platform`),
`app/ai-mock.js` (platform responder + chips), `styles/index.css`, and `intelligence/views/ui.js` (`wireLocked` takes a batch label).

## Demo vs real matrix

| Capability | In Batch 5 | Real later needs |
|---|---|---|
| Connectors (payment, shipping, marketplace, WhatsApp, JAENS Holding OS, AI provider) | Proposed categories, all **Disconnected**, Connect locked | Vendor choice, contracts, backend, secret manager, Owner approval |
| Credentials | Metadata only; no input field exists; never rendered | Server-side secret manager, rotation, access logs |
| Workflow builder | Edit steps in session; live safety checks; deterministic simulator | Workflow engine, queue, idempotency store, observability |
| Retry / idempotency / dead-letter / compensation | Simulated and unit-tested rules | Backend implementation |
| AI agents | Registry, limits, prompt history; kill switch toggles in preview; agents never run | Model provider, tool gateway, evaluation set, budget metering |
| Event monitor | Synthetic events (duplicate, bad signature, schema reject) | Webhook endpoints with signature verification |
| Approval / exception queue | Decisions recorded in session + audit log; nothing executes | Role policy, audit backend |
| Test cases | 20 cases over all NB acceptance areas; 8 reference automated checks of the **UI prototype** | Real test runs on staging |
| UAT | Planned cycles, no dates; practice results labelled "not evidence" | Testers, staging, evidence store |
| Defects | Sample + session-logged; S1/S2 open block release | Issue tracker |
| Release checklist | Self-review ticks; evidence attach locked | Evidence pipeline |
| Go-live | **LOCKED** always; Owner approval and signature locked | Verified evidence, security review, signed approval |
| Monitoring / rollback | Proposed thresholds and runbook | Monitoring stack, deploy pipeline |

## Tests

* `tests/unit/platform.test.js` (13 tests): six portals kept, routing/search, connectors never connect, **no secret-like
  strings in Batch 5 code**, vault has no inputs, workflow validation, backoff/duplicate/dead-letter, agents cannot act,
  queue state machine, gate stays LOCKED at 100% ticks, NB acceptance coverage, defect rules, matrix/UAT/environments, copilot guardrails.
* `tests/e2e/platform.spec.js` (9 tests × desktop/tablet/mobile): navigation, registry drawer and locked Connect, builder
  validation and simulations, kill switch, queue decisions, vault, defect form validation, checklist vs gate, UAT/matrix, copilot.
* The existing route sweep in `smoke.spec.js` covers all 19 new pages on three viewports automatically.
* Screenshots: `npm run screenshots` → `docs/screenshots/batch5/`.

## Open decisions for the Owner

1. Confirm the placement: F14/F15 inside Management (Owner) only, or also visible to an Operations / IT role.
2. Choose vendors per connector category (or confirm which are out of scope for launch).
3. Confirm approval thresholds (draft: purchases above Rp5 jt need Owner; every finance match confirmed by a person).
4. Confirm AI budget caps per agent (drafts shown as PLANNING).
5. Agree severity definitions S1–S4 and that open S1/S2 block release.
6. Name the UAT testers per partner portal and when cycles can start (no dates assumed).

# ESSENCE OS — Batch 2 (F03–F05) Product, Inventory & Operations

Status: **UI-only prototype for Owner Review.** Built on the Batch 1 shell (`feature/essence-batch1-ui-shell`).
Sources: NB-JE-OS-B2-001, NV-JE-OS-B2-001, NP-JE-OS-B2-001 (v1.0 drafts) and the Batch 2 HTML prototype.

All data is simulated. No backend, database, AI model, OCR, courier, supplier or ledger is connected,
and nothing is saved. Forms end in a "Draft only — DEMO" review step; approvals and stage moves are kept
for the current browser tab only and reset on reload.

## Screens (Operations portal, grouped in the sidebar)

| Route | Feature | What it shows |
|---|---|---|
| `#/operations/overview` | Overview | KPIs from the demo dataset, end-to-end workflow, attention list, ritual availability, module tiles |
| `#/operations/products` | F03 Product & SKU Master | 6 singles + 3 bundles, search + category/type/status filters, detail dialog (HPP breakdown, stock by warehouse, BOM), smart create/edit SKU form, AI Product Copilot |
| `#/operations/bundling` | F03 Bundle Builder & BOM | Three recipes with per-component HPP + individual box + one gift box, buildable kits, interactive builder with live HPP/margin and loss warning |
| `#/operations/pricing` | F03 Pricing & Margin | Simulator (product, channel tier, promo, target margin), margin chart, channel × SKU margin matrix, "propose price change" for Owner approval |
| `#/operations/inventory` | F04 Inventory & Warehouse | Warehouse switcher, stock with meters, multi-warehouse matrix, batch & expiry (FEFO), movement ledger, stock opname, adjustment, transfer, low-stock alert + reorder suggestions → PO draft, approval queue |
| `#/operations/purchasing` | F05 Suppliers & Purchase Orders | PO list and review (lines, totals, progress), supplier master, smart PO form (3 lines), PO approval |
| `#/operations/receiving` | F05 Receiving & QC | Receipt vs PO variance (partial / mismatch states), receiving form with lot/expiry rules, 7-point QC checklist with pass/fail gates |
| `#/operations/fulfillment` | F05 Picking & Packing | Fulfilment board by stage, consolidated pick list (bundles exploded, FEFO lot, gift boxes), packing checklist gate, kit assembly |
| `#/operations/shipping` | F05 Shipping & Returns | Shipments with tracking timeline and proof of delivery, shipment booking form, returns + approval, shipping-subsidy calculator (4% planning assumption) |
| `#/operations/copilot` | AI Operations Copilot | Invoice extraction with confidence + 3-way match, reorder recommendations, pick/pack drafts, daily brief, loading and error states, approval inbox, guardrails, audit trail |

Every module has: one primary action, contextual AI suggestions ("Ask AI" opens the drawer with that
question), a workflow preview marking human / AI / approval / rule-based steps, and an activity & audit
history. The AI drawer's suggestion chips are now module-aware for Operations.

## Business rules implemented (calculations only)

* Single SKU HPP = base HPP + Rp3.000 individual box.
* Bundle HPP = Σ components × (base HPP + individual box) + **one** gift box (Rp30.000 / Rp15.000).
  Complete Ritual Rp234.250, Shower Ritual Rp128.250, Skin & Scent Ritual Rp106.000 (unit-tested).
* Bundles hold no stock; availability = scarcest component. Pick lists explode bundles into components.
* FEFO: lots sorted by expiry; ≤ 90 days critical, ≤ 180 days warning (display bands, adjustable).
* Reorder suggestion: up to 2 × reorder point, rounded up to 10 (demo rule, needs Owner confirmation).
* Shipping subsidy budget = 4% of Jaens net sales (planning assumption from NB, not a courier rate).

## Architecture

* `src/data/operations.js` — DEMO fixtures. **Extends** the Batch 1 catalog (`data/catalog.js`) by SKU id
  instead of duplicating it. Later batches should import `OPS_SINGLES`, `OPS_BUNDLES`, `LOTS`, etc.
* `src/data/operations-calc.js` — pure, deterministic maths (HPP, margin, BOM, stock, FEFO, reorder, PO, receiving, picking).
* `src/app/ops-session.js` — in-memory session state (approval decisions, session audit entries).
* `src/ui/ops.js` — reusable blocks: `tabs`, `workflow`, `aiPanel`, `formDialog` (validation → review → demo submit, "Suggest with AI"),
  `confirmDialog`, `approvalQueue`, `auditCard`, `simulate`/`skeleton`, `statusPill`.
* `src/ui/dialog.js` — rich dialogs in the shell's single `#dialog` (Batch 1 demo dialog unchanged).
* `src/views/ops/*.js` — one file per screen, registered in `views/registry.js` as `ops*` kinds.
* `src/styles/operations.css` — Batch 2 styles using Batch 1 tokens only.

Small Batch 1 edits: grouped sidebar (`module.group`) in `main.js` `renderChrome()`, Operations module
list in `data/portals.js`, new AI intents (`reorder`, `expiry`, `hpp`, `receiving`, `fulfil`) and
`suggestions(portalId, moduleId)` in `app/ai-mock.js`. No Batch 1 view was removed.

## Tests

* `npm test` — unit tests incl. `tests/unit/operations.test.js` (catalog consistency, HPP/BOM, stock, FEFO, reorder, PO, receiving, picking).
* `npm run test:e2e` — every route on desktop/tablet/mobile (h1, console errors, overflow) plus
  `tests/e2e/operations.spec.js` (forms, validation, AI fill, builder, simulator, tabs, approvals, QC, packing gate, copilot states).
* `npm run screenshots` — review images into `docs/screenshots/batch2/`.

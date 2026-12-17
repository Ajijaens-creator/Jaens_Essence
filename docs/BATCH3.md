# ESSENCE OS — Batch 3 (F06–F09) Sales & Partner Ecosystem

**Status:** UI-only preview for Owner review. Stacked on Batch 2 (`feature/essence-batch2-operations-ui`), which is stacked on Batch 1. Neither base branch was merged when this work started.

## What was built

Four of the six existing portals were deepened inside the same shell. No new app, portal or navigation system was added.

| Portal | Module (route) | Screen |
|---|---|---|
| **F06 Commerce** | `#/commerce/pos` | Point of Sale: product cards, search and type filter, quantity steppers, selling location from Operations stock, CRM customer reuse, active promotion, basket, one-screen checkout preview, demo payment buttons, status timeline |
| | `#/commerce/marketplace` | Retail Orders: all channels, filter, order lifecycle timeline per order |
| | `#/commerce/crm` | Customer CRM: segments, consent, scripted follow-up drafts with approval card |
| | `#/commerce/campaigns` | Promotions: list, validated promotion preview form, approval above 20% |
| | `#/commerce/payments` | Payments & Returns: payment states, refund review with approval card |
| | `#/commerce/reports` | Sales Reports: retail GMV vs Jaens net revenue by channel, chart with units and period |
| **F07 Distributor** | `#/distributor/reorder` | Purchase & Reorder: tier card and progress, wholesale catalog at 40%, HQ availability (Batch 2 lots, bundles via BOM), recommended reorder, prepaid PO review, upgrade preview (future orders only), PO history |
| | `#/distributor/stock` | My Stock: days of cover, reorder suggestion, rituals assembled from components |
| | `#/distributor/b2b` | B2B Customers |
| | `#/distributor/sales` | Sales & Margin: guided B2B sale with cost/margin preview, sales history with margin |
| | `#/distributor/targets` | Quarterly Targets: pace vs time elapsed, monthly chart, tier card, margin simulator |
| **F08 Agent & Seller** | `#/agent/buy`, `/inventory`, `/customers`, `/targets` | Same partner components at Agen 1 (30%) pricing |
| | `#/agent/orders` | Sell to Customer: mobile-first 5 steps (products → quantity → price preview → customer → review), one primary action per step |
| **F09 Dropship** | `#/dropship/catalog` | Shareable Catalog with commission per product and demo share links |
| | `#/dropship/referrals` | Referral Links: link list, demo link generator, **attribution tester** |
| | `#/dropship/orders` | Submit Customer Order: products, customer form with validation, referral code, review, commission accrual |
| | `#/dropship/tracking` | Order Tracking: per-order timeline, courier placeholders, commission state |
| | `#/dropship/wallet` | Commission Wallet: earned vs pending vs eligible vs paid vs void, explainer, ledger |
| | `#/dropship/payouts` | Payout History and payout request (approval card, Approve disabled) |

Catalog pages (`#/distributor/catalog`, `#/agent/catalog`) keep the Batch 1 tier-priced catalog.

## Business rules applied (NB-JE-OS-B3-001)

- Nine sale SKUs and prices from `src/data/catalog.js` (Batch 1). No second catalog.
- Tiers from `src/data/partners.js` (Batch 1): Distributor Utama Rp50 jt/40%, Berkembang Rp30 jt/35%, Agen 1 Rp10 jt/30%, Agen 2 Rp5 jt/25%, Reseller Stok Rp2 jt/20% (proposed), Dropship Rp0/15% **commission**.
- Dropship sells at retail and accrues 15% commission; it never gets a wholesale price. Wholesale discount, promotions and commission never stack.
- Exactly one attribution source per order: typed referral code, else link click, else none. Stock partners buying wholesale never earn referral commission.
- Tier qualification by single or 30-day cumulative purchase; upgrades shown as applying to future orders only.
- Bundles hold no stock: sellable rituals come from component stock through the Batch 2 BOM (`bundleBuildable`, `explodeOrder`).
- Order states modelled for the UI: draft → submitted → confirmed → paid → allocated → packed → shipped → delivered, with returned/refunded/cancelled exits.
- Refunds, payouts, promotions above 20% and outbound messages show an approval card with Approve disabled.

## Code layout

```
src/modules/sales/
  logic.js        pure pricing, attribution, commission, stock-from-BOM, targets (unit tested)
  fixtures.js     deterministic DEMO data keyed on Batch 1 SKU and tier ids
  components.js   timeline, quantity stepper, product grid, summary, approval card
  ai.js           Sales / Partner / Dropship Copilot scripted intents
  views/          commerce.js, partner.js, dropship.js, index.js (SALES_VIEWS)
src/styles/sales.css
tests/unit/sales.test.js, tests/e2e/sales.spec.js, tests/e2e/screenshots-batch3.spec.js
```

Edits to shared files are small registrations: `data/portals.js` (module kinds/labels for the four portals), `views/registry.js` (spread `SALES_VIEWS`), `views/shared.js` (`pageHead` accepts custom actions), `views/overview.js` (module meta text), `app/ai-mock.js` (calls `salesRespond` first on sales portals), `styles/index.css`, `package.json` (screenshot script covers both specs).

Stable shapes for later backend work: draft order (`draftOrder`), attribution result (`resolveAttribution`), commission entry and wallet summary (`commissionStatus`, `walletSummary`), and `ORDER_FLOW`/`ORDER_EXITS`.

## Simulated vs implemented

Implemented in the browser only: navigation, filters, search, calculators, steppers, forms with validation, previews, timelines, approval cards, scripted copilot answers.

**Not implemented:** saving orders, checkout, payment capture, receipts, stock reservation or deduction, commission eligibility engine, commission settlement, payouts, refunds, messaging, courier tracking, real referral links (all use `example.invalid`), real AI. No backend, database, API key or secret is used.

## Test results

- `npm run lint`: clean
- `npm test`: 40/40 unit tests pass (14 new Batch 3 tests)
- `npm run build`: OK
- `npm run test:e2e`: 92 passed on desktop, tablet and mobile after merging the Batch 2 screens (every route checked for heading, console errors and horizontal overflow, plus 10 Batch 3 interaction flows)

## Questions for Owner review

1. Attribution priority (code over link) and the 7-day window are proposals.
2. Commission eligibility after delivery plus a return window, and twice-monthly payouts, are proposals.
3. Resale price policy: the seller flow allows a custom price and flags prices above retail for review.
4. Promotions above 20% requiring approval is an assumed threshold.
5. Report assumptions: 8% marketplace fee and 36% average wholesale discount, used only to illustrate GMV vs net revenue.

## Merge with Batch 2 screens

Batch 2 `e5030bf` is merged in. Conflicts in `app/ai-mock.js`, `views/registry.js` and `styles/index.css` were resolved by keeping both batches. Batch 3 now reuses Batch 2's `suggestions(portalId, moduleId)` (module-aware chips via `salesSuggestions`) and `ui/dialog.js` `openDialog`. The Batch 1/2 demo-dialog smoke test moved from `#/distributor/reorder` (now a live purchase builder) to the demo-only "Stock count" control on `#/distributor/stock`.

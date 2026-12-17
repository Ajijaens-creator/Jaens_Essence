# Batch 1 (F00–F02): implementation notes

Source documents: NB-JE-OS-B1-001 (business baseline), NV-JE-OS-B1-001 (visual & UX) and
NP-JE-OS-B1-001 (implementation brief), all v1.0 drafts for Owner review.

## Scope delivered

| Area | Status |
|---|---|
| F00 Global shell: sidebar, topbar, portal switcher, breadcrumb, mobile menu | Done |
| F01 Six portal dashboards and navigation for all modules (F03–F15 as labelled demo shells) | Done |
| F02 ESSENCE AI Copilot drawer (mocked), contextual per portal and page | Done |
| Global search, notifications drawer, Settings preview, Roles & Permissions preview | Done |
| Design tokens and reusable components (buttons, cards, tables, modal, drawer, toast, forms, chart, demo banners) | Done |
| Demo seed: 9 SKUs, 6 partner tiers, 2027 plan and cost assumptions | Done |

## Repository audit (before this work)

The repository `Ajijaens-creator/Jaens_Essence` was **empty**: no commits, no branches, no README.
There was no existing code, route, configuration, secret or workflow to preserve. Following NP step 1,
the app starts from the provided standalone HTML prototype, restructured as a Vite + vanilla JS
module project. No framework was imposed, so a later batch can still choose React or Next.js.

## Assumptions to confirm (Owner)

1. **Bundle composition.** NB gives only item counts. The demo assumes Shower Ritual = Body Wash,
   Shampoo and Conditioner, and Skin & Scent Ritual = Body Lotion, Body Scrub and Body Mist.
2. **SKU codes** (`YLS-LOT-100`, …) are invented placeholders.
3. **Monthly phasing** of the Rp2 M target reuses the prototype's illustrative curve (Rp50 jt → Rp370 jt,
   totalling exactly Rp2.000 jt).
4. **Role × portal permission matrix** is a proposal and is not enforced.
5. **F-number mapping.** The brief asks for F03–F15 navigation, but the documents do not map F-numbers
   to modules, so modules are labelled "demo shell · later batch" rather than given invented F-codes.
6. **Icons** are an in-repo placeholder line set. They must be replaced by an approved, licensed icon
   set before production (NV).
7. UI copy is English, as in the prototype. Bahasa Indonesia is listed as a later-batch option.

## Known limitations

- No persistence: notification read state and chat history reset on reload.
- Permissions are not enforced; the role switcher simply changes the portal.
- Charts are static SVG. There is no live data or date-range filtering.
- Lifestyle photography is not included (NV: may be added later for product-facing screens).

## Test summary

- `npm run lint`: ESLint clean.
- `npm test`: 14 unit tests covering NB seed values, bundle savings, partner pricing and no-stacking
  rules, plan totals, dataset integrity, AI intents (EN/ID), that sensitive AI actions are blocked,
  search and the router.
- `npm run test:e2e`: 12 scenarios × 3 viewports (desktop 1440×900, tablet 820×1180, mobile 390×844).
  The scenarios cover every route (all 6 portals × all modules + system pages) for an `h1`, no console
  errors and no horizontal overflow; portal switching; sidebar `aria-current`; the mobile menu (inert
  background, Escape, focus return); search (Ctrl+K, filtering, Enter navigation, empty state); demo
  dialogs (Escape, focus return); table filtering with an empty state; the AI mock (context,
  approval-blocked actions); notifications; the skip link; the settings form; and accessible names.

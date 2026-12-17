# ESSENCE — AI-Native Business OS

**Batch 1 (F00–F02): UI shell prototype.** Interface only, with simulated data. There is no backend,
no database, no payments and no live AI.

ESSENCE is the customer-facing wordmark. *Jaens Essence* is the internal OS/project identity and
*Your Love Scent* is the first product line. The visual direction is **Feminine Romantic Luxury**:
ivory, blush, rose and champagne gold, with Playfair Display and DM Sans.

## What's inside

- **Six portals**: Management, Operations, Distributor, Agent & Seller, Dropship Seller and Commerce.
  A single account uses a contextual role switcher (prototype only).
- **Global shell**: a desktop sidebar that turns into an off-canvas menu on tablet and mobile, a portal
  switcher, breadcrumb, global search (`Ctrl/⌘ K` or `/`), a notifications drawer, Settings, and a
  Roles & Permissions preview.
- **ESSENCE AI Copilot (DEMO)**: a contextual drawer backed by a deterministic keyword mock.
  It makes no model or API calls and holds no secrets. Sensitive actions such as orders, payments and
  payouts only produce an *approval-required* draft, and that draft cannot be executed.
- **Demo seed data** from the business baseline: 9 SKUs (6 singles and 3 rituals), 6 partner tiers,
  the 2027 Rp2 miliar planning scenario and cost assumptions. Every sample metric is labelled DEMO.
- **F03–F15 screen shells**: every portal module is navigable as a clearly labelled demo shell.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static build in dist/ (relative paths, can be hosted from any sub-path)
npm run preview    # serve the build at http://localhost:4173
```

## Quality checks

```bash
npm run lint       # ESLint
npm test           # unit tests (node:test): seed data, AI mock, search, router
npm run test:e2e   # Playwright smoke and responsive tests on desktop 1440, tablet 820 and mobile 390
npm run screenshots  # regenerate docs/screenshots/*
```

Playwright uses its bundled Chromium (`npx playwright install chromium`). To use a locally installed
Chrome instead, set `PW_CHROME_PATH=/path/to/chrome`.

## Project structure

```
index.html              entry
src/main.js             app bootstrap: routing, shell wiring, search, notifications, AI drawer
src/app/                router (hash based), ai-mock (Copilot engine), search index
src/data/               demo seed data: catalog, partners, plan, portals (IA), demo datasets
src/ui/                 shell template, icons, components, data table, chart, layers (modal/drawer), toast
src/views/              screen renderers + registry.js (module kind → view)
src/styles/             tokens.css (design tokens), base, layout, components
tests/unit, tests/e2e   node:test unit tests and Playwright specs
docs/                   implementation notes, integration guide, screenshots
```

For how later batches plug new screens into the shell, see [docs/INTEGRATION.md](docs/INTEGRATION.md).
For Batch 1 scope, assumptions and limitations, see [docs/BATCH1.md](docs/BATCH1.md).

## Guardrails

- UI only: no backend, database, payments or production deployment.
- Prices, tiers and targets are planning inputs, not approved launch figures or financial actuals.
- No secrets in the browser, no external network calls (fonts are self-hosted through `@fontsource`).
- Changes go through feature branches and an Owner-reviewed pull request.

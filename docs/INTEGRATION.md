# Integration guide for later batches

The goal is for later batches to add **new files plus small registration edits** without rewriting
Batch 1 code.

## 1. Where portals and their navigation live

`src/data/portals.js` is the single source of truth for the information architecture. Each portal has
`id`, `name`, `icon`, `role`, an optional partner `tier`, `metrics` (overview cards) and an ordered
`modules` array. The sidebar ("Workspace" section), search index, breadcrumb, overview "Explore modules"
list and router are all generated from it.

```js
// data/portals.js
m('inventory', 'Inventory & Warehouse', 'warehouse', 'records', { dataset: 'stock', ctx: { scale: 4 } })
//  id (URL)   label in nav/breadcrumb  icon name    view kind   extra options passed to the view
```

The route is `#/<portalId>/<moduleId>`, for example `#/operations/inventory`. `settings` and
`permissions` are system pages that are available under every portal.

**Grouped sub-navigation (implemented in Batch 4):** a module may set `group` (sidebar heading) and `pages`
(sub-pages at `#/<portal>/<module>/<page>`, resolved by `parseHash` and passed to the view as `page`).
See `docs/BATCH4.md`. Original note: Batch 1 renders a flat list. To group modules (for example Batch 4's four
Management workspaces), add an optional `group: 'Finance'` field to modules and update `renderChrome()`
in `src/main.js` to render one `nav-label` heading per group. That is a small, contained edit. If a
module needs sub-pages, use a third hash segment (`#/management/finance/coa`) and extend `parseHash`
in `src/app/router.js`. Keep `module.id` unique within a portal.

## 2. How screens are registered

`src/views/registry.js` maps a module `kind` to a renderer:

```js
export const VIEWS = { overview, records, catalog, bundles, tiers, revenue, settings, permissions };
```

A renderer receives `{ portal, module }` and returns either an HTML string or `{ html, mount(root) }`.
`mount` runs after the HTML is inserted, so use it for event listeners scoped to `root`.
To add a screen:

1. Create `src/views/<your-view>.js` that exports a renderer.
2. Add it to `VIEWS` under a new kind.
3. Point the module in `data/portals.js` at that kind.

Each page **must** render an `h1` with `id="page-title" tabindex="-1"`. The router moves focus there
on navigation, and the e2e test checks every route for it. `pageHead()` in `src/views/shared.js` does
this for you.

## 3. Shared UI helpers

| Helper | File | Purpose |
|---|---|---|
| `pageHead({portal, module, description, newLabel, actions, badge})` | `views/shared.js` | Standard header, demo badge, New/Export/AI actions |
| `metricCard`, `demoPill`, `pill(label, tone)`, `demoBanner`, `emptyState`, `pageFooter` | `ui/components.js` | Cards and labels (tones: neutral, gold, success, warn, demo) |
| `table({columns, rows, caption})` | `ui/components.js` | Accessible table; a cell can be `{label, tone}` and renders as a pill |
| `filterableTable({...}).render()/mount(root)` | `ui/datatable.js` | Table with search, status filter and empty state |
| `demoButton(label, {icon, variant, action})` | `ui/components.js` | A control that is not live yet and opens an explanatory dialog |
| `askAiButton(prompt, label)` | `ui/components.js` | Opens the AI drawer and asks `prompt` |
| `barChart({labels, values, unit, title})` | `ui/chart.js` | SVG chart with a screen-reader data table |
| `icon(name)` | `ui/icons.js` | Line icon set (placeholder) |
| `openLayer(el)` / `closeLayer(el)` | `ui/layers.js` | Focus-trapped modal/drawer stack; Escape closes it |
| `toast(message)` | `ui/toast.js` | Polite status message |
| `esc(text)` | `ui/dom.js` | **Always** escape interpolated data |

Behaviour is wired through `data-action` attributes, delegated in `src/main.js`: `open-ai`
(with optional `data-prompt`), `open-search`, `open-notifs`, `demo` (with `data-demo="Title"`),
`close-layer`, and `switch-portal`. A `<form data-demo-form="Title">` opens the demo dialog on submit.

## 4. AI Copilot context

The drawer always reads the current `{ portal, module }` from router state. That drives the context
line, the portal-specific suggestion chips (`suggestions(portalId)`) and the answers, for example
partner prices for the portal's tier. To add knowledge, extend `INTENTS` and the `switch` in
`src/app/ai-mock.js`, and add chips in `suggestions()`. Rules: no network, no writes, and every
sensitive action returns an `approval` object, never an executed result. Unit tests enforce this.

## 5. Design tokens

All colours, type, spacing (8px rhythm), radii and shadows are in `src/styles/tokens.css`. Use the
`var(--…)` tokens; do not hard-code new brand colours. Breakpoints are ≥1024 for the desktop sidebar,
768–1023 for tablet with an off-canvas menu, and <768 for mobile.

## 6. Data

Demo datasets are in `src/data/demo.js` (deterministic, seeded). Add a generator under `DATASETS` and
reference it with `{ dataset: 'name' }` from a `records` module. Never imply sample data is real:
label it DEMO, illustrative or an assumption.

## 7. Commands

`npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`. The e2e suite visits **every** route
on desktop, tablet and mobile, and fails on console errors, a missing `h1` or horizontal overflow. New
modules are covered automatically.

## 6. Role layer (role-based demo screens)

Routes may carry `?role=<roleId>` (e.g. `#/commerce/shift?role=retail-cashier`); otherwise the active
role per portal comes from session state. The sidebar is `modulesFor(portal, role)`, not
`portal.modules`. When a later batch adds a module to a portal, also add its id to the relevant role
templates in `src/data/roles.js`, otherwise it shows the "not in your menu" permission state for
those roles. Renderers receive `{ portal, module, role }`. See `docs/ROLE-DEMO.md`.

import { test, expect } from '@playwright/test';
import { PORTALS } from '../../src/data/portals.js';

// Modules with sub-pages (Batch 4 workspaces) contribute one route per page.
const ALL_ROUTES = PORTALS.flatMap((p) => [...p.modules.flatMap((m) => (m.pages ? m.pages.map((pg) => `#/${p.id}/${m.id}/${pg.id}`) : [`#/${p.id}/${m.id}`])), `#/${p.id}/settings`, `#/${p.id}/permissions`]);

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('every portal and module route renders a heading with no errors or horizontal overflow', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await page.goto('./');
  for (const r of ALL_ROUTES) {
    await page.evaluate((h) => (location.hash = h), r);
    await expect(page.locator('#page-title'), r).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${r}`).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test('default route redirects to Management overview; unknown module shows a friendly page', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/management\/overview$/);
  // Batch 5 role demo: the overview is now the default role's dashboard (Owner / CEO).
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Owner / CEO workspace');
  await page.goto('./#/agent/does-not-exist');
  await expect(page.getByText('This page isn’t part of the prototype')).toBeVisible();
  await page.getByRole('link', { name: 'Back to Agent & Seller overview' }).click();
  await expect(page).toHaveURL(/#\/agent\/overview$/);
});

test('portal switcher changes portal, nav and breadcrumb', async ({ page }) => {
  await page.goto('./#/management/overview');
  await page.getByLabel('Switch portal').selectOption('dropship');
  await expect(page).toHaveURL(/#\/dropship\/overview$/);
  await expect(page.locator('#breadcrumb')).toContainText('Dropship Seller');
  await expect(page.locator('#portal-chip')).toContainText('Dropship Seller');
  await expect(page.getByText('Your partner tier (demo)')).toBeVisible();
});

test('sidebar navigation marks the current page', async ({ page, isMobile }, info) => {
  await page.goto('./#/operations/overview');
  if (info.project.name !== 'desktop') await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Portal modules' }).getByRole('link', { name: 'Inventory & Warehouse' }).click();
  await expect(page).toHaveURL(/#\/operations\/inventory$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inventory & Warehouse');
  await expect(page.locator('#nav [aria-current="page"]')).toHaveText('Inventory & Warehouse');
  await expect(page.locator('#page-title')).toBeFocused();
  void isMobile;
});

test('mobile/tablet menu opens, traps focus behind it and closes with Escape', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'sidebar is always visible on desktop');
  await page.goto('./#/commerce/overview');
  const sidebar = page.locator('#sidebar');
  await expect(sidebar).not.toBeInViewport();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(sidebar).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => document.getElementById('mainwrap').inert)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(sidebar).not.toBeInViewport();
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('global search: Ctrl+K, filter, arrow keys and Enter navigate', async ({ page }) => {
  await page.goto('./#/management/overview');
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: /Search portals/ });
  await expect(input).toBeFocused();
  await input.fill('scrub');
  await expect(page.getByRole('option', { name: /Body Scrub/ })).toBeVisible();
  await input.fill('payout');
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/dropship\/payouts$/);
  await expect(page.locator('#search')).toBeHidden();
  await page.getByRole('button', { name: /Search/ }).first().click();
  await page.getByRole('combobox', { name: /Search portals/ }).fill('zzzz');
  await expect(page.getByText('No matches for “zzzz”')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search')).toBeHidden();
});

test('demo action opens an explanatory dialog; Escape closes it and focus returns', async ({ page }) => {
  // Batch 3 made #/distributor/reorder a live purchase builder; its stock page keeps a demo-only control.
  await page.goto('./#/distributor/stock');
  const btn = page.getByRole('button', { name: 'Stock count' });
  await btn.click();
  const dialog = page.getByRole('dialog', { name: /Partner stock count/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Not live in Batch 1');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(btn).toBeFocused();
  await btn.click();
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(dialog).toBeHidden();
});

test('table filter narrows rows and shows an empty state', async ({ page }) => {
  await page.goto('./#/operations/products');
  const rows = page.locator('table tbody tr');
  await expect(rows).toHaveCount(9);
  await page.getByPlaceholder('Search this list…').fill('ritual');
  await expect(rows).toHaveCount(3);
  await page.getByPlaceholder('Search this list…').fill('qqqq');
  await expect(page.getByText('No matching records')).toBeVisible();
});

test('AI Copilot mock: answers, shows context, blocks sensitive actions', async ({ page }) => {
  await page.goto('./#/agent/overview');
  await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
  const drawer = page.getByRole('dialog', { name: 'ESSENCE AI' });
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('#ai-context')).toContainText('Agent & Seller');
  const input = drawer.getByLabel('Message ESSENCE AI');
  await expect(input).toBeFocused();
  await input.fill('Cek stok');
  await input.press('Enter');
  await expect(drawer.locator('.msg--ai').last()).toContainText('simulated samples');
  await drawer.getByRole('button', { name: 'Create order' }).click();
  await expect(drawer.getByText('Draft order · requires approval')).toBeVisible();
  const approve = drawer.getByRole('button', { name: 'Approve' });
  await expect(approve).toHaveAttribute('aria-disabled', 'true');
  await approve.click({ force: true }); // still focusable/clickable so it can explain why it is disabled
  await expect(page.locator('.toast')).toContainText('disabled');
  await drawer.getByRole('button', { name: 'Discard draft' }).click();
  await expect(drawer.getByText('Draft order · requires approval')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('notifications drawer: mark all read clears the indicator', async ({ page }) => {
  await page.goto('./#/management/overview');
  await expect(page.locator('#notif-dot')).toBeVisible();
  await page.getByRole('button', { name: /Notifications, 3 unread/ }).click();
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.locator('#notif-dot')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible();
});

test('skip link and settings demo form', async ({ page }) => {
  await page.goto('./#/management/settings');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('dialog', { name: 'Save profile' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Active role', { exact: true }).selectOption('commerce:outlet-supervisor');
  await expect(page).toHaveURL(/#\/commerce\/overview$/);
  await expect(page.locator('#portal-chip')).toContainText('Outlet Supervisor');
});

test('no element on the overview lacks an accessible name (buttons/links)', async ({ page }) => {
  await page.goto('./#/management/overview');
  const unnamed = await page.evaluate(() => [...document.querySelectorAll('button, a[href]')].filter((el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    return !(el.getAttribute('aria-label') || el.textContent.trim());
  }).map((el) => el.outerHTML.slice(0, 80)));
  expect(unnamed).toEqual([]);
});

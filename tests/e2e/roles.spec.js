import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ROLES } from '../../src/data/roles.js';
import { PORTALS, findPortal } from '../../src/data/portals.js';
import { modulesFor } from '../../src/app/role-context.js';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}
const go = (page, hash) => page.evaluate((h) => (location.hash = h), hash);

test('all 17 roles: every menu route renders a focused heading, no errors, no horizontal overflow', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await page.goto('./');
  for (const role of ROLES) {
    const portal = findPortal(role.portal);
    for (const m of modulesFor(portal, role)) {
      const h = `#/${portal.id}/${m.id}?role=${role.id}`;
      await go(page, h);
      await expect(page.locator('#page-title'), h).toBeVisible();
      await expect(page.locator('#portal-chip'), h).toContainText(role.name);
      await expect(page.locator('#nav a.nav-link'), h).toHaveCount(modulesFor(portal, role).length);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow on ${h}`).toBeLessThanOrEqual(0);
    }
    await go(page, `#/${portal.id}/permissions?role=${role.id}`);
    await expect(page.locator('#mine-title')).toContainText(role.name);
  }
  expect(errors).toEqual([]);
});

test('six portal switch paths land on each portal’s default role dashboard', async ({ page }) => {
  await page.goto('./#/management/overview');
  for (const p of PORTALS) {
    await page.getByLabel('Switch portal').selectOption(p.id);
    await expect(page).toHaveURL(new RegExp(`#/${p.id}/overview$`));
    const first = ROLES.find((r) => r.portal === p.id);
    await expect(page.locator('#portal-chip')).toContainText(first.name);
    await expect(page.locator('#page-title')).toBeVisible();
  }
});

test('role switcher updates dashboard, sidebar, breadcrumb and AI prompts', async ({ page }, info) => {
  await page.goto('./#/management/overview');
  if (info.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByLabel('Active role (demo)').selectOption('finance-manager');
  } else {
    await page.getByLabel('Switch role').selectOption('finance-manager');
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Finance Manager workspace');
  await expect(page.locator('#nav')).toContainText('Payout Preparation');
  await expect(page.locator('#nav')).not.toContainText('Audit Log');
  if (info.project.name !== 'mobile') await expect(page.locator('#breadcrumb')).toContainText('Finance Manager');
  await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
  await expect(page.locator('#ai-context')).toContainText('Finance Manager');
  await page.locator('#ai-chips').getByRole('button', { name: 'What can I access?' }).click();
  await expect(page.locator('#chat')).toContainText('As Finance Manager');
  await page.keyboard.press('Escape');
  // the role persists for the portal across navigation
  await go(page, '#/management/reports');
  await expect(page.locator('#portal-chip')).toContainText('Finance Manager');
});

test('dashboard role tiles switch role; a menu the role lacks shows the permission state', async ({ page }) => {
  await page.goto('./#/commerce/overview?role=retail-cashier');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Retail Cashier workspace');
  await go(page, '#/commerce/marketplace');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Retail Orders isn’t in your menu');
  await page.getByRole('button', { name: 'Switch to E-Commerce Admin' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Retail Orders');
  await expect(page.locator('#portal-chip')).toContainText('E-Commerce Admin');
  await go(page, '#/commerce/overview');
  await page.getByRole('button', { name: /Outlet Supervisor/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Outlet Supervisor workspace');
});

test('quick actions: denied is locked, gated opens approval request, form validates and saves nothing', async ({ page }) => {
  await page.goto('./#/agent/overview?role=agen-level-1');
  const locked = page.getByRole('button', { name: /Change my price tier/ });
  await expect(locked).toHaveAttribute('aria-disabled', 'true');
  await locked.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#toast, .toast').first()).toContainText('deny by default');

  await page.getByRole('button', { name: /Buy stock/ }).click();
  const dlg = page.getByRole('dialog', { name: 'Buy stock' });
  await expect(dlg).toContainText('Approval required');
  await dlg.getByLabel('Quantity').fill('0');
  await dlg.getByRole('button', { name: 'Preview approval request' }).click();
  await expect(dlg.getByLabel('Quantity')).toHaveAttribute('aria-invalid', 'true');
  await expect(dlg.getByLabel('Quantity')).toBeFocused();
  await dlg.getByLabel('Quantity').fill('2');
  await dlg.getByLabel('Promo code (optional)').fill('DEMO10');
  await expect(dlg.locator('#rd-quote')).toContainText('no stacking');
  await expect(dlg.locator('#rd-quote')).toContainText('Agen 1');
  await dlg.getByRole('button', { name: 'Preview approval request' }).click();
  await expect(dlg).toContainText('not saved');
  await expect(dlg).toContainText('ESSENCE HQ sales admin');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: /Buy stock/ })).toBeFocused();
});

test('workspace: row detail, search, and empty / error / no-access state previews', async ({ page }) => {
  await page.goto('./#/operations/opname?role=warehouse-supervisor');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stock Opname');
  await page.getByRole('button', { name: 'View YLS-SCR-100' }).click();
  const d = page.getByRole('dialog');
  await expect(d).toContainText('What Warehouse Supervisor could do');
  await page.keyboard.press('Escape');
  await page.getByRole('searchbox', { name: /Search Stock count/ }).fill('mist');
  await expect(page.getByText('1 of 9 records')).toBeVisible();
  for (const [state, text] of [['Empty', 'No stock opname yet'], ['Error', 'Couldn’t load Stock Opname'], ['No access', 'You don’t have access to these records']]) {
    await page.getByRole('radio', { name: state }).click();
    await expect(page.getByRole('radio', { name: state })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText(text)).toBeVisible();
  }
  await page.getByRole('radio', { name: 'Error' }).click();
  await page.getByRole('button', { name: 'Retry (loads demo data)' }).click();
  await expect(page.getByRole('button', { name: 'View YLS-LOT-100' })).toBeVisible();
});

test('cashier touch POS: basket is local only, checkout opens a preview', async ({ page }) => {
  await page.goto('./#/commerce/overview?role=retail-cashier');
  await page.locator('.pos-tile', { hasText: 'Body Mist' }).click();
  await page.locator('.pos-tile', { hasText: 'Body Mist' }).click();
  await expect(page.locator('#pos-basket')).toContainText('Body Mist × 2');
  const box = await page.locator('.pos-tile').first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.getByRole('button', { name: 'Checkout (preview)' }).click();
  await expect(page.getByRole('dialog', { name: 'Checkout' })).toContainText('Allowed in this preview');
});

test('role matrix page: 17 roles, not-enforced warning, switch from matrix', async ({ page }) => {
  await page.goto('./#/management/permissions');
  await expect(page.getByText('UI is not a security boundary.')).toBeVisible();
  await expect(page.locator('.table--matrix tbody tr:not(.matrix__group)')).toHaveCount(17);
  await page.getByRole('button', { name: 'Dropship Reseller' }).click();
  await expect(page).toHaveURL(/#\/dropship\/permissions$/);
  await expect(page.locator('#mine-title')).toContainText('Dropship Reseller');
});

test('accessibility (axe, WCAG A/AA) on every role dashboard', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./');
  const problems = [];
  for (const role of ROLES) {
    await go(page, `#/${role.portal}/overview?role=${role.id}`);
    await expect(page.locator('#portal-chip')).toContainText(role.name);
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('#sidebar[aria-hidden="true"]').analyze();
    for (const v of res.violations) problems.push(`${role.id}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`);
  }
  const extra = [['#/management/permissions?role=owner-ceo'], ['#/operations/opname?role=warehouse-supervisor'], ['#/commerce/marketplace?role=retail-cashier'], ['#/agent/overview?role=agen-level-1', /Buy stock/]];
  for (const [h, open] of extra) {
    await go(page, h);
    await expect(page.locator('#page-title')).toBeVisible();
    if (open) { await page.getByRole('button', { name: open }).click(); await page.getByRole('dialog').waitFor(); await page.waitForTimeout(500); }
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('#sidebar[aria-hidden="true"]').analyze();
    for (const v of res.violations) problems.push(`${h}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`);
    if (open) await page.keyboard.press('Escape');
  }
  expect(problems).toEqual([]);
});

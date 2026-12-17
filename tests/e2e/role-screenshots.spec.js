import { test } from '@playwright/test';
import { ROLES } from '../../src/data/roles.js';

// Review screenshots for the role demo into docs/screenshots/roles/. Run: npm run screenshots
const OUT = 'docs/screenshots/roles';

test.describe('role screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture review images');

  test('17 role dashboards', async ({ page }, info) => {
    test.setTimeout(120_000);
    const n = info.project.name;
    if (n === 'tablet') test.skip();
    for (const [i, r] of ROLES.entries()) {
      await page.goto(`./#/${r.portal}/overview?role=${r.id}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${OUT}/${n}-${String(i + 1).padStart(2, '0')}-${r.id}.png`, fullPage: n === 'desktop' });
    }
  });

  test('role screens and states', async ({ page }, info) => {
    const n = info.project.name;
    const shot = async (name, fullPage = false) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350); await page.screenshot({ path: `${OUT}/${n}-${name}.png`, fullPage }); };
    await page.goto('./#/management/permissions?role=owner-ceo'); await shot('role-matrix', n === 'desktop');
    await page.goto('./#/commerce/marketplace?role=retail-cashier'); await shot('permission-state');
    await page.goto('./#/operations/opname?role=warehouse-supervisor'); await shot('workspace');
    await page.getByRole('radio', { name: 'Error' }).click(); await shot('workspace-error');
    await page.goto('./#/agent/overview?role=agen-level-1');
    await page.getByRole('button', { name: /Buy stock/ }).click();
    await page.getByLabel('Promo code (optional)').fill('DEMO10');
    await shot('draft-no-stacking');
    await page.keyboard.press('Escape');
    await page.goto('./#/dropship/overview?role=dropship-reseller');
    await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
    await page.locator('#ai-chips').getByRole('button', { name: 'Request payout' }).click();
    await page.getByText('Sensitive action · blocked in demo').waitFor();
    await shot('ai-role-context');
    await page.keyboard.press('Escape');
    if (n !== 'desktop') { await page.getByRole('button', { name: 'Open menu' }).click(); await shot('menu-role-switcher'); }
  });
});

import { test } from '@playwright/test';
import { PORTALS } from '../../src/data/portals.js';

// Produces review screenshots into docs/screenshots/. Run: npm run screenshots
const OUT = 'docs/screenshots';

test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture review images');

  for (const p of PORTALS) {
    test(`portal ${p.id}`, async ({ page }, info) => {
      await page.goto(`./#/${p.id}/overview`);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${OUT}/${info.project.name}-${p.id}-overview.png`, fullPage: info.project.name !== 'desktop' ? false : true });
    });
  }

  test('module screens and overlays', async ({ page }, info) => {
    const n = info.project.name;
    const shot = async (name) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${OUT}/${n}-${name}.png` }); };
    await page.goto('./#/management/revenue'); await shot('management-revenue');
    await page.goto('./#/distributor/catalog'); await shot('distributor-catalog');
    await page.goto('./#/operations/bundling'); await shot('operations-bundling');
    await page.goto('./#/management/permissions'); await shot('permissions');
    await page.goto('./#/agent/overview');
    await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
    await page.locator('#ai').getByRole('button', { name: 'Create order' }).click();
    await page.getByText('Draft order · requires approval').waitFor();
    await shot('ai-copilot');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: /Search portals/ }).fill('ritual');
    await shot('search');
    await page.keyboard.press('Escape');
    if (n !== 'desktop') { await page.getByRole('button', { name: 'Open menu' }).click(); await page.waitForTimeout(300); await shot('menu-open'); }
  });
});

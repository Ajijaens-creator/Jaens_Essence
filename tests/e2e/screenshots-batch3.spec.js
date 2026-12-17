import { test } from '@playwright/test';

// Batch 3 review screenshots into docs/screenshots/batch3/. Run: npm run screenshots
const OUT = 'docs/screenshots/batch3';
const ROUTES = ['commerce/pos', 'commerce/marketplace', 'commerce/crm', 'commerce/reports', 'distributor/reorder', 'distributor/targets', 'agent/orders', 'agent/inventory', 'dropship/catalog', 'dropship/referrals', 'dropship/orders', 'dropship/wallet'];

test.describe('batch 3 screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture review images');
  test('screens', async ({ page }, info) => {
    test.setTimeout(120_000);
    const n = info.project.name;
    for (const r of ROUTES) {
      await page.goto(`./#/${r}`);
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
      await page.evaluate(() => document.fonts.ready);
      if (r === 'commerce/pos') {
        await page.getByRole('button', { name: 'Increase Complete Ritual' }).click();
        await page.getByRole('button', { name: 'Increase Body Mist' }).click();
      }
      if (r === 'distributor/reorder') await page.locator('#buy-side').getByRole('button', { name: 'Recommended reorder' }).click();
      await page.screenshot({ path: `${OUT}/${n}-${r.replace('/', '-')}.png`, fullPage: n === 'desktop' });
    }
  });
});

import { test } from '@playwright/test';

// Batch 2 review screenshots into docs/screenshots/batch2/. Run: npm run screenshots
const OUT = 'docs/screenshots/batch2';
const PAGES = ['overview', 'products', 'bundling', 'pricing', 'inventory', 'purchasing', 'receiving', 'fulfillment', 'shipping', 'copilot'];

test.describe('batch 2 screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture review images');

  test('operations modules', async ({ page }, info) => {
    test.setTimeout(120_000);
    const n = info.project.name;
    const shot = async (name, full = n === 'desktop') => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${OUT}/${n}-${name}.png`, fullPage: full }); };
    for (const id of PAGES) {
      await page.goto(`./#/operations/${id}`);
      if (id === 'copilot') { await page.getByRole('button', { name: 'Run', exact: true }).first().click(); await page.locator('#res-extract .doc-preview').waitFor(); await page.waitForTimeout(200); }
      await page.waitForTimeout(150);
      await shot(`ops-${id}`);
    }
    await page.goto('./#/operations/products');
    await page.getByRole('button', { name: 'New SKU' }).click();
    await page.getByRole('button', { name: 'Suggest with AI' }).click();
    await page.getByText('AI suggested · review').first().waitFor();
    await shot('ops-form-ai-fill', false);
    await page.getByRole('button', { name: 'Review draft' }).click();
    await shot('ops-form-validation', false);
    await page.keyboard.press('Escape');
    await page.goto('./#/operations/inventory');
    await page.getByRole('button', { name: /^Approve Adjustment/ }).click();
    await shot('ops-approval-confirm', false);
  });
});

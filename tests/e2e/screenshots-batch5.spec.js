import { test } from '@playwright/test';

// Batch 5 review screenshots into docs/screenshots/batch5/. Run: npm run screenshots
const OUT = 'docs/screenshots/batch5';
const ROUTES = ['integration/overview', 'integration/registry', 'integration/workflows', 'integration/agents', 'integration/queue', 'integration/vault',
  'launch/overview', 'launch/defects', 'launch/matrix', 'launch/checklist', 'launch/golive'];

test.describe('batch 5 screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture review images');
  test('screens', async ({ page }, info) => {
    test.setTimeout(120_000);
    const n = info.project.name;
    for (const r of ROUTES) {
      await page.goto(`./#/management/${r}`);
      await page.evaluate(() => document.fonts.ready);
      if (r === 'integration/workflows') {
        await page.getByLabel('Scenario').selectOption('retry');
        await page.getByRole('button', { name: 'Simulate' }).click();
      }
      if (r === 'launch/checklist') for (const cb of (await page.locator('[data-rc]').all()).slice(0, 4)) await cb.check();
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
      await page.screenshot({ path: `${OUT}/${n}-${r.replace('/', '-')}.png`, fullPage: n === 'desktop' });
    }
  });
});

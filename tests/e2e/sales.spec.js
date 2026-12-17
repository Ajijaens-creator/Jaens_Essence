import { test, expect } from '@playwright/test';

/** Batch 3 (F06–F09) interaction smoke tests. Everything is local demo state. */
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('POS: add products, totals update, promo applies, review and complete a demo sale', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/commerce/pos');
  const side = page.locator('#pos-side');
  await expect(side.getByRole('button', { name: 'Review & pay' })).toBeDisabled();
  await page.getByRole('button', { name: 'Increase Complete Ritual' }).click();
  await page.getByRole('button', { name: 'Increase Body Mist' }).click();
  await page.getByRole('button', { name: 'Increase Body Mist' }).click();
  await expect(side).toContainText('Rp1.089.000'); // 799k + 2 × 145k
  await side.getByLabel('Promotion').selectOption({ label: 'Ramadan Ritual Glow (10%) — Active (demo)' });
  await expect(side).toContainText('Rp980.100');
  await page.getByLabel('Search products').fill('scrub');
  await expect(page.locator('#pos-grid .b3-product')).toHaveCount(1);
  await page.getByLabel('Search products').fill('');
  await side.getByRole('button', { name: 'Review & pay' }).click();
  await expect(side).toContainText('Checkout preview');
  await expect(side.getByRole('list', { name: /Order status: Draft/ })).toBeVisible();
  await side.getByRole('button', { name: 'Complete demo sale' }).click();
  await expect(page.locator('#toast-region')).toContainText('No payment, receipt or stock change');
  expect(errors).toEqual([]);
});

test('POS: bundles are limited by component stock at the selling location', async ({ page }) => {
  await page.goto('./#/commerce/pos');
  await page.getByLabel('Selling location').selectOption('WH-SPC');
  await expect(page.locator('.b3-product', { hasText: 'Complete Ritual' })).toContainText('Buildable from components: 0');
  await page.getByRole('button', { name: 'Increase Complete Ritual' }).click();
  await expect(page.locator('#pos-side')).toContainText('Not enough store stock');
  await expect(page.getByRole('button', { name: 'Review & pay' })).toBeDisabled();
});

test('Distributor: recommended reorder drafts a tier-priced PO and submits only as a demo', async ({ page }) => {
  await page.goto('./#/distributor/reorder');
  const side = page.locator('#buy-side');
  await side.getByRole('button', { name: 'Recommended reorder' }).click();
  await expect(side).toContainText('Wholesale discount (40%)');
  await side.getByRole('button', { name: 'Review' }).click();
  await expect(side).toContainText('Invoice total (prepaid)');
  await side.getByRole('button', { name: 'Submit demo PO' }).click();
  await expect(side).toContainText('Submitted for review (simulated)');
});

test('Agent: five-step seller flow with price preview and margin', async ({ page }) => {
  await page.goto('./#/agent/orders');
  const flow = page.locator('#sell-flow');
  const next = flow.getByRole('button', { name: 'Continue' });
  await expect(next).toBeDisabled();
  await flow.getByLabel(/Complete Ritual/).check();
  await next.click();
  await flow.getByLabel('Complete Ritual quantity').fill('2');
  await flow.getByLabel('Complete Ritual quantity').press('Tab');
  await flow.getByRole('button', { name: 'Continue' }).click();
  await expect(flow).toContainText('Your cost Rp559.300');
  await flow.getByRole('button', { name: 'Continue' }).click();
  await flow.getByLabel('Customer (reuse saved)').selectOption({ index: 1 });
  await flow.getByRole('button', { name: 'Continue' }).click();
  await expect(flow).toContainText('Your margin');
  await expect(flow).toContainText('Rp479.400'); // 2 × (799k − 559.3k)
  await flow.getByRole('button', { name: 'Confirm demo sale' }).click();
  await expect(flow).toContainText('Demo sale recorded locally');
});

test('Agent: margin simulator recalculates and warns above retail', async ({ page }) => {
  await page.goto('./#/agent/targets');
  await page.getByLabel('Units').fill('5');
  await expect(page.locator('#ms-out')).toContainText('Rp1.198.500'); // 5 × 239.7k
  await page.getByLabel('Your selling price').fill('900000');
  await expect(page.locator('#ms-out')).toContainText('needs resale-price policy review');
});

test('Dropship: attribution tester gives exactly one source and none for wholesale buyers', async ({ page }) => {
  await page.goto('./#/dropship/referrals');
  const out = page.locator('#at-out');
  await page.getByLabel('Link clicked').selectOption('RINA15');
  await expect(out).toContainText('Credited to RINA15');
  await page.getByLabel('Referral code typed at checkout').fill('dewi15');
  await expect(out).toContainText('Credited to DEWI15');
  await page.getByLabel('Buyer').selectOption('agen-1');
  await expect(out).toContainText('No referral credit');
  await page.getByRole('button', { name: 'Generate demo link' }).click();
  await expect(page.locator('#rl-out')).toContainText('Give the link a name');
  await page.getByLabel('Link name').fill('IG story');
  await page.getByRole('button', { name: 'Generate demo link' }).click();
  await expect(page.locator('#rl-out')).toContainText('example.invalid/essence/r/dewi15-ig-story');
});

test('Dropship: submit customer order shows commission accrual, not a discount', async ({ page }) => {
  await page.goto('./#/dropship/orders');
  const side = page.locator('#ds-side');
  await page.getByRole('button', { name: 'Increase Shower Ritual' }).click();
  await expect(side).toContainText('Customer pays');
  await expect(side).toContainText('Rp59.850'); // 15% of 399k
  await expect(side.getByRole('button', { name: 'Review' })).toBeDisabled();
  await side.getByLabel('Customer name').fill('Demo Customer');
  await side.getByLabel('Customer name').press('Tab');
  await side.getByLabel('Phone').fill('+62 800 0000 0000');
  await side.getByLabel('Phone').press('Tab');
  await side.getByLabel('Shipping address').fill('Jl. Contoh No. 1, Bandung');
  await side.getByLabel('Shipping address').press('Tab');
  await side.getByRole('button', { name: 'Review' }).click();
  await expect(side).toContainText('DEWI15 (via code)');
  await side.getByRole('button', { name: 'Submit demo order' }).click();
  await expect(side).toContainText('Submitted (simulated)');
});

test('Dropship: wallet separates earned and paid; payout needs approval', async ({ page }) => {
  await page.goto('./#/dropship/wallet');
  await expect(page.getByText('Earned to date')).toBeVisible();
  await expect(page.getByText('Paid (simulated)').first()).toBeVisible();
  await page.goto('./#/dropship/payouts');
  await page.getByRole('button', { name: 'Request payout' }).click();
  await expect(page.getByText('Payout request · requires Finance approval')).toBeVisible();
  await expect(page.locator('#po-out [data-action="approve-demo"]')).toHaveAttribute('aria-disabled', 'true');
});

test('Sales Copilot answers in context on Batch 3 pages', async ({ page }) => {
  await page.goto('./#/distributor/reorder');
  await page.getByRole('button', { name: 'Partner Copilot' }).click();
  await expect(page.locator('#ai-context')).toContainText('Distributor › Purchase & Reorder');
  await expect(page.locator('#chat')).toContainText('Recommended reorder to cover 30 days');
  await expect(page.locator('#chat')).toContainText('Draft purchase order · requires your confirmation');
});

test('Dropship: share opens a demo link dialog that closes with Escape', async ({ page }) => {
  await page.goto('./#/dropship/catalog');
  await page.getByRole('button', { name: 'Share Body Mist' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share Body Mist' });
  await expect(dialog.getByLabel('Referral link (demo)')).toHaveValue(/example\.invalid\/essence\/r\/dewi15-yls-mst-030/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

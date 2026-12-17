import { test, expect } from '@playwright/test';

// Batch 2 (F03–F05) Operations interactions. Route coverage, h1 and overflow checks live in smoke.spec.js.

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('grouped sidebar shows F03/F04/F05 sections for Operations', async ({ page }, info) => {
  await page.goto('./#/operations/overview');
  if (info.project.name !== 'desktop') await page.getByRole('button', { name: 'Open menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Portal modules' });
  await expect(nav.getByText('Product · F03')).toBeVisible();
  await expect(nav.getByText('Inventory · F04')).toBeVisible();
  await expect(nav.getByText('Procure & Fulfil · F05')).toBeVisible();
  await nav.getByRole('link', { name: 'Receiving & QC' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Receiving & QC');
  await expect(page.locator('#nav [aria-current="page"]')).toHaveText('Receiving & QC');
});

test('product master: filters, detail and SKU form with validation, AI fill and review', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/operations/products');
  const rows = page.locator('table tbody tr');
  await expect(rows).toHaveCount(9);
  await page.getByLabel('Type').selectOption('Bundle');
  await expect(rows).toHaveCount(3);
  await page.getByLabel('Type').selectOption('');
  await page.getByRole('button', { name: 'View Complete Ritual' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Rp234.250');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'New SKU' }).click();
  await expect(dialog).toContainText('New SKU');
  await dialog.getByRole('button', { name: 'Review draft' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Please fix');
  await expect(dialog.getByLabel(/Product name/)).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('button', { name: 'Suggest with AI' }).click();
  await expect(dialog.getByText('AI suggested · review').first()).toBeVisible();
  await dialog.getByLabel(/Retail price/).fill('120000');
  await dialog.getByLabel(/Base HPP/).fill('20000');
  await expect(dialog.locator('.form-preview')).toContainText('Rp23.000');
  await dialog.getByRole('button', { name: 'Review draft' }).click();
  await expect(dialog).toContainText('Draft only — DEMO');
  await dialog.getByRole('button', { name: 'Submit SKU for approval' }).click();
  await expect(page.locator('.toast').last()).toContainText('not saved');
  await expect(page.locator('[data-audit="products"]')).toContainText('this session');
  expect(errors).toEqual([]);
});

test('bundle builder computes HPP with one gift box and blocks loss-making price', async ({ page }) => {
  await page.goto('./#/operations/bundling');
  await page.getByRole('button', { name: 'Load in builder' }).nth(2).click(); // Skin & Scent Ritual
  const result = page.locator('#bb-result');
  await expect(result).toContainText('Rp106.000');
  await page.getByLabel('Bundle retail price').fill('90000');
  await expect(result.getByRole('alert')).toContainText('below total HPP');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(result).toContainText('Add components');
});

test('pricing simulator reacts to channel and promo', async ({ page }) => {
  await page.goto('./#/operations/pricing');
  await page.getByLabel('Sales channel').selectOption('dist-utama');
  await expect(page.locator('#sim-result')).toContainText('Rp96.000');
  await page.getByRole('button', { name: 'Propose price change' }).click();
  await expect(page.getByRole('dialog')).toContainText('Owner');
});

test('inventory: warehouse switch, tabs with keyboard, reorder → PO draft, approval with confirmation', async ({ page }) => {
  await page.goto('./#/operations/inventory');
  await page.getByLabel('Warehouse', { exact: true }).selectOption('WH-SHN');
  await expect(page.locator('#inv-dyn')).toContainText('Jaens Spa Shanti');
  const tab = page.getByRole('tab', { name: /Stock/ }).first();
  await tab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Multi-warehouse' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: /Batch & expiry/ }).click();
  await expect(page.getByRole('tabpanel').filter({ hasText: 'FEFO' })).toBeVisible();

  await page.getByRole('button', { name: 'Draft PO' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Pre-filled from a reorder suggestion');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Approve Adjustment ADJ-DEMO-007/ }).click();
  await expect(dialog).toContainText('Confirm');
  await dialog.getByRole('button', { name: 'Approve (demo)' }).click();
  await expect(page.locator('[data-queue="inv-approvals"]')).toContainText('Approved (demo)');
});

test('receiving: QC pass requires the full checklist; fail requires a note', async ({ page }) => {
  await page.goto('./#/operations/receiving');
  await expect(page.locator('#rcv-panel')).toContainText('Short / partial');
  await page.getByRole('button', { name: 'Pass QC' }).click();
  await expect(page.locator('.toast').last()).toContainText('Complete all 7 checks');
  await page.getByRole('button', { name: 'Fail QC' }).click();
  await expect(page.locator('.toast').last()).toContainText('inspector note');
  for (const box of await page.locator('input[name="qc"]').all()) await box.check();
  await expect(page.locator('#qc-progress')).toContainText('7 of 7');
  await page.getByRole('button', { name: 'Pass QC' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Pass QC (demo)' }).click();
  await expect(page.locator('[data-audit="receiving"]')).toContainText('QC passed');
});

test('fulfilment: pick list explodes bundles; packing checklist gates the stage move', async ({ page }) => {
  await page.goto('./#/operations/fulfillment');
  await page.getByRole('button', { name: 'Create pick list' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Gift box — medium');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open ORD-DEMO-002' }).click();
  await dialog.getByRole('button', { name: 'Move to Ready to ship' }).click();
  await expect(page.locator('.toast').last()).toContainText('packing checklist');
  for (const box of await dialog.locator('input[name="pack"]').all()) await box.check();
  await dialog.getByRole('button', { name: 'Move to Ready to ship' }).click();
  await expect(page.locator('#board')).toContainText('ORD-DEMO-002');
  await expect(page.locator('.toast').last()).toContainText('session only');
});

test('shipping: tracking, subsidy budget and return form', async ({ page }) => {
  await page.goto('./#/operations/shipping');
  await page.getByRole('button', { name: 'Track SHP-DEMO-003' }).click();
  await expect(page.locator('#track-panel')).toContainText('Delivered');
  await page.getByRole('tab', { name: 'Shipping subsidy' }).click();
  await expect(page.locator('#sub-out')).toContainText('Rp6.000.000');
  await page.getByLabel('Subsidy already used').fill('7000000');
  await expect(page.locator('#sub-out').getByRole('alert')).toContainText('Over budget');
});

test('AI Operations Copilot: loading → result, error state, contextual drawer answer', async ({ page }) => {
  await page.goto('./#/operations/copilot');
  await page.getByRole('button', { name: 'Run', exact: true }).first().click();
  await expect(page.locator('#res-extract [role="status"]')).toBeVisible();
  await expect(page.locator('#res-extract')).toContainText('3-way mismatch');
  await page.getByRole('button', { name: 'Try an unreadable file' }).click();
  await expect(page.locator('#res-extract').getByRole('alert')).toContainText('Could not read');

  await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
  const drawer = page.getByRole('dialog', { name: 'ESSENCE AI' });
  await drawer.getByRole('button', { name: 'Which SKUs should I reorder?' }).click();
  await expect(drawer.getByText('Draft PO · requires approval')).toBeVisible();
});

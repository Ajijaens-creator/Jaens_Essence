// Batch 4 (F10–F13) smoke tests: navigation, finance reports, CRM search, marketing approvals,
// executive filters, AI drawer and mobile layout. Everything is DEMO; nothing may be executed.
import { test, expect } from '@playwright/test';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('Management shows four grouped workspaces with sub-page navigation', async ({ page }, info) => {
  await page.goto('./#/management/overview');
  if (info.project.name !== 'desktop') await page.getByRole('button', { name: 'Open menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Portal modules' });
  await expect(nav.getByText('Intelligence · F10–F13')).toBeVisible();
  for (const n of ['Finance & Accounting', 'CRM & Loyalty', 'Marketing & Campaign', 'Executive Command Center']) await expect(nav.getByRole('link', { name: n })).toBeVisible();
  await nav.getByRole('link', { name: 'Finance & Accounting' }).click();
  await expect(page).toHaveURL(/#\/management\/finance\/overview$/);
  await expect(page.locator('#page-title')).toHaveText('Finance & Accounting');
  // sub-page: sidebar on desktop, in-page pills on tablet/mobile
  if (info.project.name === 'desktop') await page.getByRole('list', { name: 'Finance & Accounting pages' }).getByRole('link', { name: 'Profit & Loss' }).click();
  else await page.getByRole('navigation', { name: 'Finance & Accounting sections' }).getByRole('link', { name: 'Profit & Loss' }).click();
  await expect(page).toHaveURL(/#\/management\/finance\/pnl$/);
  await expect(page.locator('#breadcrumb')).toContainText('Profit & Loss');
  await expect(page.locator('#page-title')).toBeFocused();
});

test('P&L never invents profit; a COGS scenario is labelled SCENARIO', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/management/finance/pnl');
  const table = page.getByRole('table', { name: /planning P&L/ });
  const gross = table.getByRole('row', { name: /^Gross profit Revenue/ });
  await expect(gross).toContainText('MISSING');
  await expect(page.getByRole('status').filter({ hasText: 'COGS not validated' })).toBeVisible();
  await page.getByLabel('COGS % scenario (optional)').fill('40');
  await expect(gross).toContainText('Rp1.200.000.000');
  await expect(gross).toContainText('SCENARIO');
  await expect(table.getByRole('row', { name: /Total opex/ })).toContainText('Rp500.000.000');
  expect(errors).toEqual([]);
});

test('General ledger: draft journal must balance, post stays locked', async ({ page }) => {
  await page.goto('./#/management/finance/ledger');
  await page.getByRole('button', { name: 'View JE-DEMO-001' }).click();
  const drawer = page.getByRole('dialog', { name: 'JE-DEMO-001' });
  await expect(drawer).toContainText('Balanced');
  await drawer.getByRole('button', { name: 'Post to ledger' }).click({ force: true }); // aria-disabled but focusable so it can explain itself
  await expect(page.getByRole('dialog', { name: 'Post to ledger' })).toContainText('Not available in Batch 4');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New draft journal' }).click();
  const dlg = page.getByRole('dialog', { name: 'New draft journal' });
  await dlg.getByLabel('Credit (IDR)').nth(1).fill('90000');
  await expect(dlg.getByRole('status')).toContainText('Not balanced');
  await dlg.getByRole('button', { name: 'Save draft (session)' }).click();
  await expect(page.locator('.toast').last()).toContainText('must balance');
  await dlg.getByLabel('Credit (IDR)').nth(1).fill('100000');
  await dlg.getByRole('button', { name: 'Save draft (session)' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: 'View JE-DEMO-005' })).toBeVisible();
});

test('Approval queue: approve changes demo state only and is audited', async ({ page }) => {
  await page.goto('./#/management/finance/approvals');
  await page.getByRole('button', { name: 'Approve JE-DEMO-002' }).click();
  await expect(page.locator('.toast').last()).toContainText('Not executed');
  await expect(page.getByRole('button', { name: 'Approve JE-DEMO-002' })).toBeHidden();
  await page.getByLabel('State').selectOption('approved');
  await expect(page.getByRole('row', { name: /JE-DEMO-002/ })).toContainText('Approved');
  await page.goto('./#/management/finance/audit');
  await expect(page.getByRole('row', { name: /approve JE-DEMO-002/ })).toBeVisible();
});

test('AR aging recalculates by date; balance sheet shows no fabricated values', async ({ page }) => {
  await page.goto('./#/management/finance/receivables');
  await expect(page.locator('#ar-aging')).toContainText('Rp30 jt');
  await page.getByLabel('As-of date').fill('2027-04-20');
  await expect(page.getByRole('row', { name: /AR-DEMO-101/ })).toContainText('31–60');
  await page.goto('./#/management/finance/balance');
  await expect(page.getByText('No actual assets, liabilities and equity supplied.')).toBeVisible();
  await expect(page.getByText('Cannot be evaluated')).toBeVisible();
});

test('CRM directory: search, filters, empty state and consent drawer', async ({ page }) => {
  await page.goto('./#/management/crm/directory');
  const rows = page.locator('#cd-body tbody tr');
  await expect(rows).toHaveCount(7);
  await page.getByLabel('Search customers').fill('denpasar');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Opted out');
  await page.getByLabel('Search customers').fill('zzz');
  await expect(page.getByText('No customers match')).toBeVisible();
  await page.getByLabel('Search customers').fill('');
  await page.getByLabel('Segment').selectOption('vip');
  await page.getByRole('button', { name: 'View Intan Maharani' }).click();
  const drawer = page.getByRole('dialog', { name: 'Intan Maharani' });
  await expect(drawer).toContainText('whatsapp withdrawn');
  await page.keyboard.press('Escape');
  await page.getByLabel('Segment').selectOption('returning');
  await page.getByRole('button', { name: 'View Kirana Dewi' }).click();
  await expect(page.getByRole('dialog', { name: 'Kirana Dewi' })).toContainText('B2B partner data is kept in a separate profile');
});

test('Marketing: stacked discount blocks a promotion; approvals blocked until checks pass', async ({ page }) => {
  await page.goto('./#/management/marketing/promotions');
  const out = page.locator('#pb-out');
  await expect(out).toContainText('Ready for approval');
  await page.getByLabel('Add a second discount (stacking)').check();
  await expect(out).toContainText('Discounts cannot stack');
  await page.getByLabel('Add a second discount (stacking)').uncheck();
  await page.getByLabel('Audience segment').selectOption('dormant');
  await expect(out).toContainText('No customers in the audience have consent');
  await page.getByLabel('Audience segment').selectOption('all');
  await page.getByRole('button', { name: 'Submit for approval (session)' }).click();
  await expect(page.locator('.toast').last()).toContainText('Nothing was published');
  await page.goto('./#/management/marketing/attribution');
  await expect(page.getByRole('table', { name: /ROI readiness/ })).not.toContainText(/\d+\.\d+x/);
  await page.goto('./#/management/marketing/approvals');
  await expect(page.getByRole('heading', { name: 'Self-Care Sunday' })).toBeVisible();
  await page.getByRole('button', { name: 'Submit CAM-DEMO-004' }).click();
  await page.locator('[data-blocked="CAM-DEMO-004"]').focus();
  await page.keyboard.press('Enter'); // aria-disabled stays keyboard reachable and explains why
  await expect(page.locator('.toast').last()).toContainText('resolve the blocking issues');
});

test('Executive: scenario delay and alert filters update the view', async ({ page }) => {
  await page.goto('./#/management/executive/scenarios');
  await expect(page.locator('#sc-sum')).toContainText('Rp2 M');
  await page.getByLabel('Scenario', { exact: true }).selectOption('conservative');
  await expect(page.locator('#sc-sum')).toContainText('Rp1,6 M');
  await page.goto('./#/management/executive/alerts');
  await page.getByLabel('Severity', { exact: true }).selectOption('high');
  await expect(page.locator('#al-body .list__row')).toHaveCount(2);
  await page.getByLabel('Module', { exact: true }).selectOption('crm');
  await expect(page.getByText('No alerts')).toBeVisible();
  await page.goto('./#/management/executive/overview');
  for (const k of ['Period', 'Unit', 'Source']) await expect(page.locator('.b4-kpi').first()).toContainText(k);
});

test('AI Copilot in a workspace: context, chips and blocked ledger posting', async ({ page }) => {
  await page.goto('./#/management/finance/ledger');
  await page.getByRole('button', { name: 'Open ESSENCE AI Copilot' }).click();
  const drawer = page.getByRole('dialog', { name: 'ESSENCE AI' });
  await expect(drawer.locator('#ai-context')).toContainText('General Ledger');
  await drawer.getByRole('button', { name: 'Post journal' }).click();
  await expect(drawer.getByText('Draft journal · requires approval')).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Approve' })).toHaveAttribute('aria-disabled', 'true');
  await drawer.getByRole('button', { name: 'Ringkasan laba rugi' }).click();
  await expect(drawer.locator('.msg--ai').last()).toContainText('MISSING');
});

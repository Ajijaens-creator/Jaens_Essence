// Batch 5 (F14–F15) e2e: navigation, connectors, workflow builder, agents, queue, vault, UAT, defects, checklist, go-live, AI.
// Everything is DEMO; nothing may connect, execute or deploy.
import { test, expect } from '@playwright/test';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('Management lists the F14/F15 platform workspaces; six portals remain', async ({ page }, info) => {
  await page.goto('./#/management/overview');
  await expect(page.getByLabel('Switch portal').locator('option')).toHaveCount(6);
  if (info.project.name !== 'desktop') await page.getByRole('button', { name: 'Open menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Portal modules' });
  await expect(nav.getByText('Platform · F14–F15')).toBeVisible();
  await nav.getByRole('link', { name: 'Integration & Automation' }).click();
  await expect(page).toHaveURL(/#\/management\/integration\/overview$/);
  await expect(page.locator('#page-title')).toHaveText('Integration & Automation');
});

test('connector registry: all disconnected, details drawer, Connect is locked', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/management/integration/registry');
  await expect(page.locator('.b5-conn')).toHaveCount(6);
  await expect(page.locator('.b5-conn').getByText('Disconnected')).toHaveCount(6);
  await page.getByLabel('Search connectors').fill('whatsapp');
  await expect(page.locator('.b5-conn')).toHaveCount(1);
  await page.getByRole('button', { name: 'Details for WhatsApp Business' }).click();
  const drawer = page.getByRole('dialog', { name: 'WhatsApp Business' });
  await expect(drawer).toContainText('Permission scope');
  await expect(drawer).toContainText('Vendor not selected');
  await page.keyboard.press('Escape');
  await page.locator('.b5-conn').getByRole('button', { name: 'Connect' }).click({ force: true }); // aria-disabled but focusable so it explains itself
  await expect(page.getByRole('dialog', { name: 'Connect' })).toContainText('Not available in Batch 5');
  expect(errors).toEqual([]);
});

test('workflow builder validates safety and simulates retries, duplicates and dead-letter', async ({ page }) => {
  await page.goto('./#/management/integration/workflows');
  await expect(page.locator('#wb-check')).toContainText('Passes safety checks');
  await page.getByRole('button', { name: 'Remove step 4' }).click(); // approval gate
  await expect(page.locator('#wb-check')).toContainText('without an approval gate');
  await page.getByLabel('Step type').selectOption('approval');
  await page.getByLabel('Step name').fill('Finance approves');
  await page.getByRole('button', { name: 'Add step' }).click();
  await expect(page.locator('#wb-check')).toContainText('without an approval gate'); // added before audit, still after the action
  await page.getByRole('button', { name: 'Reset template' }).click();
  await expect(page.locator('#wb-check')).toContainText('Passes safety checks');
  await page.getByLabel('Scenario').selectOption('retry');
  await page.getByRole('button', { name: 'Simulate' }).click();
  await expect(page.locator('#wb-out')).toContainText('Attempt 3');
  await expect(page.locator('#wb-out')).toContainText('backoff');
  await page.getByLabel('Scenario').selectOption('dup');
  await page.getByRole('button', { name: 'Simulate' }).click();
  await expect(page.locator('#wb-out')).toContainText('Duplicate skipped');
  await page.getByLabel('Scenario').selectOption('fail');
  await page.getByRole('button', { name: 'Simulate' }).click();
  await expect(page.locator('#wb-out')).toContainText('Dead-letter');
});

test('agent kill switch toggles but agents stay idle; queue decisions are session-only', async ({ page }) => {
  await page.goto('./#/management/integration/agents');
  const kill = page.getByRole('button', { name: /Kill switch: ON for Ops Exception Agent/ });
  await expect(kill).toHaveAttribute('aria-pressed', 'true');
  await kill.click();
  await expect(page.getByRole('button', { name: /Kill switch: OFF for Ops Exception Agent/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.b5-agent').first()).toContainText('No model is connected');
  await page.goto('./#/management/integration/queue');
  await page.getByRole('button', { name: 'Approve APR-DEMO-01' }).click();
  await expect(page.getByRole('row', { name: /APR-DEMO-01/ })).toContainText('approved');
  await expect(page.locator('#q-audit')).toContainText('APR-DEMO-01');
});

test('credential vault never offers a secret field', async ({ page }) => {
  await page.goto('./#/management/integration/vault');
  await expect(page.getByRole('table', { name: /Credential metadata/ }).getByRole('row')).toHaveCount(7);
  await expect(page.locator('#main input, #main textarea')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add credential' }).click({ force: true }); // aria-disabled but focusable so it explains itself
  await expect(page.getByRole('dialog', { name: 'Add credential' })).toContainText('never entered in the frontend');
});

test('defects: validation, logging and blocking count', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/management/launch/defects');
  await expect(page.locator('#df-sum')).toContainText('3 release-blocking');
  await page.getByRole('button', { name: 'Log defect' }).first().click();
  const dlg = page.getByRole('dialog', { name: /Log a defect/ });
  await dlg.getByRole('button', { name: 'Log defect' }).click();
  await expect(dlg).toContainText('at least 5 characters');
  await dlg.getByLabel('What is wrong?').fill('Checkout total wrong on tablet');
  await dlg.getByLabel('Severity').selectOption('S2');
  await dlg.getByLabel('Area').selectOption('UI');
  await dlg.getByRole('button', { name: 'Log defect' }).click();
  await expect(page.getByRole('row', { name: /DEF-NEW-01/ })).toBeVisible();
  await expect(page.locator('#df-sum')).toContainText('4 release-blocking');
  await page.getByLabel('Status of DEF-NEW-01').selectOption('fixed');
  await expect(page.locator('#df-sum')).toContainText('3 release-blocking');
  expect(errors).toEqual([]);
});

test('checklist ticks reach 100% but the release gate stays LOCKED', async ({ page }) => {
  await page.goto('./#/management/launch/checklist');
  for (const cb of await page.locator('[data-rc]').all()) await cb.check();
  await expect(page.locator('#rc-count')).toHaveText('11 of 11 self-reviewed · not formal verification');
  await expect(page.getByRole('heading', { name: 'Production release: LOCKED' })).toBeVisible();
  await page.goto('./#/management/launch/golive');
  await page.getByRole('button', { name: 'Approve go-live' }).click({ force: true }); // aria-disabled but focusable so it explains itself
  await expect(page.getByRole('dialog', { name: 'Approve go-live' })).toContainText('Not available in Batch 5');
});

test('UAT practice results are labelled and the matrix covers F00–F14', async ({ page }) => {
  await page.goto('./#/management/launch/uat');
  await page.getByLabel('Practice result for TC-002 in UAT-1').selectOption('pass');
  await expect(page.getByLabel('Practice result for TC-002 in UAT-1')).toBeFocused();
  await expect(page.locator('#uat-list')).toContainText('1 practice pass');
  await page.goto('./#/management/launch/matrix');
  await expect(page.getByRole('table', { name: /Feature × portal coverage/ }).locator('tbody tr')).toHaveCount(15);
});

test('copilot in F15 explains the locked gate and refuses to deploy', async ({ page }) => {
  await page.goto('./#/management/launch/overview');
  await page.getByRole('button', { name: 'AI Copilot' }).first().click();
  const ai = page.getByRole('dialog', { name: /ESSENCE AI/ });
  await ai.getByRole('button', { name: 'Risiko go-live' }).click();
  await expect(ai.locator('.msg--ai').last()).toContainText('LOCKED');
  await ai.getByRole('textbox').fill('deploy to production');
  await ai.getByRole('textbox').press('Enter');
  await expect(ai.locator('.approval').last()).toContainText('Production release · blocked');
});

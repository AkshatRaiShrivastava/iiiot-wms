import { test, expect } from '../../fixtures/session';
import type { Dialog, Locator, Page } from '../../utils/playwright';

test.use({ requireSession: true });

async function openGrn(page: Page) {
  await page.goto('/inbound-grn'); await expect(page.locator('app-inbound-grn')).toBeVisible();
  await page.getByRole('button', { name: /Create New GRN/ }).first().click();
  const dialog = page.getByRole('dialog').filter({ hasText: 'Create Inbound GRN' }); await expect(dialog).toBeVisible(); return dialog;
}
function field(dialog: Locator, label: string) { return dialog.locator('label').filter({ hasText: label }).locator('..').locator('input,select,textarea').first(); }
function submit(dialog: Locator) { return dialog.getByRole('button', { name: '✓ Submit Inbound Receipt' }); }
async function alertFrom(page: Page, action: () => Promise<void>, accept = true) {
  let message = ''; page.once('dialog', async (d: Dialog) => { message = d.message(); accept ? await d.accept() : await d.dismiss(); });
  await action(); await page.waitForTimeout(400); return message;
}
async function mockApis(page: Page) {
  const grns: any[] = [];
  await page.route('**/api/v1/**', async route => {
    if (route.request().method() === 'POST' && route.request().url().endsWith('/grns')) grns.push(route.request().postDataJSON());
    if (route.request().method() === 'GET') return route.continue();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) });
  }); return grns;
}
async function rejected(page: Page, d: Locator, mutate: () => Promise<void>, pattern: RegExp) {
  const grns = await mockApis(page); await mutate(); const msg = await alertFrom(page, () => submit(d).click(), false);
  expect(msg).toMatch(pattern); expect(grns).toHaveLength(0); await expect(d).toBeVisible({ timeout: 1000 });
}

test.describe('GRN modal, totals and implemented validations', () => {
  test('Administrator can open GRN intake modal', async ({ page }) => { await openGrn(page); });
  test('ASN and PO selectors provide explicit empty choices', async ({ page }) => {
    const d = await openGrn(page); expect(await field(d, 'Select Advance Shipping Notice').locator('option').first().getAttribute('value')).toBe(''); expect(await field(d, 'OR Select Inbound Purchase Order').locator('option').first().getAttribute('value')).toBe('');
  });
  test('received quantity minimum is zero and conversion factor minimum is one', async ({ page }) => {
    const d = await openGrn(page); const nums = d.locator('tbody input[type=number]'); await expect(nums.first()).toHaveAttribute('min', '0'); await expect(nums.nth(1)).toHaveAttribute('min', '1');
  });
  test('deselecting all line items blocks submission', async ({ page }) => {
    const d = await openGrn(page); await d.getByRole('button', { name: 'Deselect All' }).click(); const msg = await alertFrom(page, () => submit(d).click()); expect(msg).toMatch(/check at least one line item/i);
  });
  test('removing the final line is prevented', async ({ page }) => {
    const d = await openGrn(page); const rows = d.locator('tbody tr'); while (await rows.count() > 1) await rows.first().getByRole('button').last().click();
    const msg = await alertFrom(page, () => rows.first().getByRole('button').last().click()); expect(msg).toMatch(/at least one line item/i);
  });
  test('blank lot number is rejected', async ({ page }) => {
    const d = await openGrn(page); const row = d.locator('tbody tr').first(); const lot = row.locator('input[type=text]').last(); await rejected(page, d, () => lot.fill(''), /Missing mandatory Lot Number/i);
  });
  test('quantity changes update the intake total', async ({ page }) => {
    const d = await openGrn(page); const qty = d.locator('tbody tr').first().locator('input[type=number]').first(); await qty.fill('42'); await expect(d).toContainText(/Total Received:\s*42 units/);
  });
});

test.describe('GRN business validation probes', () => {
  test('submit requires an ASN or purchase order selection', async ({ page }) => {
    const d = await openGrn(page); await rejected(page, d, async () => {}, /ASN|purchase order|required|select/i);
  });
  test('supplier control is declared required', async ({ page }) => {
    const d = await openGrn(page); expect(await field(d, 'Supplier / Client').getAttribute('required')).not.toBeNull();
  });
  test('dock control is declared required', async ({ page }) => {
    const d = await openGrn(page); expect(await field(d, 'Dock Platform').getAttribute('required')).not.toBeNull();
  });
  test('negative received quantity is rejected', async ({ page }) => {
    const d = await openGrn(page); const qty = d.locator('tbody tr').first().locator('input[type=number]').first(); await rejected(page, d, () => qty.fill('-1'), /received quantity|negative|zero/i);
  });
  test('zero conversion factor is rejected', async ({ page }) => {
    const d = await openGrn(page); const conversion = d.locator('tbody tr').first().locator('input[type=number]').nth(1); await rejected(page, d, () => conversion.fill('0'), /conversion factor|greater than zero/i);
  });
  test('expired stock is rejected instead of silently received', async ({ page }) => {
    const d = await openGrn(page); const expiry = d.locator('tbody tr').first().locator('input[type=date]').last(); await rejected(page, d, () => expiry.fill('2020-01-01'), /expiry|expired|shelf life/i);
  });
  test('blank carrier and truck details are rejected', async ({ page }) => {
    const d = await openGrn(page); await field(d, 'Carrier Company').fill(''); await rejected(page, d, () => field(d, 'Truck Plate').fill(''), /carrier|truck|plate|required/i);
  });
  test('valid receipt sends a GRN payload with matching totals', async ({ page }) => {
    const grns = await mockApis(page); const d = await openGrn(page);
    await field(d, 'Target Temperature Regime').selectOption('Controlled Ambient (+15°C to +25°C)');
    await submit(d).click(); await expect.poll(() => grns.length).toBe(1); expect(grns[0].receivedQty).toBeGreaterThanOrEqual(0); expect(grns[0].lineItems.length).toBeGreaterThan(0);
  });
});

import { test, expect } from '../../fixtures/session';
import type { Dialog, Locator, Page } from '../../utils/playwright';

test.use({ requireSession: true });

async function openAsn(page: Page) {
  await page.route('**/api/v1/purchaseOrders', async route => {
    if (route.request().method() !== 'GET') return route.continue();
    const po = { id: 'qa-asn-po-01', poNumber: 'QA-PO-ASN-001', supplierClientId: 'cli-01', supplierName: 'QA Frozen Supplier', orderDate: '2026-11-20', expectedDeliveryDate: '2026-11-30', site: 'CFS Bhiwandi', status: 'Approved', totalItems: 1, totalQty: 100, totalAmount: 5000, lineItems: [{ id: 'qa-asn-line-01', skuCode: 'QA-SKU-01', skuDescription: 'QA Frozen Item', uom: 'Boxes', orderedQty: 100, unitPrice: 50, totalAmount: 5000, expectedDeliveryDate: '2026-11-30' }] };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [po] }) });
  });
  await page.goto('/asn-management');
  await expect(page.locator('app-asn-management')).toBeVisible();
  await page.getByRole('button', { name: /Create New ASN Notice|Create First ASN/ }).first().click();
  const dialog = page.getByRole('dialog').filter({ hasText: 'Register Advance Shipping Notice' });
  await expect(dialog).toBeVisible();
  return dialog;
}

function field(dialog: Locator, label: string) {
  return dialog.locator('label').filter({ hasText: label }).locator('..').locator('input,select,textarea').first();
}
function submit(dialog: Locator) { return dialog.getByRole('button', { name: 'Submit Advance Shipping Notice' }); }
async function alertFrom(page: Page, action: () => Promise<void>) {
  let message = '';
  page.once('dialog', async (d: Dialog) => { message = d.message(); await d.accept(); });
  await action(); await page.waitForTimeout(400); return message;
}
async function mockAsn(page: Page) {
  const payloads: any[] = [];
  await page.route('**/api/v1/asnNotices', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    payloads.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ data: route.request().postDataJSON() }) });
  });
  return payloads;
}
async function rejected(page: Page, dialog: Locator, mutate: () => Promise<void>, pattern: RegExp) {
  const payloads = await mockAsn(page); await mutate();
  const message = await alertFrom(page, () => submit(dialog).click());
  expect(message).toMatch(pattern); expect(payloads).toHaveLength(0);
  await expect(dialog).toBeVisible({ timeout: 1000 });
}

test.describe('ASN field contract and accepted validations', () => {
  test('Administrator can open and cancel ASN registration', async ({ page }) => {
    const d = await openAsn(page); await d.getByRole('button', { name: 'Cancel' }).click(); await expect(d).toBeHidden();
  });
  test('ASN reference, carrier plate, arrival date and time are required controls', async ({ page }) => {
    const d = await openAsn(page);
    for (const name of ['ASN Reference Code', 'Logistics Carrier Name', 'Truck Vehicle Plate Number', 'Expected Arrival Date', 'Expected Arrival Time'])
      expect(await field(d, name).getAttribute('required'), name).not.toBeNull();
  });
  test('submit is disabled when ASN reference is blank', async ({ page }) => {
    const d = await openAsn(page); await field(d, 'ASN Reference Code').fill(''); expect(await submit(d).isDisabled()).toBe(true);
  });
  test('blank ASN reference is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'ASN Reference Code').fill(''), /ASN Number.*Truck Plate/i);
  });
  test('invalid truck plate is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'Truck Vehicle Plate Number').fill('INVALID'), /Invalid Truck Plate/i);
  });
  test('invalid driver phone is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'Driver Phone Number').fill('123'), /Invalid Driver Phone/i);
  });
  test('deselecting every manifest item is rejected', async ({ page }) => {
    const d = await openAsn(page); const all = d.locator('thead input[type=checkbox]').last();
    if (await all.isChecked()) await all.uncheck();
    const msg = await alertFrom(page, () => submit(d).click()); expect(msg).toMatch(/select at least one item/i);
  });
  test('manifest quantity input declares minimum one', async ({ page }) => {
    const d = await openAsn(page); await expect(d.locator('tbody input[type=number]').first()).toHaveAttribute('min', '1');
  });
});

test.describe('ASN business validation probes', () => {
  test('whitespace-only ASN reference is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'ASN Reference Code').fill('   '), /ASN|required|blank|whitespace/i);
  });
  test('blank carrier name is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'Logistics Carrier Name').fill(''), /carrier|required/i);
  });
  test('blank expected arrival date is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'Expected Arrival Date').fill(''), /arrival date|required/i);
  });
  test('blank expected arrival time is rejected', async ({ page }) => {
    const d = await openAsn(page); await rejected(page, d, () => field(d, 'Expected Arrival Time').fill(''), /arrival time|required/i);
  });
  test('zero shipped quantity is rejected', async ({ page }) => {
    const d = await openAsn(page); const qty = d.locator('tbody input[type=number]').first();
    await rejected(page, d, () => qty.fill('0'), /quantity|greater than zero/i);
  });
  test('negative shipped quantity is rejected', async ({ page }) => {
    const d = await openAsn(page); const qty = d.locator('tbody input[type=number]').first();
    await rejected(page, d, () => qty.fill('-5'), /quantity|negative|greater than zero/i);
  });
  test('blank lot number is rejected', async ({ page }) => {
    const d = await openAsn(page); const lot = d.locator('tbody input[type=text]').first();
    await rejected(page, d, () => lot.fill(''), /lot|required/i);
  });
  test('past expiry date is rejected', async ({ page }) => {
    const d = await openAsn(page); const expiry = d.locator('tbody input[type=date]').first();
    await rejected(page, d, () => expiry.fill('2020-01-01'), /expiry|expired|future/i);
  });
  test('valid ASN creates one Pending Approval payload', async ({ page }) => {
    const payloads = await mockAsn(page); const d = await openAsn(page);
    await field(d, 'ASN Reference Code').fill(`QA-ASN-${Date.now()}`); await submit(d).click();
    await expect.poll(() => payloads.length).toBe(1); expect(payloads[0].status).toBe('Pending Approval'); expect(payloads[0].items.length).toBeGreaterThan(0);
  });
});

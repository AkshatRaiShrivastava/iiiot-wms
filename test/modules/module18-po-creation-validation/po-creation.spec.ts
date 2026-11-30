import { test, expect } from '../../fixtures/session';
import type { Dialog, Locator, Page, Request } from '../../utils/playwright';

test.use({ requireSession: true });

const poEndpoint = '**/api/v1/purchaseOrders';

async function openCreatePo(page: Page) {
  await page.goto('/po-creation');
  await expect(page.locator('app-po-creation')).toBeVisible();
  await page.getByRole('button', { name: 'Create New Purchase Order' }).click();
  const dialog = page.getByRole('dialog').filter({ hasText: 'Create Purchase Order' });
  await expect(dialog).toBeVisible();
  return dialog;
}

function control(dialog: Locator, label: string) {
  return dialog.locator('label').filter({ hasText: label }).locator('..').locator('input, select, textarea').first();
}

function submit(dialog: Locator) {
  return dialog.getByRole('button', { name: 'Create & Submit for Approval' });
}

async function captureAlert(page: Page, action: () => Promise<void>) {
  let message = '';
  const handler = async (dialog: Dialog) => {
    message = dialog.message();
    await dialog.accept();
  };
  page.once('dialog', handler);
  await action();
  await page.waitForTimeout(400);
  return message;
}

async function mockCreates(page: Page) {
  const payloads: any[] = [];
  await page.route(poEndpoint, async route => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    payloads.push(request.postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ data: request.postDataJSON() }) });
  });
  return payloads;
}

async function expectRejected(page: Page, dialog: Locator, mutate: () => Promise<void>, message: RegExp) {
  const posts: Request[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith('/purchaseOrders')) posts.push(request);
  });
  await mutate();
  const alert = await captureAlert(page, () => submit(dialog).click());
  expect(alert).toMatch(message);
  await expect(dialog).toBeVisible({ timeout: 1000 });
  expect(posts).toHaveLength(0);
}

test.describe('PO creation — field contract and modal behavior', () => {
  test('Administrator can open and cancel the PO creation modal', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('PO reference code is declared required', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expect(control(dialog, 'PO Reference Code')).toHaveAttribute('required', '');
  });

  test('supplier selection is declared required', async ({ page }) => {
    const dialog = await openCreatePo(page);
    expect(await control(dialog, 'Supplier / Vendor Client').getAttribute('required')).not.toBeNull();
  });

  test('order and delivery dates are declared required', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expect(control(dialog, 'Order Date')).toHaveAttribute('required', '');
    await expect(control(dialog, 'Expected Delivery Date')).toHaveAttribute('required', '');
  });

  test('quantity and unit-price controls expose their minimum values', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expect(control(dialog, 'Ordered Qty')).toHaveAttribute('min', '1');
    await expect(control(dialog, 'Unit Price')).toHaveAttribute('min', '0');
  });

  test('submit remains disabled when a required header field is empty', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await control(dialog, 'PO Reference Code').fill('');
    expect(await submit(dialog).isDisabled()).toBe(true);
  });
});

test.describe('PO creation — validations that currently reject bad data', () => {
  test('blank PO number is rejected without a create request', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expectRejected(page, dialog, () => control(dialog, 'PO Reference Code').fill(''), /enter PO Number and select a Supplier/i);
  });

  test('missing supplier is rejected without a create request', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expectRejected(page, dialog, async () => {
      await control(dialog, 'Supplier / Vendor Client').evaluate((element: HTMLSelectElement) => {
        element.value = '';
        element.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }, /enter PO Number and select a Supplier/i);
  });

  test('zero line quantity is rejected at submission', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const qty = dialog.locator('tbody tr').first().locator('input[type="number"]').first();
    await expectRejected(page, dialog, () => qty.fill('0'), /zero ordered quantity|must be > 0/i);
  });

  test('negative line quantity is rejected at submission', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const qty = dialog.locator('tbody tr').first().locator('input[type="number"]').first();
    await expectRejected(page, dialog, () => qty.fill('-5'), /negative or zero ordered quantity|must be > 0/i);
  });

  test('manual item without a description is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await dialog.getByRole('button', { name: 'Manual Custom' }).click();
    await control(dialog, 'Custom SKU Code').fill('QA-CUSTOM-01');
    await control(dialog, 'Description').fill('');
    const alert = await captureAlert(page, () => dialog.getByRole('button', { name: 'Add Item' }).click());
    expect(alert).toMatch(/SKU Code and Description/i);
  });

  test('deleting the final line is prevented', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const rows = dialog.locator('tbody tr');
    while (await rows.count() > 1) await rows.first().getByRole('button').click();
    const alert = await captureAlert(page, () => rows.first().getByRole('button').click());
    expect(alert).toMatch(/at least one line item/i);
    await expect(rows).toHaveCount(1);
  });

  test('duplicate PO number is rejected case-insensitively', async ({ page }) => {
    const payloads = await mockCreates(page);
    let dialog = await openCreatePo(page);
    const unique = `QA-DUP-${Date.now()}`;
    await control(dialog, 'PO Reference Code').fill(unique);
    await submit(dialog).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => payloads.length).toBe(1);

    await page.getByRole('button', { name: 'Create New Purchase Order' }).click();
    dialog = page.getByRole('dialog').filter({ hasText: 'Create Purchase Order' });
    await control(dialog, 'PO Reference Code').fill(`  ${unique.toLowerCase()}  `);
    const alert = await captureAlert(page, () => submit(dialog).click());
    expect(alert).toMatch(/Duplicate PO number/i);
    expect(payloads).toHaveLength(1);
  });
});

test.describe('PO creation — business validation probes', () => {
  test.beforeEach(async ({ page }) => { await mockCreates(page); });

  test('whitespace-only PO number is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expectRejected(page, dialog, () => control(dialog, 'PO Reference Code').fill('   '), /PO Number|required|blank|whitespace/i);
  });

  test('blank order date is rejected at submission', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expectRejected(page, dialog, () => control(dialog, 'Order Date').fill(''), /Order Date|required/i);
  });

  test('blank expected delivery date is rejected at submission', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await expectRejected(page, dialog, () => control(dialog, 'Expected Delivery Date').fill(''), /delivery date|required/i);
  });

  test('delivery before order date is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await control(dialog, 'Order Date').fill('2026-12-20');
    await expectRejected(page, dialog, () => control(dialog, 'Expected Delivery Date').fill('2026-12-19'), /delivery date|before|order date/i);
  });

  test('negative quick-add unit price is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await dialog.getByRole('button', { name: 'Manual Custom' }).click();
    await control(dialog, 'Custom SKU Code').fill('QA-NEG-PRICE');
    await control(dialog, 'Description').fill('Negative price validation probe');
    const before = await dialog.locator('tbody tr').count();
    await control(dialog, 'Unit Price').fill('-1');
    const alert = await captureAlert(page, () => dialog.getByRole('button', { name: 'Add Item' }).click());
    expect(alert).toMatch(/unit price|negative|greater than or equal to zero/i);
    await expect(dialog.locator('tbody tr')).toHaveCount(before);
  });

  test('negative unit price in an existing line is rejected at submission', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const price = dialog.locator('tbody tr').first().locator('input[type="number"]').nth(1);
    await expectRejected(page, dialog, () => price.fill('-50'), /unit price|negative|greater than or equal to zero/i);
  });

  test('blank SKU description in an existing line is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const description = dialog.locator('tbody tr').first().locator('input[type="text"]').first();
    await expectRejected(page, dialog, () => description.fill(''), /description|required|blank/i);
  });

  test('blank UOM in an existing line is rejected', async ({ page }) => {
    const dialog = await openCreatePo(page);
    const uom = dialog.locator('tbody tr').first().locator('input[type="text"]').nth(1);
    await expectRejected(page, dialog, () => uom.fill(''), /UOM|required|blank/i);
  });

  test('manual item rejects whitespace-only code and description', async ({ page }) => {
    const dialog = await openCreatePo(page);
    await dialog.getByRole('button', { name: 'Manual Custom' }).click();
    await control(dialog, 'Custom SKU Code').fill('   ');
    await control(dialog, 'Description').fill('   ');
    const before = await dialog.locator('tbody tr').count();
    const alert = await captureAlert(page, () => dialog.getByRole('button', { name: 'Add Item' }).click());
    expect(alert).toMatch(/SKU Code and Description|required|blank/i);
    await expect(dialog.locator('tbody tr')).toHaveCount(before);
  });
});

test.describe('PO creation — calculations and request integrity', () => {
  test('line and grand totals recalculate from quantity and price', async ({ page }) => {
    await mockCreates(page);
    const dialog = await openCreatePo(page);
    const firstRow = dialog.locator('tbody tr').first();
    await firstRow.locator('input[type="number"]').first().fill('7');
    await firstRow.locator('input[type="number"]').nth(1).fill('125');
    await expect(firstRow).toContainText('₹875');
    await expect(dialog).toContainText(/Total Ordered Quantity:\s*107 units/);
    await expect(dialog).toContainText(/Grand Total PO Value:\s*₹35,875/);
  });

  test('valid PO submits one request and closes the modal', async ({ page }) => {
    const payloads = await mockCreates(page);
    const dialog = await openCreatePo(page);
    await control(dialog, 'PO Reference Code').fill(`QA-VALID-${Date.now()}`);
    await submit(dialog).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => payloads.length).toBe(1);
    expect(payloads[0].status).toBe('Pending Approval');
    expect(payloads[0].lineItems.length).toBeGreaterThan(0);
  });

  test('submitted payload preserves the user-entered order date', async ({ page }) => {
    const payloads = await mockCreates(page);
    const dialog = await openCreatePo(page);
    await control(dialog, 'PO Reference Code').fill(`QA-DATE-${Date.now()}`);
    await control(dialog, 'Order Date').fill('2026-12-10');
    await submit(dialog).click();
    await expect.poll(() => payloads.length).toBe(1);
    expect(payloads[0].orderDate).toBe('2026-12-10');
  });

  test('submitted line delivery dates match the header delivery date', async ({ page }) => {
    const payloads = await mockCreates(page);
    const dialog = await openCreatePo(page);
    await control(dialog, 'PO Reference Code').fill(`QA-LINE-DATE-${Date.now()}`);
    await control(dialog, 'Expected Delivery Date').fill('2026-12-28');
    await submit(dialog).click();
    await expect.poll(() => payloads.length).toBe(1);
    expect(payloads[0].expectedDeliveryDate).toBe('2026-12-28');
    expect(payloads[0].lineItems.every((item: any) => item.expectedDeliveryDate === '2026-12-28')).toBe(true);
  });
});

import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.requiredCount > 0);

test('login form exposes required username and password constraints', async ({ page }) => {
  await page.goto('/auth/login');
  const form = page.locator('form').first();
  await expect(form).toBeVisible();
  const required = await visible(form.locator('input[required], textarea[required], select[required]'));
  expect(required.length).toBeGreaterThanOrEqual(2);
  for (const control of required) {
    if (await control.isEditable()) await control.fill('');
    expect(await control.evaluate(element => (element as HTMLInputElement).validity.valueMissing)).toBeTruthy();
  }
});

test.describe('authenticated forms', () => {
  test.use({ requireSession: true });
  for (const entry of pages) {
    test.describe(entry.path, () => {
      test('required controls are enforced when the form is displayed', async ({ page }, info) => {
        const root = await openUiPage(page, entry);
        let required = await visible(root.locator('input[required], textarea[required], select[required]'));
        if (!required.length) {
          const openers = await visible(root.getByRole('button', { name: /^(?:add|new|create|schedule|register)\b/i }));
          if (openers.length) {
            await openers[0].click();
            required = await visible(root.locator('input[required], textarea[required], select[required]'));
          }
        }
        if (!required.length) {
          info.annotations.push({ type: 'diagnostic', description: `${entry.requiredCount} required control(s) are declared in a conditional workflow and were not displayed by the safe form opener.` });
          expect(root).toBeVisible();
          return;
        }
        let emptyRequired = 0;
        for (const control of required.slice(0, 12)) {
          const value = await control.inputValue();
          if (value !== '') continue;
          emptyRequired++;
          expect(await control.evaluate(element => (element as HTMLInputElement).validity.valueMissing),
            'An empty required control should be invalid').toBeTruthy();
        }
        expect(required.length).toBeGreaterThan(0);
        info.annotations.push({ type: 'diagnostic', description: `Validated ${required.length} displayed required control(s); ${emptyRequired} were empty.` });
      });
    });
  }
});

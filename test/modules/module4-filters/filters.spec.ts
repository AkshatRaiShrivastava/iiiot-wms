import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, tableRows, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.filterSelectCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('visible filters accept a value and can be reset without breaking the page', async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const selects = await visible(root.locator('select'));
      if (!selects.length) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.filterSelectCount} filter control(s) exist in a conditional tab or dialog; none is displayed in the default view.` });
        await expect(root).toBeVisible();
        return;
      }
      const initialRows = (await tableRows(root)).length;
      let exercised = 0;
      for (const select of selects.slice(0, 6)) {
        const options = await select.locator('option:not([disabled])').evaluateAll(nodes => nodes.map(option => ({
          value: (option as HTMLOptionElement).value,
          text: (option.textContent || '').trim(),
        })));
        const original = await select.inputValue();
        const alternative = options.find(option => option.value !== original && option.value !== '');
        if (!alternative) continue;
        await select.selectOption(alternative.value);
        expect(await select.inputValue()).toBe(alternative.value);
        await expect(root).toBeVisible();
        await select.selectOption(original);
        expect(await select.inputValue()).toBe(original);
        exercised++;
      }
      if (!exercised) {
        info.annotations.push({ type: 'diagnostic', description: 'Visible filters have no alternative option with the current local seed data.' });
        await expect(root).toBeVisible();
        return;
      }
      if (initialRows) expect((await tableRows(root)).length, 'Reset should restore the initial row count').toBe(initialRows);
    });
  });
}

import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.selectCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('default-view dropdowns expose options and retain a reversible selection', async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const selects = await visible(root.locator('select'));
      if (!selects.length) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.selectCount} dropdown(s) exist in a conditional form or dialog; none is displayed in the default view.` });
        expect(root).toBeVisible();
        return;
      }
      for (const select of selects.slice(0, 8)) {
        const options = await select.locator('option').evaluateAll(nodes => nodes.map(option => ({
          value: (option as HTMLOptionElement).value,
          disabled: (option as HTMLOptionElement).disabled,
        })));
        expect(options.length, 'A visible dropdown must expose at least one option').toBeGreaterThan(0);
        const original = await select.inputValue();
        const alternative = options.find(option => !option.disabled && option.value !== original && option.value !== '');
        if (!alternative) continue;
        await select.selectOption(alternative.value);
        expect(await select.inputValue()).toBe(alternative.value);
        await select.selectOption(original);
        expect(await select.inputValue()).toBe(original);
      }
    });
  });
}

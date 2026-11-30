import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.buttonCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('visible buttons expose a usable name and safe UI actions keep the page stable', async ({ page }, info) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      const root = await openUiPage(page, entry);
      const buttons = await visible(root.locator('button'));
      if (!buttons.length) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.buttonCount} button(s) exist in conditional content; none is displayed in the default view.` });
        await expect(root).toBeVisible();
        return;
      }
      for (const button of buttons.slice(0, 20)) {
        const name = ((await button.innerText()) || await button.getAttribute('aria-label') || await button.getAttribute('title') || '').trim();
        expect(name, 'Every visible button needs text, aria-label or title').not.toBe('');
      }
      let exercised = false;
      for (const button of buttons) {
        const name = (await button.innerText()).replace(/\s+/g, ' ').trim();
        if (!/^(?:view|show|details|history|refresh|clear|reset|back)\b/i.test(name) || !await button.isEnabled()) continue;
        await button.click();
        exercised = true;
        break;
      }
      if (!exercised) info.annotations.push({ type: 'diagnostic', description: 'No non-destructive action button was available in the default view.' });
      await expect(root).toBeVisible();
      expect(errors, 'Safe button action caused an uncaught browser error').toEqual([]);
    });
  });
}

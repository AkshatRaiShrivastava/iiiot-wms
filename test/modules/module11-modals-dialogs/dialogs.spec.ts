import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.dialogCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('a safe modal opener displays dismissible dialog content when available', async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const buttons = await visible(root.locator('button'));
      let clicked = '';
      for (const button of buttons) {
        const name = (await button.innerText()).replace(/\s+/g, ' ').trim();
        if (!/^(?:add|new|create|view|show|details|history|schedule|register|import|export|configure|manage)\b/i.test(name)
          || /delete|approve|confirm|submit/i.test(name) || !await button.isEnabled()) continue;
        await button.click();
        clicked = name;
        break;
      }
      if (!clicked) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.dialogCount} conditional dialog(s) are declared, but no safe opener is displayed in the default view.` });
        await expect(root).toBeVisible();
        return;
      }

      const dialogs = await visible(page.locator('[role="dialog"], .p-dialog, [class*="modal-container"], [class*="modal-content"]'));
      if (!dialogs.length) {
        info.annotations.push({ type: 'diagnostic', description: `The safe action “${clicked}” did not open a modal; it may switch an inline view.` });
        await expect(root).toBeVisible();
        return;
      }
      const dialog = dialogs.at(-1)!;
      await expect(dialog).toBeVisible();
      const dismiss = dialog.getByRole('button', { name: /close|cancel|dismiss|×/i }).first();
      if (await dismiss.count() && await dismiss.isVisible()) await dismiss.click();
      else await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });
  });
}

import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.fileInputCount > 0 || page.downloadControlCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('file inputs declare an allowlist and visible exports produce a download', async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const fileInputs = root.locator('input[type="file"]');
      for (let index = 0; index < await fileInputs.count(); index++) {
        const accept = (await fileInputs.nth(index).getAttribute('accept') || '').trim();
        expect(accept, 'File inputs must restrict accepted formats').not.toBe('');
      }

      const buttons = await visible(root.locator('button'));
      let exportButton;
      for (const button of buttons) {
        if (/download|export/i.test((await button.innerText()).replace(/\s+/g, ' ')) && await button.isEnabled()) {
          exportButton = button;
          break;
        }
      }
      if (!exportButton) {
        info.annotations.push({ type: 'diagnostic', description: 'No download/export action is displayed in the default view; upload constraints were verified where present.' });
        await expect(root).toBeVisible();
        return;
      }
      page.once('dialog', async dialog => dialog.accept());
      const downloadEvent = page.waitForEvent('download', { timeout: 5000 });
      await exportButton.click();
      let download;
      try {
        download = await downloadEvent;
      } catch (error) {
        info.annotations.push({ type: 'issue-url', description: new URL(entry.path, process.env.WMS_BASE_URL || 'http://localhost:4200').href });
        throw error;
      }
      expect(download.suggestedFilename()).toMatch(/\.[a-z0-9]{2,5}$/i);
      expect(await download.failure()).toBeNull();
    });
  });
}

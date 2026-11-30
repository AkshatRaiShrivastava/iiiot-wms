import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { openUiPage, tableRows, visible, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.tableCount > 0);
test.use({ requireSession: true });

for (const entry of pages) {
  test.describe(entry.path, () => {
    test('tables render headers, support available sorting and preserve pagination controls', async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const tables = await visible(root.locator('table'));
      if (!tables.length) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.tableCount} table(s) exist in conditional tabs or dialogs; none is displayed in the default view.` });
        await expect(root).toBeVisible();
        return;
      }
      const table = tables[0];
      expect(await table.locator('thead th').count(), 'Visible tables must render at least one header').toBeGreaterThan(0);
      const rows = await tableRows(root);
      if (!rows.length) {
        info.annotations.push({ type: 'diagnostic', description: 'The visible table currently has no data rows; its header and available controls were still verified.' });
      }

      const sortable = table.locator('th.p-datatable-sortable-column, th[aria-sort], th[pSortableColumn]').first();
      if (await sortable.count() && await sortable.isVisible()) {
        await sortable.click();
        await expect(table).toBeVisible();
        info.annotations.push({ type: 'diagnostic', description: 'Exercised the first visible sortable column.' });
      }

      const next = root.getByRole('button', { name: /Next Page/i }).first();
      if (await next.count() && await next.isVisible() && await next.isEnabled()) {
        await next.click();
        const previous = root.getByRole('button', { name: /Previous Page/i }).first();
        await expect(previous).toBeEnabled();
        await previous.click();
      }
    });
  });
}

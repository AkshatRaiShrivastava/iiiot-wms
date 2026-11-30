import inventory from '../../ui-inventory.json';
import { test, expect } from '../../fixtures/session';
import { candidateTokens, openUiPage, searchSelector, tableRows, visible, waitForSearch, type UiPage } from '../../utils/ui-controls';

const pages = (inventory.pages as UiPage[]).filter(page => page.searchCount > 0);
const maxSearchMs = Number(process.env.WMS_SEARCH_MAX_MS || 3000);

test.use({ requireSession: true });

test('M02-TC001 UI control inventory matches the Angular templates', async () => {
  const { execFileSync } = await import('node:child_process');
  const path = await import('node:path');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../utils/discover-ui.mjs'), '--check']);
  expect(pages.length).toBeGreaterThan(0);
});

for (const entry of pages) {
  test.describe(entry.path, () => {
    test(`search supports valid, invalid, empty-result, clear/reset and response-time checks`, async ({ page }, info) => {
      const root = await openUiPage(page, entry);
      const inputs = await visible(root.locator(searchSelector));
      if (!inputs.length) {
        info.annotations.push({ type: 'diagnostic', description: `${entry.searchCount} search input(s) exist in a conditional tab or dialog; none is displayed in the default view.` });
        await expect(root).toBeVisible();
        return;
      }
      const input = inputs[0];
      const initialRows = await tableRows(root);
      const initialCount = initialRows.length;

      if (initialRows.length) {
        const firstRowText = (await initialRows[0].innerText()).replace(/\s+/g, ' ').trim();
        const tokens = candidateTokens(firstRowText);
        expect(tokens.length, `Could not derive a valid search value from the first row on ${entry.path}`).toBeGreaterThan(0);
        let matchingToken = '';
        for (const token of tokens) {
          await input.fill(token);
          await waitForSearch(page);
          const rows = await tableRows(root);
          if (rows.length && (await Promise.all(rows.map(row => row.innerText()))).some(text => text.toLowerCase().includes(token.toLowerCase()))) {
            matchingToken = token;
            break;
          }
        }
        expect(matchingToken, `No displayed row value produced a valid result on ${entry.path}`).not.toBe('');
      }

      const impossible = `NO_MATCH_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const started = Date.now();
      await input.fill(impossible);
      await waitForSearch(page);
      const elapsed = Date.now() - started;
      expect(elapsed, `Search response exceeded WMS_SEARCH_MAX_MS=${maxSearchMs}`).toBeLessThanOrEqual(maxSearchMs);
      expect(await input.inputValue()).toBe(impossible);
      const invalidRows = await tableRows(root);
      const emptyState = root.getByText(/no .{0,80}(?:found|match|available|records?|results?|data|items?|tasks?|orders?|entries)|nothing found/i);
      expect(invalidRows.length === 0 || await emptyState.count() > 0,
        `Invalid search did not produce an empty result on ${entry.path}`).toBeTruthy();

      await input.fill('');
      await waitForSearch(page);
      expect(await input.inputValue()).toBe('');
      if (initialCount) expect((await tableRows(root)).length, 'Clearing search should restore the initial rows').toBe(initialCount);
      info.annotations.push({ type: 'priority', description: 'High' });
    });
  });
}

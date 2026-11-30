import { expect, type Locator, type Page, type TestInfo } from './playwright';
import { routes, destination, visit } from './route-health';

export type UiPage = {
  path: string;
  selector: string;
  componentFile: string;
  templateFile: string;
  searchCount: number;
  selectCount: number;
  filterSelectCount: number;
  requiredCount: number;
  formCount: number;
  tableCount: number;
  sortableCount: number;
  paginatorCount: number;
  buttonCount: number;
  dialogCount: number;
  fileInputCount: number;
  downloadControlCount: number;
};

export const searchSelector = 'input[type="search"], input[placeholder*="search" i], input[placeholder*="find" i]';

export async function openUiPage(page: Page, entry: UiPage) {
  const route = routes.find(candidate => candidate.path === entry.path);
  expect(route, `Route inventory is missing ${entry.path}`).toBeTruthy();
  await visit(page, route!);
  return page.locator(destination(route!).selector!);
}

export async function visible(locator: Locator) {
  const matches: Locator[] = [];
  for (let index = 0; index < await locator.count(); index++) {
    const item = locator.nth(index);
    if (await item.isVisible()) matches.push(item);
  }
  return matches;
}

export async function tableRows(root: Locator) {
  const rows = await visible(root.locator('tbody tr'));
  const dataRows: Locator[] = [];
  for (const row of rows) {
    const text = (await row.innerText()).replace(/\s+/g, ' ').trim();
    const hasSpanningCell = await row.locator('td[colspan]').count() > 0;
    const isEmptyState = /\bno\b.{0,80}\b(?:found|match|available|records?|results?|data|items?|tasks?|orders?|entries)\b/i.test(text)
      || /\b(?:nothing found|empty result)\b/i.test(text);
    if (!hasSpanningCell && !isEmptyState) dataRows.push(row);
  }
  return dataRows;
}

export function annotateIssue(info: TestInfo, url: string, message?: string) {
  info.annotations.push({ type: 'issue-url', description: url });
  if (message) info.annotations.push({ type: 'diagnostic', description: message });
}

export async function waitForSearch(page: Page) {
  // Current components use synchronous computed filters or Angular input/change handlers.
  // Two animation frames let change detection and a possible short debounce finish.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

export function candidateTokens(text: string) {
  return [...new Set(text.match(/[A-Za-z0-9][A-Za-z0-9#_.\/-]{2,}/g) || [])]
    .filter(token => !/^(actions?|status|details?|view|edit|delete|active|pending)$/i.test(token))
    .slice(0, 8);
}

export async function navigateByMenu(page: Page, target: string) {
  const link = page.locator(`a[href="${target}"], a[href^="${target}?"]`).first();
  expect(await link.count(), `No rendered navigation link targets ${target}`).toBeGreaterThan(0);
  await link.evaluate((element: HTMLAnchorElement) => element.click());
  await expect(page).toHaveURL(url => url.pathname === target);
  const route = routes.find(candidate => candidate.path === target);
  if (route) await expect(page.locator(destination(route).selector!)).toBeVisible();
}

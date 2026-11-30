import { test, expect } from '../../fixtures/session';
import { routes, visit } from '../../utils/route-health';

test.use({ requireSession: true });

for (const target of ['/dashboard', '/inbound-grn', '/inventory']) {
  test(`${target} remains usable when backend requests fail`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/v1/**', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'QA simulated outage' }) }));
    const route = routes.find(candidate => candidate.path === target)!;
    await visit(page, route);
    await expect(page.getByRole('heading', { name: /^(404|page not found|not found)$/i })).toHaveCount(0);
    expect(errors, 'A recoverable backend outage caused an uncaught browser error').toEqual([]);
  });
}

test('unknown application URL falls back safely without a blank page', async ({ page }) => {
  await page.goto('/qa-route-that-does-not-exist');
  await expect(page).toHaveURL(url => url.pathname === '/dashboard');
  await expect(page.locator('app-control-tower')).toBeVisible();
});

for (const target of ['/auth/error', '/auth/access']) {
  test(`${target} renders its recoverable error page`, async ({ page }) => {
    await page.goto(target);
    await expect(page.locator('body')).toContainText(/error|access denied|occurred/i);
  });
}

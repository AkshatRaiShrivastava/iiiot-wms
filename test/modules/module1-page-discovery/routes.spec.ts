import { test, expect, hasSession, sessionBlockedReason } from '../../fixtures/session';
import { routes, destination, visit, ready, checkLinks } from '../../utils/route-health';
import inventory from '../../routes.json';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

test('M01-TC002 route inventory matches the actual source configuration', async () => {
  execFileSync(process.execPath, [path.resolve(__dirname, '../../utils/discover-routes.mjs'), '--check']);
  expect(new Set(routes.map(r => r.path)).size).toBe(routes.length);
});
test('M01-TC010 static navigation targets must resolve without wildcard fallback', async () => {
  const broken = inventory.links.filter(l => !routes.some(r => r.path === l.target));
  expect(broken, 'Active navigation references unregistered routes').toEqual([]);
});
test('M01-TC001 application entry loads and redirects anonymous users to sign in', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBeLessThan(400);
  await expect(page).toHaveURL(/\/auth\/login\?returnUrl=%2Fdashboard/);
  await expect(page.getByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
});

for (const route of routes) {
  const guarded = !!destination(route).protected;
  if (guarded) {
    test(`M01-TC007 anonymous direct access ${route.path} requires authentication`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page).toHaveURL(url => url.pathname === '/auth/login' && url.searchParams.get('returnUrl') === destination(route).path);
      await expect(page.getByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
    });
  }
  test.describe(`${route.path} ${guarded ? 'authenticated' : 'public'}`, () => {
    test.skip(guarded && !hasSession, sessionBlockedReason);
    // Public routes always use a clean context; protected checks explicitly request the session fixture.
    test.use({ requireSession: guarded });
    const run = test;
    run('M01-TC003 M01-TC004 M01-TC005 M01-TC006 M01-TC008 direct route renders expected content without uncaught errors', async ({ page }, info) => {
      const errors: string[] = [];
      const failures: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
      try { await visit(page, route); }
      finally { await info.attach('http-diagnostics', { body: JSON.stringify(failures, null, 2), contentType: 'application/json' }); }
      expect(errors, 'Uncaught browser JavaScript errors during route load').toEqual([]);
    });
    run('M01-TC009 refresh preserves route and expected content', async ({ page }) => {
      await visit(page, route);
      const response = await page.reload({ waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBeLessThan(400);
      await ready(page, route);
    });
    run('M01-TC010 rendered internal links are registered and load', async ({ page }) => {
      await visit(page, route);
      await checkLinks(page, guarded);
    });
  });
}

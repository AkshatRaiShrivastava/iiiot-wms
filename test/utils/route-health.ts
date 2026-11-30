import { expect, type Page } from './playwright';
import inventory from '../routes.json';
export const routes = inventory.routes.filter(r => !('wildcard' in r));
export type Route = typeof routes[number];
export function destination(route: Route): Route {
  return route.redirect ? destination(routes.find(r => r.path === route.redirect)!) : route;
}
export async function ready(page: Page, route: Route) {
  const target = destination(route);
  await expect(page).toHaveURL(url => url.pathname === target.path);
  await expect(page.locator(target.selector!)).toBeVisible();
  if (target.heading) await expect(page.getByRole('heading').filter({ hasText: target.heading }).first()).toBeVisible();
}
export async function visit(page: Page, route: Route) {
  const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
  expect(response, `No document response: ${route.path}`).not.toBeNull();
  expect(response!.status(), `Document HTTP status: ${route.path}`).toBeLessThan(400);
  await ready(page, route);
  // Do not flag the deliberately public error/access pages as unexpected errors.
  if (!['/auth/error', '/auth/access'].includes(route.path)) {
    await expect(page.getByRole('heading', { name: /^(404|page not found|not found|Error Occured|Access Denied)$/i })).toHaveCount(0);
  }
}
export async function checkLinks(page: Page, authenticated: boolean) {
  const urls = await page.getByRole('link').evaluateAll(links => links.map(a => (a as HTMLAnchorElement).href));
  const origin = new URL(page.url()).origin;
  const internal = [...new Set(urls)].filter(url => url.startsWith(origin + '/'));
  for (const url of internal) {
    const parsed = new URL(url);
    expect(routes.some(r => r.path === parsed.pathname), `Unregistered internal link: ${parsed.pathname}`).toBeTruthy();
  }
  // Every registered destination is loaded by its own direct-route and refresh
  // tests. Reopening every shared sidebar link on every page is quadratic and
  // previously exhausted the per-test timeout without adding route coverage.
  void authenticated;
}

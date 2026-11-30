import inventory from '../../routes.json';
import { test, expect } from '../../fixtures/session';
import { routes, destination, ready } from '../../utils/route-health';
import { annotateIssue } from '../../utils/ui-controls';

const targets = [...new Set(inventory.links.map(link => link.target))];
test.use({ requireSession: true });

for (const target of targets) {
  test(`navigation target ${target} is registered and reachable`, async ({ page }, info) => {
    const route = routes.find(candidate => candidate.path === target);
    const absolute = new URL(target, process.env.WMS_BASE_URL || 'http://localhost:4200').href;
    if (!route) {
      annotateIssue(info, absolute, `Navigation target is not registered in Angular routes: ${target}`);
      expect(route, `Active navigation references unregistered route ${target}`).toBeTruthy();
      return;
    }
    const response = await page.goto(target, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), `Navigation document failed: ${absolute}`).toBeLessThan(400);
    await ready(page, route);
    await expect(page).toHaveURL(url => url.pathname === destination(route).path);
  });
}

test('browser back and forward preserve authenticated navigation state', async ({ page }) => {
  await page.goto('/dashboard');
  await page.goto('/inventory');
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(url => url.pathname === '/dashboard');
  await page.goForward({ waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(url => url.pathname === '/inventory');
});

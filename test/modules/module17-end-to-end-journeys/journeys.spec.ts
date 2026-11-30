import { test, expect } from '../../fixtures/session';
import { navigateByMenu } from '../../utils/ui-controls';

const journeys = [
  { name: 'inbound operator journey', paths: ['/dock-calendar', '/po-creation', '/asn-management', '/inbound-grn', '/putaway'] },
  { name: 'outbound fulfillment journey', paths: ['/order-creation', '/order-wave', '/picking-packing', '/outbound-qc', '/dispatch-yard'] },
  { name: 'Administrator master-data journey', paths: ['/clients', '/suppliers', '/sku-master', '/locations', '/users-rbac', '/system-config'] },
];

test.use({ requireSession: true });

for (const journey of journeys) {
  test(`${journey.name} works through rendered application navigation`, async ({ page }, info) => {
    await page.goto('/dashboard');
    const sessionBefore = await page.evaluate(() => localStorage.getItem('currentUser'));
    const visited: string[] = [];
    for (const path of journey.paths) {
      await navigateByMenu(page, path);
      visited.push(new URL(page.url()).pathname);
    }
    expect(visited).toEqual(journey.paths);
    expect(await page.evaluate(() => localStorage.getItem('currentUser'))).toBe(sessionBefore);
    await info.attach('journey-navigation', { body: JSON.stringify(visited, null, 2), contentType: 'application/json' });
  });
}

test('authenticated cross-module journey preserves browser history', async ({ page }) => {
  await page.goto('/dashboard');
  await navigateByMenu(page, '/inventory');
  await navigateByMenu(page, '/cycle-count');
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(url => url.pathname === '/inventory');
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(url => url.pathname === '/dashboard');
});

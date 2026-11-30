import { test, expect } from '../../fixtures/session';
import { routes, visit } from '../../utils/route-health';

const viewports = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];
const targets = ['/dashboard', '/inbound-grn', '/inventory', '/order-wave', '/users-rbac'];

test.use({ requireSession: true });

for (const viewport of viewports) {
  for (const target of targets) {
    test(`${target} renders at ${viewport.name} ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const route = routes.find(candidate => candidate.path === target)!;
      await visit(page, route);
      const root = page.locator(route.selector!);
      const box = await root.boundingBox();
      expect(box, 'Page component must have a visible layout box').not.toBeNull();
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeGreaterThan(0);
      const invalidFixedWidth = await root.locator('button, input, select').evaluateAll(elements => elements.filter(element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.right < 0;
      }).length);
      expect(invalidFixedWidth, 'Interactive controls must not render entirely outside the viewport').toBe(0);
    });
  }
}

test('mobile layout keeps the sidebar toggle available', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dashboard');
  const toggle = page.locator('button').filter({ has: page.locator('.pi-bars, [class*="menu"]') }).first();
  if (await toggle.count()) await expect(toggle).toBeVisible();
  else await expect(page.locator('header button').first()).toBeVisible();
});

import { test, expect } from '../../fixtures/session';
import { routes, visit } from '../../utils/route-health';

const workflows = [
  { name: 'inbound receiving to putaway', paths: ['/po-creation', '/asn-management', '/inbound-grn', '/qc-inspection', '/putaway', '/fua-storage'] },
  { name: 'outbound order to dispatch', paths: ['/order-creation', '/order-wave', '/picking-packing', '/outbound-qc', '/outbound-putaway', '/dispatch-yard'] },
  { name: 'inventory control and reconciliation', paths: ['/inventory', '/cycle-count', '/item-wise-inventory'] },
  { name: 'cold-chain monitoring and escalation', paths: ['/iot-sensor', '/heatmap', '/alerts', '/analytics-ai'] },
];

test.use({ requireSession: true });

for (const workflow of workflows) {
  test(`${workflow.name} stages are reachable in operational order`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`));
    const visited: string[] = [];
    for (const path of workflow.paths) {
      const route = routes.find(candidate => candidate.path === path)!;
      await visit(page, route);
      visited.push(new URL(page.url()).pathname);
    }
    expect(visited).toEqual(workflow.paths);
    expect(errors, `${workflow.name} produced an uncaught browser error`).toEqual([]);
    await info.attach('workflow-stages', { body: JSON.stringify(visited, null, 2), contentType: 'application/json' });
  });
}

test('inventory pages expose lot or expiry data needed for FEFO review', async ({ page }) => {
  await page.goto('/inventory');
  await expect(page.locator('app-inventory-search')).toBeVisible();
  await expect(page.locator('body')).toContainText(/lot|expiry|expiration|FEFO/i);
});

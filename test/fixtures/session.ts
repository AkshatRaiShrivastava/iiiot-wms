import { test as base, expect } from '../utils/playwright';
import { LoginPage } from '../pages/login.page';
import fs from 'node:fs';
import { storageStatePath, hasAdminCredentials } from '../utils/environment';
import { isAdministratorSession } from '../utils/admin-session';
export const hasSession = !!storageStatePath || hasAdminCredentials;
export const sessionBlockedReason = 'BLOCKED: configure an existing non-production Administrator account in test/.env (copy test/.env.example), or supply an Administrator WMS_STORAGE_STATE. Dummy placeholders are not credentials.';
export const test = base.extend<{ authenticated: void; requireSession: boolean; reportLocation: void }>({
  requireSession: [false, { option: true }],
  reportLocation: [async ({ page }, use, testInfo) => {
    const httpIssues = new Map<string, number>();
    page.on('response', response => {
      if (response.status() >= 400) httpIssues.set(response.url(), response.status());
    });
    await use();
    const pageUrl = page.url();
    if (/^https?:\/\//.test(pageUrl)) testInfo.annotations.push({ type: 'test-url', description: pageUrl });
    for (const [url, status] of httpIssues) {
      testInfo.annotations.push({ type: 'issue-url', description: `${status} ${url}` });
    }
  }, { auto: true }],
  authenticated: [async ({ page, requireSession }, use) => {
    if (!requireSession) { await use(); return; }
    if (storageStatePath) {
      const file = storageStatePath;
      if (!fs.existsSync(file)) throw new Error(`Session file does not exist: ${file}`);
      const state = JSON.parse(fs.readFileSync(file, 'utf8'));
      // Import storage per origin through a fresh context's init script, including both WMS session stores.
      await page.context().addCookies(state.cookies || []);
      await page.context().addInitScript(({ origins }) => {
        const origin = origins.find((o: { origin: string }) => o.origin === location.origin);
        for (const item of origin?.localStorage || []) localStorage.setItem(item.name, item.value);
      }, { origins: state.origins || [] });
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/\/dashboard(?:[?#]|$)/);
      await expect(page.locator('app-control-tower')).toBeVisible();
    } else {
      if (!hasSession) throw new Error(sessionBlockedReason);
      await new LoginPage(page).signIn(process.env.WMS_USERNAME!, process.env.WMS_PASSWORD!);
    }
    await expect.poll(async () => {
      const session = await page.evaluate(() => ({
        auth: localStorage.getItem('currentUser'), wms: localStorage.getItem('wms_auth_user')
      }));
      return isAdministratorSession(session.auth, session.wms);
    }, { message: 'Administrator-only suite: both authenticated session stores must identify an Administrator; check the configured test account or saved state.' }).toBe(true);
    await use();
  }, { auto: true }]
});
export { expect };

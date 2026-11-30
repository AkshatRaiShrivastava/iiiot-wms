import { test, expect } from '../../fixtures/session';

test.describe('authenticated session lifecycle', () => {
  test.use({ requireSession: true });

  test('saved Administrator session survives refresh', async ({ page }) => {
    await page.goto('/dashboard');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(url => url.pathname === '/dashboard');
    await expect(page.locator('app-control-tower')).toBeVisible();
    const state = await page.evaluate(() => ({
      currentUser: localStorage.getItem('currentUser'),
      wmsUser: localStorage.getItem('wms_auth_user'),
      authenticated: localStorage.getItem('wms_is_authenticated'),
    }));
    expect(state.currentUser).toBeTruthy();
    expect(state.wmsUser).toBeTruthy();
    expect(state.authenticated).toBe('true');
  });

  test('Sign Out clears both session stores and returns to login', async ({ page }, info) => {
    await page.goto('/dashboard');
    await page.locator('app-topbar .layout-topbar-menu-content > .relative > button').click();
    await page.getByRole('button', { name: /Sign Out/i }).last().click();
    await expect(page).toHaveURL(/\/auth\/login(?:[?#]|$)/);
    const state = await page.evaluate(() => ({
      currentUser: localStorage.getItem('currentUser'),
      wmsUser: localStorage.getItem('wms_auth_user'),
      authenticated: localStorage.getItem('wms_is_authenticated'),
    }));
    if (state.wmsUser || state.authenticated) {
      info.annotations.push({ type: 'issue-url', description: new URL('/dashboard', process.env.WMS_BASE_URL || 'http://localhost:4200').href });
    }
    expect(state).toEqual({ currentUser: null, wmsUser: null, authenticated: null });
  });

  test('missing primary authentication state cannot open a protected route', async ({ page }) => {
    // The authenticated fixture restores storage on each document. Register this
    // later init script so the next document starts without the guard's primary state.
    await page.addInitScript(() => localStorage.removeItem('currentUser'));
    await page.goto('/inventory');
    await expect(page).toHaveURL(url => url.pathname === '/auth/login' && url.searchParams.get('returnUrl') === '/inventory');
  });
});

for (const username of ['op.temp01', 'sup.oldie']) {
  test(`restricted account ${username} is rejected before session creation`, async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByPlaceholder('e.g. admin or username').fill(username);
    await page.getByPlaceholder('••••••••••••', { exact: true }).fill('LocalQaOnly#2026!');
    let message = '';
    page.once('dialog', async alert => {
      message = alert.message();
      await alert.accept();
    });
    await page.getByRole('button', { name: /^Sign In to ColdChain Nexus/ }).click();
    expect(message).toMatch(/denied|locked|inactive/i);
    await expect(page).toHaveURL(url => url.pathname === '/auth/login');
    expect(await page.evaluate(() => localStorage.getItem('currentUser'))).toBeNull();
  });
}

import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../../fixtures/session';
import type { Page } from '../../utils/playwright';

async function installRoleSession(page: Page, role: string) {
  const apiBase = (process.env.WMS_API_URL || 'http://localhost:8082/api/v1').replace(/\/$/, '');
  const response = await page.request.post(`${apiBase}/auth/login`, {
    data: { username: `qa.${role.toLowerCase().replace(/\s+/g, '.')}`, role, site: 'CFS Bhiwandi' },
  });
  expect(response.ok(), `Unable to create isolated local QA ${role} session`).toBe(true);
  const body = await response.json();
  const authUser = { ...body.user, token: body.token };
  await page.addInitScript(({ authUser, wmsUser }) => {
    localStorage.setItem('currentUser', JSON.stringify(authUser));
    localStorage.setItem('wms_auth_user', JSON.stringify(wmsUser));
    localStorage.setItem('wms_is_authenticated', 'true');
  }, { authUser, wmsUser: body.user });
}

test('route configuration wires child-role enforcement on the protected layout', async ({}, info) => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../../angular-frontend/src/app.routes.ts'), 'utf8');
  if (!/canActivateChild\s*:\s*\[\s*AuthGuard\s*\]/.test(source)) {
    info.annotations.push({ type: 'issue-url', description: new URL('/users-rbac', process.env.WMS_BASE_URL || 'http://localhost:4200').href });
  }
  expect(source, 'Child routes declare role metadata, so the protected parent must register canActivateChild: [AuthGuard]').toMatch(/canActivateChild\s*:\s*\[\s*AuthGuard\s*\]/);
});

test('Pick Operator can open an allowed operational route', async ({ page }) => {
  await installRoleSession(page, 'Pick Operator');
  await page.goto('/picking-packing');
  await expect(page).toHaveURL(url => url.pathname === '/picking-packing');
  await expect(page.locator('app-picking-packing')).toBeVisible();
});

test('Pick Operator is denied the Administrator-only Users & RBAC route', async ({ page }, info) => {
  await installRoleSession(page, 'Pick Operator');
  await page.goto('/users-rbac');
  if (new URL(page.url()).pathname !== '/auth/access') {
    info.annotations.push({ type: 'issue-url', description: new URL('/users-rbac', process.env.WMS_BASE_URL || 'http://localhost:4200').href });
  }
  await expect(page).toHaveURL(url => url.pathname === '/auth/access' && url.searchParams.get('returnUrl') === '/users-rbac');
});

test.describe('Administrator authorization', () => {
  test.use({ requireSession: true });
  test('Administrator can open Users & RBAC', async ({ page }) => {
    await page.goto('/users-rbac');
    await expect(page).toHaveURL(url => url.pathname === '/users-rbac');
    await expect(page.locator('app-users-rbac')).toBeVisible();
  });
});

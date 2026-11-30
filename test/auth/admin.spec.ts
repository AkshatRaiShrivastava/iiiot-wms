import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '../utils/playwright';
import { LoginPage } from '../pages/login.page';
import { isAdministratorSession } from '../utils/admin-session';

test('capture local QA Administrator storage state', async ({ page, request }) => {
  const username = process.env.WMS_USERNAME?.trim();
  const password = process.env.WMS_PASSWORD;
  if (!username || !password) throw new Error('Set WMS_USERNAME and WMS_PASSWORD in test/.env before creating admin state.');

  if (process.env.WMS_LOCAL_QA_BOOTSTRAP === '1') {
    const apiBase = (process.env.WMS_API_URL || 'http://localhost:8082/api/v1').replace(/\/$/, '');
    const response = await request.post(`${apiBase}/auth/login`, {
      data: { username, role: 'Administrator', site: 'CFS Bhiwandi' },
    });
    expect(response.ok(), `Local QA admin bootstrap failed: ${response.status()} ${await response.text()}`).toBe(true);
  }

  await new LoginPage(page).signIn(username, password);
  const session = await page.evaluate(() => ({
    auth: localStorage.getItem('currentUser'),
    wms: localStorage.getItem('wms_auth_user'),
  }));
  expect(isAdministratorSession(session.auth, session.wms)).toBe(true);

  const statePath = path.resolve(__dirname, '../.auth/admin.json');
  await fs.mkdir(path.dirname(statePath), { recursive: true });
  await page.context().storageState({ path: statePath });
});

import { expect, type Page } from '../utils/playwright';
export class LoginPage {
  constructor(private page: Page) {}
  async signIn(username: string, password: string) {
    await this.page.goto('/auth/login');
    await expect(this.page.getByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
    // Current markup has unassociated labels; use its actual placeholders.
    await this.page.getByPlaceholder('e.g. admin or username').fill(username);
    await this.page.getByPlaceholder('••••••••••••', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: /^Sign In to ColdChain Nexus/ }).click();
    await expect(this.page).toHaveURL(/\/dashboard(?:[?#]|$)/);
    await expect(this.page.locator('app-control-tower')).toBeVisible();
  }
}

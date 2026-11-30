import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

export const testRoot = path.resolve(__dirname, '..');
const file = path.join(testRoot, '.env');
// Node 22's parser supports quoted passwords. Explicit shell/CI values win.
// Load only test settings; do not import unrelated environment controls.
if (fs.existsSync(file)) {
  for (const [key, value] of Object.entries(parseEnv(fs.readFileSync(file, 'utf8')))) {
    if (key.startsWith('WMS_') && process.env[key] === undefined && value !== undefined) process.env[key] = value;
  }
}

const configuredState = process.env.WMS_STORAGE_STATE?.trim()
  ? path.resolve(testRoot, process.env.WMS_STORAGE_STATE.trim()) : undefined;
function usableStorageState(file?: string) {
  if (!file || !fs.existsSync(file)) return false;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed.cookies) && Array.isArray(parsed.origins)
      && (parsed.cookies.length > 0 || parsed.origins.some((origin: { localStorage?: unknown[] }) => origin.localStorage?.length));
  } catch { return false; }
}
export const storageStatePath = usableStorageState(configuredState) ? configuredState : undefined;
export const hasAdminCredentials = !!process.env.WMS_USERNAME?.trim() && !!process.env.WMS_PASSWORD
  && process.env.WMS_USERNAME !== 'replace-with-admin-username'
  && process.env.WMS_PASSWORD !== 'replace-with-admin-password'
  && process.env.WMS_USERNAME !== 'administrator.user'
  && process.env.WMS_PASSWORD !== '0987654321';

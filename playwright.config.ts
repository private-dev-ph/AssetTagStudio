import { defineConfig } from '@playwright/test';
const deployedUrl = process.env.PLAYWRIGHT_BASE_URL;
const localPort = Number(process.env.PLAYWRIGHT_PORT ?? 4173);
if (!Number.isInteger(localPort) || localPort < 1 || localPort > 65535) throw new Error('PLAYWRIGHT_PORT must be a TCP port from 1 to 65535.');
const localUrl = `http://127.0.0.1:${localPort}`;
export default defineConfig({
  testDir: './tests/e2e', fullyParallel: true, workers: 2,
  timeout: 60_000, expect: { timeout: 12_000 },
  use: { baseURL: deployedUrl || localUrl, headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) },
  webServer: deployedUrl ? undefined : {
    command: `npm run build && node tests/serve-production.mjs ${localPort}`,
    url: localUrl,
    reuseExistingServer: false,
    timeout: 300_000,
  },
  reporter: 'list',
});

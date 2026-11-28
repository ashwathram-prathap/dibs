import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';
import base from './playwright.config';
const projects: any[] = (base.projects || [])
  .filter((p: any) => !String(p.testMatch || '').includes('specials'))
  .map((p) => ({ ...p }));
for (const browserName of ['chromium', 'webkit'])
  for (const width of [320, 390, 1440])
    for (const colorScheme of ['light', 'dark'])
      projects.push({
        name: `${browserName}-${width}-${colorScheme}-font1.3`,
        metadata: { fontScale: 1.3, scale: 1.3 },
        use: {
          browserName,
          colorScheme,
          viewport: { width, height: width === 320 ? 568 : width < 768 ? 844 : 900 },
        },
      });
// macOS 27 protects the real Firefox app-data directory even with -profile.
// Keep the test browser's app data entirely inside this project; do not use the personal profile.
// https://github.com/microsoft/playwright/issues/42768
if (process.platform === 'darwin') {
  const firefoxTestData = resolve('.tmp/r21-ship/firefox-data');
  mkdirSync(firefoxTestData, { recursive: true });
  for (const project of projects)
    if (project.use?.browserName === 'firefox')
      project.use.launchOptions = { env: { ...process.env, CFFIXED_USER_HOME: firefoxTestData } };
}
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: [
    'round21.spec.ts',
    'round21-certificate.spec.ts',
    'round21-late-ack.spec.ts',
    'round20-followup.spec.ts',
    'round20-share-consent.spec.ts',
    'flow.spec.ts',
    'round11-edge.spec.ts',
  ],
  fullyParallel: true,
  workers: 4,
  timeout: 60000,
  retries: 0,
  outputDir: '.tmp/r21-ship/artifacts',
  use: {
    baseURL: 'http://127.0.0.1:5251',
    timezoneId: 'America/Toronto',
    extraHTTPHeaders: { 'x-dibs-test': '1' },
    screenshot: 'only-on-failure',
  },
  projects,
  webServer: {
    command: 'npx vite preview --mode security-test --host 127.0.0.1 --port 5251',
    url: 'http://127.0.0.1:5251',
    env: { DIBS_TEST_OUT_DIR: '.tmp/r21-ship/browser-dist' },
  },
});

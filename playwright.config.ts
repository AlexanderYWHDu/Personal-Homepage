import { defineConfig } from '@playwright/test';

// Uses the Edge already on the machine unless PW_CHANNEL says otherwise ('' = Playwright's own Chromium).
const channel = process.env.PW_CHANNEL ?? 'msedge';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  timeout: 15_000,
  workers: 6,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5191',
    viewport: { width: 1280, height: 720 },
    locale: 'zh-CN', timezoneId: 'Asia/Shanghai',                 // the pages go by these; lang.spec.ts tries others
    ...(channel ? { channel } : {}),
    launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] },
  },
  webServer: [
    { command: 'npx vite build && npm run preview', url: 'http://localhost:5191', reuseExistingServer: false, timeout: 60_000 },
    { command: 'npx vite build -c tests/e2e/stress.config.ts && npx vite preview -c tests/e2e/stress.config.ts --port 5194 --strictPort', url: 'http://localhost:5194/ashore/', reuseExistingServer: false, timeout: 60_000 },
    { command: 'npx vite -c tests/e2e/edit.config.ts', url: 'http://localhost:5195/edit/', reuseExistingServer: false, timeout: 60_000 },
    { command: 'npx vite build -c tests/e2e/shelf.config.ts && npx vite preview -c tests/e2e/shelf.config.ts --port 5193 --strictPort', url: 'http://localhost:5193/shelf.html', reuseExistingServer: false, timeout: 60_000 },
  ],
});

import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Firefox can't start from the usual folder when the Claude app installed it there, so the test browsers live in the project.
// After `npm ci`: PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install firefox webkit
if (existsSync('node_modules/playwright-core/.local-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0';

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	workers: 6,
	timeout: 15_000,
	reporter: 'line',
	use: { baseURL: 'http://localhost:4173' },
	projects: [
		{ name: 'edge', use: { channel: 'msedge' } },
		{ name: 'firefox', use: { browserName: 'firefox' } },
		{ name: 'webkit', use: { browserName: 'webkit' } }
	],
	webServer: { command: 'node server.mjs', env: { HOST: 'localhost', PORT: '4173', SITE_ALLOW_IPS: '*' }, url: 'http://localhost:4173', reuseExistingServer: false }
});

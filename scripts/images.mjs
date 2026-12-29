// Makes the pictures shown when a link is shared, and the phone icon, from the site itself.
// Run after a build, when the headline, the island or the icon changes: npm run images
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';

const PORT = 4179;
const server = await serve(PORT);
const browser = await chromium.launch({ channel: 'msedge' });
try {
	const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', bypassCSP: true });
	for (const [lang, path] of [['pt', '/'], ['en', '/en/']]) {
		await page.goto(`http://localhost:${PORT}${path}`);
		await page.addStyleTag({ content: `
			header :is(.link, .lang), .under, .label { display: none !important; }
			header { inset: auto 0 0 !important; }
			.mark { font-size: 34px !important; }
			.open { padding-top: 36px !important; }
			h1 { font-size: 76px !important; }
		` });
		await page.waitForSelector('html.sand', { state: 'attached' });
		await page.waitForTimeout(800);
		await page.screenshot({ path: `static/share-${lang}.jpg`, type: 'jpeg', quality: 80 });
	}
	// phones round the corners themselves
	const icon = readFileSync('static/icon.svg', 'utf8').replace(' rx="10"', '');
	await page.setViewportSize({ width: 180, height: 180 });
	await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${icon}`);
	await page.screenshot({ path: 'static/apple-touch-icon.png' });
} finally {
	await browser.close();
	server.close();
}

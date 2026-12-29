import { expect, test, type Page } from '@playwright/test';
const GOOGLE = 'https://www.googleapis.com/**';
const run = async (page: Page, path: string, score: number, audits: Record<string, unknown>) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: { lighthouseResult: { audits, categories: { performance: { score } } } } }));
	await page.goto(path);
	// the page above changes height if the sand can't be drawn, so wait until that is settled
	await expect(page.locator('html')).toHaveClass(/sand|flat/, { timeout: 8000 });
	await expect(page.locator('.try button')).toBeEnabled();
	await page.locator('#site').fill('x.pt');
	await page.locator('#site').press('Enter');
	await expect(page.locator('#testar')).toHaveAttribute('data-stage', 'done');
};
const items = (n: number) => ({ items: Array.from({ length: n }, () => ({})) });
const HOTEL = {
	'largest-contentful-paint': { score: 0, numericValue: 20198 },
	'unused-javascript': { score: 0, metricSavings: { LCP: 3650, FCP: 0 }, details: { overallSavingsBytes: 753466 } },
	'color-contrast': { score: 0, details: items(19) }, 'meta-description': { score: 0 }
};
test('the result shows the numbers of the site itself', async ({ page }) => {
	await run(page, '/', 0.58, HOTEL);
	await expect(page.locator('#testar .time')).toHaveText('Num telemóvel com rede lenta, o conteúdo principal demora cerca de 20 segundos a aparecer.');
	await expect(page.locator('#testar li b')).toHaveText(['Há código a mais a atrasar a página', 'Há texto difícil de ler', 'Falta a descrição da página para o Google']);
	await expect(page.locator('#testar li .fact')).toHaveText(['Neste site: cerca de 736 KB de código que não usa', 'Neste site: 19 textos']);
});
test('the same in English', async ({ page }) => {
	await run(page, '/en/', 0.58, { ...HOTEL, 'largest-contentful-paint': { score: 0.5, numericValue: 3450 } });
	await expect(page.locator('#testar .time')).toHaveText('On a phone with a slow connection, the main content takes about 3.5 seconds to appear.');
	await expect(page.locator('#testar li .fact')).toHaveText(['On this site: about 736 KB of code it doesn’t use', 'On this site: 19 pieces of text']);
});
test('a page that jumps is told so, and heavy photos count even when Google gives no time', async ({ page }) => {
	await run(page, '/', 0.39, {
		'cumulative-layout-shift': { score: 0.3, numericValue: 0.364 }, 'cls-culprits-insight': { score: 0, metricSavings: { CLS: 0 } },
		'image-delivery-insight': { score: 0.5, numericValue: 2295914, metricSavings: { LCP: 0, FCP: 0 } }, 'color-contrast': { score: 0, details: items(1) }
	});
	await expect(page.locator('#testar li b')).toHaveText(['A página salta enquanto abre', 'As fotografias são demasiado pesadas', 'Há texto difícil de ler']);
	await expect(page.locator('#testar li .fact')).toHaveText(['Neste site: cerca de 2,2 MB a mais', 'Neste site: 1 texto']);
	await expect(page.locator('#testar .time')).toBeHidden();
});
test('slow start and slow server in seconds', async ({ page }) => {
	await run(page, '/', 0.6, { 'render-blocking-insight': { score: 0, metricSavings: { LCP: 0, FCP: 1600 } }, 'server-response-time': { score: 0, numericValue: 1115, metricSavings: { LCP: 1000, FCP: 1000 } } });
	await expect(page.locator('#testar li .fact')).toHaveText(['Neste site: podia aparecer cerca de 1,6 segundos mais cedo', 'Neste site: demorou 1,1 segundos a responder']);
});
test('the numbers of one site never stay under the next', async ({ page }) => {
	await run(page, '/', 0.58, HOTEL);
	await expect(page.locator('#testar .time')).toBeVisible();
	await page.route(GOOGLE, async (r) => { await new Promise((d) => setTimeout(d, 600)); await r.fulfill({ status: 500, json: {} }); });
	await page.locator('#address').fill('y.pt');
	await page.locator('#address').press('Enter');
	await expect(page.locator('#testar')).toHaveAttribute('data-stage', 'running');
	await expect(page.locator('#testar .time')).toBeHidden();
	await expect(page.locator('#testar')).toHaveAttribute('data-stage', 'example');
	await expect(page.locator('#testar .time')).toBeHidden();
	await expect(page.locator('#testar li .fact')).toHaveCount(0);
});
for (const [w, h] of [[320, 568], [390, 664], [1440, 900]]) test(`the figures fit at ${w}`, async ({ page }) => {
	await page.setViewportSize({ width: w, height: h });
	await run(page, '/', 0.58, HOTEL);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

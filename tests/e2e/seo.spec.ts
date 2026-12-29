import { expect, test, type Page } from '@playwright/test';

const ORIGIN = 'https://basalto.digital';
const PAIRS = [['/', '/en/'], ['/sites/', '/en/websites/'], ['/google/', '/en/google/'], ['/privacidade/', '/en/privacy/']];
const PAGES = PAIRS.flat();
test.use({ javaScriptEnabled: false });

const meta = (page: Page, key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).getAttribute('content');

test('every page has its own title and description, short enough to show in full', async ({ page }) => {
	const titles = new Set(), descriptions = new Set();
	for (const path of PAGES) {
		await page.goto(path);
		await expect(page.locator('title')).toHaveCount(1);
		const title = await page.title(), description = (await meta(page, 'description'))!;
		expect(title.length, title).toBeLessThanOrEqual(60);
		expect(title).toContain('Basalto Digital');
		expect(description.length, description).toBeLessThanOrEqual(155);
		expect(description.length).toBeGreaterThan(50);
		expect(title + description).not.toMatch(/[—–]/);
		expect(/\b(na|para|com)\b/i.test(description), description).toBe(!path.startsWith('/en/'));
		titles.add(title);
		descriptions.add(description);
	}
	expect([titles.size, descriptions.size]).toEqual([8, 8]);
});

for (const [pt, en] of PAIRS) {
	for (const path of [pt, en]) {
		test(`${path} names itself and its other language`, async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', ORIGIN + path);
			const links = await page.locator('link[rel=alternate][hreflang]').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.getAttribute('hreflang'), e.getAttribute('href')])));
			expect(links).toEqual({ 'pt-PT': ORIGIN + pt, en: ORIGIN + en, 'x-default': ORIGIN + en });
		});
		test(`${path} has a picture for sharing`, async ({ page, request }) => {
			await page.goto(path);
			const lang = path.startsWith('/en/') ? 'en' : 'pt';
			const image = (await meta(page, 'og:image'))!;
			expect(image).toBe(`${ORIGIN}/share-${lang}.jpg`);
			expect(await meta(page, 'og:url')).toBe(ORIGIN + path);
			expect(await meta(page, 'og:title')).toBe(await page.title());
			expect(await meta(page, 'og:locale')).toBe(lang === 'pt' ? 'pt_PT' : 'en_GB');
			expect(await meta(page, 'twitter:card')).toBe('summary_large_image');
			expect(await meta(page, 'og:image:alt')).toBeTruthy();
			const file = await request.get(new URL(image).pathname);
			expect(file.status()).toBe(200);
			const body = await file.body();
			expect(body.length).toBeLessThan(300_000);
			await page.setContent(`<img src="data:image/jpeg;base64,${body.toString('base64')}">`);
			expect(await page.locator('img').boundingBox()).toMatchObject({ width: 1200, height: 630 });
		});
		test(`${path} describes the business truthfully`, async ({ page }) => {
			await page.goto(path);
			const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
			expect(data['@type']).toBe('ProfessionalService');
			expect(data.areaServed.map((a: { name: string }) => a.name)).toEqual(['Madeira', 'Porto Santo']);
			expect(JSON.stringify(data)).not.toMatch(/null|undefined|ating|review|"address"/);
		});
	}
}

test('the sitemap lists exactly the public pages, and all answer', async ({ request }) => {
	const xml = await (await request.get('/sitemap.xml')).text();
	const listed = [...xml.matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => m[1]);
	expect(listed.sort()).toEqual(PAGES.map((p) => ORIGIN + p).sort());
	expect(xml.match(/hreflang="x-default"/g)).toHaveLength(8);
	for (const url of listed) expect((await request.get(new URL(url).pathname)).status(), url).toBe(200);
});

test('robots.txt lets everyone in and names the sitemap', async ({ request }) => {
	const text = await (await request.get('/robots.txt')).text();
	expect(text).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
	expect(text).not.toMatch(/Disallow: \//);
});

test('the icons exist', async ({ page, request }) => {
	await page.goto('/');
	const icons = await page.locator('link[rel=icon], link[rel=apple-touch-icon]').evaluateAll((l) => l.map((e) => e.getAttribute('href')!));
	expect(icons).toHaveLength(2);
	for (const i of icons) expect((await request.get(i)).status(), i).toBe(200);
});

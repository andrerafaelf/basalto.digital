import { expect, test } from '@playwright/test';

const HOME = {
	pt: { path: '/', other: '/en/', title: 'Negócios da Madeira, fáceis de encontrar', services: ['Sites', 'Google', 'Redes sociais', 'Marca', 'Anúncios'], studio: 'estúdio de duas pessoas', headings: ['Como me encontram hoje?', 'Porquê Basalto?', 'O meu site está bom?', 'Quanto custa?', 'Tem um negócio na Madeira?'] },
	en: { path: '/en/', other: '/', title: 'Madeira businesses, made easy to find', services: ['Websites', 'Google', 'Social media', 'Branding', 'Ads'], studio: 'two-person studio', headings: ['How do people find me today?', 'Why Basalto?', 'Is my site any good?', 'What does it cost?', 'Got a business in Madeira?'] }
};
const SIZES = [320, 390, 768, 1280, 1440, 1920];

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	for (const [lang, h] of Object.entries(HOME)) {
		test(`${lang}: everything is there, in order`, async ({ page }) => {
			await page.goto(h.path);
			await expect(page.locator('h1')).toHaveCount(1);
			await expect(page.locator('h1')).toHaveText(h.title, { useInnerText: true });
			await expect(page.locator('main h3')).toHaveText(h.services);
			for (const el of await page.locator('main h3, main h3 ~ p').all()) await expect(el).toBeVisible();
			const heads = page.locator('main h2:not(.visually-hidden)');
			await expect(heads).toHaveText(h.headings);
			const tops = await page.locator('h1, main h3, .places, main h2:not(.visually-hidden)').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().top));
			expect(tops).toEqual([...tops].sort((a, b) => a - b));
			await expect(page.locator('footer')).toContainText(h.studio);
			await expect(page.locator('footer')).toContainText('CC BY-SA 3.0');
		});
		test(`${lang}: service texts do not overlap`, async ({ page }) => {
			await page.goto(h.path);
			const boxes = await page.locator('main article').evaluateAll((e) => e.map((x) => x.getBoundingClientRect()).map((r) => [r.top, r.bottom]));
			expect(boxes).toHaveLength(5);
			boxes.slice(1).forEach(([top], i) => expect(top).toBeGreaterThanOrEqual(boxes[i][1]));
		});
		test(`${lang}: controls that need JavaScript are left out`, async ({ page }) => {
			await page.goto(h.path);
			for (const s of ['select', '.try', '#testar form', '[role=radiogroup]']) await expect(page.locator(s)).toBeHidden();
			// the buttons stand in for the field on the first screen
			for (const b of await page.locator('.under .btn').all()) await expect(b).toBeVisible();
			await expect(page.locator('.under .btn')).toHaveCount(2);
			await expect(page.locator('#contacto a[href*="wa.me"]')).toBeVisible();
			await expect(page.locator('#contacto a[href^="mailto:"]')).toBeVisible();
		});
	}
});

for (const [lang, h] of Object.entries(HOME)) {
	test(`${lang}: language link leads to the same page`, async ({ page }) => {
		await page.goto(h.path);
		await page.locator('header a[hreflang]').click();
		await expect(page).toHaveURL(new RegExp(`${h.other}$`));
		await expect(page.locator('html')).toHaveAttribute('lang', lang === 'pt' ? 'en' : 'pt-PT');
	});
	for (const width of SIZES) {
		test(`${lang}: fits ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(h.path);
			const r = await page.evaluate(async () => {
				await document.fonts.ready;
				const wide = [...document.querySelectorAll('h1, h2:not(.visually-hidden), h3, a.btn, button')].filter((e) => {
					const range = document.createRange();
					range.selectNodeContents(e);
					const b = range.getBoundingClientRect();
					return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1);
				});
				return { over: document.documentElement.scrollWidth - innerWidth, wide: wide.map((e) => e.textContent) };
			});
			expect(r).toEqual({ over: 0, wide: [] });
		});
	}
}

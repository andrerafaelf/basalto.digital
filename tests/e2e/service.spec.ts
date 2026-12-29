import { expect, test, type Page } from '@playwright/test';

const PAGES = [
	{ path: '/sites/', other: '/en/websites/', home: '/', title: 'Sites para negócios da Madeira', heads: ['O que recebe', 'Como funciona', 'O que precisamos de si', 'O que muda o preço', 'Tem um negócio na Madeira?'], steps: 5 },
	{ path: '/google/', other: '/en/google/', home: '/', title: 'Aparecer no Google, na Madeira', heads: ['O que recebe', 'Como funciona', 'O que precisamos de si', 'O que muda o preço', 'O que não prometemos', 'Tem um negócio na Madeira?'], steps: 4 },
	{ path: '/en/websites/', other: '/sites/', home: '/en/', title: 'Websites for Madeira businesses', heads: ['What you get', 'How it goes', 'What we need from you', 'What changes the price', 'Got a business in Madeira?'], steps: 5 },
	{ path: '/en/google/', other: '/google/', home: '/en/', title: 'Get found on Google in Madeira', heads: ['What you get', 'How it goes', 'What we need from you', 'What changes the price', 'What we don’t promise', 'Got a business in Madeira?'], steps: 4 }
];
const ready = (page: Page) => expect(page.locator('html')).toHaveClass(/sand/, { timeout: 8000 });

for (const p of PAGES) {
	test.describe(p.path, () => {
		test.describe('without JavaScript', () => {
			test.use({ javaScriptEnabled: false });
			test('reads completely', async ({ page }) => {
				await page.goto(p.path);
				await expect(page.locator('h1')).toHaveCount(1);
				await expect(page.locator('h1')).toHaveText(p.title);
				await expect(page.locator('main h2')).toHaveText(p.heads);
				await expect(page.locator('main ol li')).toHaveCount(p.steps);
				for (const el of await page.locator('main :is(h1, h2, li, p)').all()) await expect(el).toBeVisible();
				await expect(page.locator('#contacto a[href*="wa.me"]')).toBeVisible();
				await expect(page.locator('header .mark')).toHaveAttribute('href', p.home);
			});
		});
		test('its sand and grain appear', async ({ page }) => {
			await page.goto(p.path);
			await ready(page);
			await page.waitForTimeout(2800);
			const r = await page.locator('.spark').evaluate((e) => e.getBoundingClientRect().toJSON());
			expect(r.width).toBeGreaterThan(40);
			expect(r.left).toBeGreaterThan(640);
			const png = (await page.screenshot({ clip: { x: 660, y: 100, width: 600, height: 520 } })).toString('base64');
			const dark = await page.evaluate(async (png) => {
				const i = new Image();
				i.src = `data:image/png;base64,${png}`;
				await i.decode();
				const c = document.createElement('canvas');
				c.width = i.width;
				c.height = i.height;
				const x = c.getContext('2d')!;
				x.drawImage(i, 0, 0);
				const d = x.getImageData(0, 0, c.width, c.height).data;
				let n = 0;
				for (let k = 0; k < d.length; k += 4) if (d[k] < 110) n++;
				return n / (d.length / 4);
			}, png);
			expect(dark).toBeGreaterThan(0.03);
		});
		test('the language link leads to the same page', async ({ page }) => {
			await page.goto(p.path);
			await page.locator('header a[hreflang]').click();
			await expect(page).toHaveURL(new RegExp(`${p.other}$`));
		});
		for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1280, 600], [1920, 1080]]) {
			test(`fits ${width} x ${height}, text clear of the sand`, async ({ page }) => {
				await page.setViewportSize({ width, height });
				await page.emulateMedia({ reducedMotion: 'reduce' });
				await page.goto(p.path);
				await ready(page);
				await page.waitForTimeout(400);
				const r = await page.evaluate(() => {
					const text = [...document.querySelectorAll('main :is(h1, h2, li, p)')].map((e) => {
						const range = document.createRange();
						range.selectNodeContents(e);
						return range.getBoundingClientRect();
					});
					const g = document.querySelector('.spark')!.getBoundingClientRect();
					const [h1, intro] = text;
					const hits = [h1, intro].some((b) => b.left < g.right && b.right > g.left && b.top < g.bottom && b.bottom > g.top);
					return { over: document.documentElement.scrollWidth - innerWidth, wide: text.filter((b) => b.right > innerWidth + 1 || b.left < -1).length, header: h1.top > 80, hits };
				});
				expect(r).toEqual({ over: 0, wide: 0, header: true, hits: false });
			});
		}
	});
}

test('without WebGL the page still reads completely', async ({ page }) => {
	await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
	await page.goto('/sites/');
	await expect(page.locator('html')).toHaveClass(/flat/);
	await expect(page.locator('h1')).toBeInViewport();
	await expect(page.locator('.spark')).toBeHidden();
});

for (const [home, links] of [['/', ['/sites/', '/google/']], ['/en/', ['/en/websites/', '/en/google/']]] as const) {
	test(`${home} leads to both pages, also from the keyboard`, async ({ page, browserName }) => {
		test.skip(browserName === 'webkit', 'WebKit for Windows never tabs to links');
		await page.goto(home);
		await ready(page);
		await page.locator('.under a').last().focus();
		for (const href of links) {
			await page.keyboard.press('Tab');
			await expect(page.locator(`article.on a[href="${href}"]`)).toBeFocused();
			await expect(page.locator(`article a[href="${href}"]`)).toBeInViewport({ ratio: 0.9 });
		}
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(new RegExp(`${links[1]}$`));
		await expect(page.locator('h1')).toBeInViewport();
	});
}

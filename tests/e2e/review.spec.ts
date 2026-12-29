// Faults found in the review before launch. Each of these failed before it was fixed.
import { expect, test, type Page } from '@playwright/test';

const ready = (page: Page) => expect(page.locator('html')).toHaveClass(/sand/, { timeout: 8000 });
const seen = (page: Page) => page.locator('article').evaluateAll((all) => all.filter((a) => getComputedStyle(a.querySelector('p')!).opacity === '1').length);
const toScene = (page: Page, i: number) =>
	page.evaluate((i) => {
		const s = document.querySelector<HTMLElement>('.story')!;
		scrollTo(0, ((s.offsetHeight - innerHeight) * i) / 5);
	}, i);
const opening = (page: Page) => page.locator('.open').evaluate((e) => ({ opacity: getComputedStyle(e).opacity, visibility: getComputedStyle(e).visibility, transform: getComputedStyle(e).transform }));
const PLAIN = { opacity: '1', visibility: 'visible', transform: 'none' };

test('after the graphics are lost the headline stays while scrolling', async ({ page }) => {
	await page.goto('/');
	await ready(page);
	await page.waitForTimeout(300);
	await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
	await expect(page.locator('html')).toHaveClass(/flat/);
	await page.evaluate(() => scrollTo(0, 120));
	await page.waitForTimeout(300);
	expect(await opening(page)).toEqual(PLAIN);
	await page.locator('footer a[href="/sites/"]').click();
	await expect(page.locator('h1')).toHaveText('Sites para negócios da Madeira');
	await page.waitForTimeout(1500);
	await expect(page.locator('html')).not.toHaveClass(/sand/);
});

test('the services do not wait for the sand', async ({ page }) => {
	await page.route('**/sand/*', () => {});
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/started/);
	await toScene(page, 2);
	await expect(page.locator('article.on h3')).toHaveText('Google');
	await expect.poll(() => seen(page)).toBe(1);
	expect((await opening(page)).visibility).toBe('hidden');
});

test('when the scripts fail to load, every service can be read', async ({ page }) => {
	await page.route('**/*.js', (r) => r.abort());
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/flat/, { timeout: 2000 });
	expect(await seen(page)).toBe(5);
});

test('when the scripts never arrive, every service can be read', async ({ page }) => {
	await page.route('**/*.js', () => {});
	await page.goto('/', { waitUntil: 'commit' });
	await expect(page.locator('html')).toHaveClass(/flat/, { timeout: 9000 });
	expect(await seen(page)).toBe(5);
});

test('a browser that does not know the scripting query gets the whole plain page', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.addInitScript(() => {
		const real = window.matchMedia.bind(window);
		window.matchMedia = (q) => real(q.includes('scripting') ? 'not all' : q);
	});
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/flat/);
	await page.evaluate(() => scrollTo(0, 120));
	await page.waitForTimeout(400);
	expect(await opening(page)).toEqual(PLAIN);
	expect(await seen(page)).toBe(5);
	expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
	test.skip(({ browserName }) => browserName !== 'chromium', 'real touch events need Chromium');

	test('swiping over the map does not choose a town, tapping does', async ({ page }) => {
		await page.goto('/');
		await ready(page);
		await page.waitForTimeout(2800);
		const cdp = await page.context().newCDPSession(page);
		const touch = (type: string, y?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 150, y }] : [] } as never);
		await touch('touchStart', 480);
		for (let y = 470; y > 200; y -= 15) await touch('touchMove', y);
		await touch('touchEnd');
		await page.waitForTimeout(500);
		expect(await page.evaluate(() => scrollY)).toBeGreaterThan(50);
		await expect(page.locator('#contacto h2')).toHaveText('Tem um negócio na Madeira?');
		await page.evaluate(() => scrollTo(0, 0));
		await page.waitForTimeout(600);
		await page.touchscreen.tap(90, 455);
		await expect(page.locator('#contacto h2')).not.toHaveText('Tem um negócio na Madeira?');
	});
});

test('moving the mouse over the map does not choose a town, clicking does', async ({ page }) => {
	await page.goto('/');
	await ready(page);
	await page.waitForTimeout(2800);
	for (let x = 0.2; x < 0.5; x += 0.02) await page.mouse.move(1280 * x, 470);
	await expect(page.locator('.label')).not.toHaveText('Funchal');
	const town = (await page.locator('.label').textContent())!;
	await expect(page.locator('#contacto h2')).toHaveText('Tem um negócio na Madeira?');
	await page.mouse.down();
	await page.mouse.up();
	await expect(page.locator('#contacto h2')).toContainText(town);
	await expect(page.locator('#place')).toHaveValue(town);
});

const SHORT = [[844, 340], [740, 300], [667, 331], [640, 360], [320, 460], [375, 553], [360, 560]];
for (const [width, height] of SHORT) {
	for (const path of ['/', '/en/']) {
		test(`${path} at ${width} x ${height}: opening readable, contact buttons within reach`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await page.goto(path);
			await ready(page);
			const gap = await page.evaluate(() => {
				const range = document.createRange();
				range.selectNodeContents(document.querySelector('h1')!);
				const h1 = range.getBoundingClientRect();
				return { above: document.querySelector('.under')!.getBoundingClientRect().top - h1.bottom, right: h1.right / innerWidth, header: h1.top - document.querySelector('.mark')!.getBoundingClientRect().bottom };
			});
			if (width > height) expect(gap.right).toBeLessThan(0.53);
			expect(gap.above).toBeGreaterThanOrEqual(-6);
			expect(gap.header).toBeGreaterThanOrEqual(-6);

			for (const place of ['', 'Estreito de Câmara de Lobos']) {
				await page.locator('#place').selectOption(place);
				await page.waitForTimeout(150);
				let whole = false;
				const end = await page.evaluate(() => document.querySelector('#contacto')!.getBoundingClientRect().bottom + scrollY - innerHeight);
				const start = await page.evaluate(() => document.querySelector('#contacto')!.getBoundingClientRect().top + scrollY);
				for (let y = start; y <= Math.max(end, start) + 1 && !whole; y += 20) {
					await page.evaluate((y) => scrollTo(0, y), y);
					whole = await page.evaluate(() => {
						const buttons = [...document.querySelectorAll('#contacto .btn')].map((b) => b.getBoundingClientRect());
						const clip = document.querySelector('.flood')!.getBoundingClientRect();
						return buttons.every((r) => r.top >= 0 && r.bottom <= Math.min(innerHeight, clip.bottom) + 0.5);
					});
				}
				expect(whole, place).toBe(true);
			}
		});
	}
}

for (const [width, height] of [[375, 553], [360, 560], [390, 664], [1280, 720]]) {
	test(`"Falar connosco" shows the contact buttons at ${width} x ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await ready(page);
		await page.locator('header a[href="#contacto"]').click();
		await page.waitForTimeout(400);
		for (const b of await page.locator('#contacto .btn').all()) await expect(b).toBeInViewport({ ratio: 0.99 });
	});
}

test('the grain follows the question mark when a place is chosen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/#contacto');
	await expect(page.locator('#contacto')).toHaveClass(/pinned/);
	for (const place of ['Estreito de Câmara de Lobos', 'Calheta', '']) {
		await page.locator('#place').selectOption(place);
		await page.waitForTimeout(150);
		const off = await page.locator('.flood').evaluate((f) => {
			const [, x, y] = f.style.getPropertyValue('--clip').match(/at ([\d.]+)px ([\d.]+)px/)!.map(Number);
			const g = f.querySelector('.grain')!.getBoundingClientRect(), b = f.getBoundingClientRect();
			return Math.hypot(g.left + g.width / 2 - b.left - x, g.top + g.height / 2 - b.top - y);
		});
		expect(off, place).toBeLessThan(1);
	}
});

test('the orange reaches past the small screen, for when a phone hides its address bar', async ({ page }) => {
	await page.goto('/');
	const css = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).filter((t) => t.startsWith('.flood')).join());
	expect(css).toContain('100lvh');
});

test('a failed test does not leave the last site’s score behind', async ({ page }) => {
	let ok = true;
	await page.route('https://www.googleapis.com/**', (r) => (ok ? r.fulfill({ json: { lighthouseResult: { audits: {}, categories: { performance: { score: 0.93, auditRefs: [] } } } } }) : r.fulfill({ status: 500, json: {} })));
	await page.goto('/');
	await expect(page.locator('#testar form button')).toBeEnabled();
	await page.locator('#address').fill('x.pt');
	await page.locator('#address').press('Enter');
	await expect(page.locator('.score strong')).toHaveText('93');
	ok = false;
	await page.locator('#address').fill('y.pt');
	await page.locator('#address').press('Enter');
	await expect(page.locator('#testar [role=status]')).toContainText('não conseguiu');
	await expect(page.locator('.score strong')).not.toHaveText('93');
	await expect(page.locator('#testar')).toContainText('Este exemplo é inventado');
});

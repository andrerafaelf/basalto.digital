import { expect, test, type Page } from '@playwright/test';

const TITLES = ['Sites', 'Google', 'Redes sociais', 'Marca', 'Anúncios'];
const ready = (page: Page) => expect(page.locator('html')).toHaveClass(/sand/, { timeout: 8000 });
const settled = async (page: Page) => {
	await ready(page);
	await page.waitForTimeout(2800);
};
const toScene = (page: Page, i: number) =>
	page.evaluate((i) => {
		const s = document.querySelector<HTMLElement>('.story')!;
		scrollTo(0, ((s.offsetHeight - innerHeight) * i) / 5);
	}, i);
/** Services whose text can be seen. The others stay in the page for screen readers. */
const seen = (page: Page) => page.locator('article').evaluateAll((all) => all.filter((a) => getComputedStyle(a.querySelector('p')!).opacity === '1').length);
const centre = (page: Page) =>
	page.locator('.spark').evaluate((e) => {
		const r = e.getBoundingClientRect();
		return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
	});

test('the headline does not wait for the sand', async ({ page }) => {
	await page.route('**/sand/*', () => {});
	await page.goto('/');
	await expect(page.locator('h1 b').first()).toBeInViewport({ ratio: 0.99, timeout: 1500 });
});

test('each service has its scene', async ({ page }) => {
	await page.goto('/');
	await settled(page);
	for (const [i, title] of TITLES.entries()) {
		await toScene(page, i + 1);
		await expect(page.locator('article.on h3')).toHaveText(title);
		await expect.poll(() => seen(page)).toBe(1);
		await expect.poll(() => page.locator('article h3 b').evaluateAll((all) => all.filter((b) => getComputedStyle(b).opacity !== '0').length)).toBe(1);
		await expect(page.locator('main').getByRole('heading', { level: 3 })).toHaveCount(5);
	}
});

test('pointing at a town moves the grain there', async ({ page }) => {
	await page.goto('/');
	await settled(page);
	await expect(page.locator('.label')).toHaveText('Funchal');
	const before = await centre(page);
	for (let x = 0.2; x < 0.5; x += 0.02) await page.mouse.move(1280 * x, 470);
	await expect(page.locator('.label')).not.toHaveText('Funchal');
	await page.waitForTimeout(600);
	expect(Math.abs((await centre(page)).x - before.x)).toBeGreaterThan(60);
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
	test('tapping the map picks a town', async ({ page }) => {
		await page.goto('/');
		await settled(page);
		await page.touchscreen.tap(90, 455);
		await expect(page.locator('.label')).not.toHaveText('Funchal');
	});
});

test('a link into the page does not replay the opening', async ({ page }) => {
	await page.goto('/#testar');
	await ready(page);
	await expect(page.locator('#testar h2')).toBeInViewport();
	await toScene(page, 2);
	await expect(page.locator('article.on h3')).toHaveText('Google', { timeout: 500 });
	await page.waitForTimeout(500);
	expect((await centre(page)).w).toBeGreaterThan(60);
});

test('reloading in the middle returns to the same scene', async ({ page }) => {
	await page.goto('/');
	await ready(page);
	await toScene(page, 2);
	await page.waitForTimeout(300);
	await page.reload();
	await ready(page);
	await expect(page.locator('article.on h3')).toHaveText('Google', { timeout: 500 });
});

test('losing the graphics leaves a readable page', async ({ page }) => {
	await page.goto('/');
	await ready(page);
	await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
	await expect(page.locator('html')).toHaveClass(/flat/, { timeout: 2000 });
	await expect.poll(() => seen(page)).toBe(5);
});

test('without WebGL the plain page is shown', async ({ page }) => {
	await page.addInitScript(() => {
		HTMLCanvasElement.prototype.getContext = (() => null) as never;
	});
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/flat/);
	await expect.poll(() => seen(page)).toBe(5);
});

test('with reduced motion nothing moves by itself', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await ready(page);
	await page.waitForTimeout(500);
	const first = await page.screenshot();
	await page.waitForTimeout(1000);
	expect(Buffer.compare(first, await page.screenshot())).toBe(0);
});

test('preparing the sand never blocks the page', { tag: '@alone' }, async ({ page }) => {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
	await page.addInitScript(() => {
		const w = window as unknown as { tasks: [number, number][] };
		w.tasks = [];
		new PerformanceObserver((l) => l.getEntries().forEach((e) => w.tasks.push([e.startTime, Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
	});
	await page.goto('/');
	await ready(page);
	await page.waitForTimeout(1000);
	const slow = await page.evaluate(() => {
		const start = performance.getEntriesByName('sand')[0].startTime;
		return (window as unknown as { tasks: [number, number][] }).tasks.filter(([at, ms]) => at >= start && ms > 100);
	});
	expect(slow).toEqual([]);
});

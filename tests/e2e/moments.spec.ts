import { expect, test, type Page } from '@playwright/test';
import { PLACES, inPlace } from '../../src/lib/places.ts';

const rows = '#encontrar dl';
const show = (page: Page, sel: string, block: ScrollLogicalPosition = 'center') =>
	page.locator(sel).evaluate((e, block) => e.scrollIntoView({ block, behavior: 'instant' }), block);

test('the rows flip once by themselves', async ({ page }) => {
	await page.goto('/');
	await show(page, rows);
	await expect(page.getByRole('radio', { name: 'Hoje' })).toBeChecked();
	await expect(page.getByRole('radio', { name: 'Depois de nós' })).toBeChecked({ timeout: 4000 });
	await expect(page.getByText('Aberto até às 22h')).toBeInViewport();
	await page.getByRole('radio', { name: 'Hoje' }).click();
	await page.waitForTimeout(2000);
	await expect(page.getByRole('radio', { name: 'Hoje' })).toBeChecked();
});

test('the rows never flip by themselves once the visitor used the switch', async ({ page }) => {
	await page.goto('/');
	await show(page, rows);
	await page.getByRole('radio', { name: 'Hoje' }).click();
	await page.waitForTimeout(2500);
	await expect(page.getByRole('radio', { name: 'Hoje' })).toBeChecked();
});

test('the switch works with the arrow keys', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('radio', { name: 'Hoje' }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('radio', { name: 'Depois de nós' })).toBeChecked();
	await expect(page.getByRole('radio', { name: 'Depois de nós' })).toBeFocused();
});

test('choosing a place changes the headline and both contact links', async ({ page }) => {
	await page.goto('/');
	await page.locator('#place').selectOption('Calheta');
	await expect(page.locator('#contacto h2')).toHaveText('Tem um negócio na Calheta?');
	for (const link of ['wa.me', 'mailto:']) await expect(page.locator(`#contacto a[href*="${link}"]`)).toHaveAttribute('href', /na%20Calheta/);
});

test('the chosen place survives a change of language and a reload', async ({ page }) => {
	await page.goto('/');
	await page.locator('#place').selectOption('Porto Santo');
	await page.locator('header a[hreflang]').click();
	await expect(page.locator('#contacto h2')).toHaveText('Got a business on Porto Santo?');
	await page.reload();
	await expect(page.locator('#contacto h2')).toHaveText('Got a business on Porto Santo?');
});

test('the page works when storage is blocked', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } }));
	await page.goto('/');
	await page.locator('#place').selectOption('Calheta');
	await expect(page.locator('#contacto h2')).toHaveText('Tem um negócio na Calheta?');
	expect(errors).toEqual([]);
});

for (const width of [320, 1440]) {
	for (const [lang, path] of [['pt', '/'], ['en', '/en/']] as const) {
		test(`every place name fits the last screen, ${lang} at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const title = page.locator('#contacto h2');
			for (const p of PLACES) {
				await page.locator('#place').selectOption(p.name);
				await expect(title).toContainText(inPlace(p, lang));
				const r = await title.evaluate((h) => {
					const range = document.createRange();
					range.selectNodeContents(h);
					const b = range.getBoundingClientRect();
					const talk = document.querySelector('.talk')!.getBoundingClientRect();
					return { left: b.left >= 0, right: b.right <= innerWidth, tall: talk.bottom - h.getBoundingClientRect().top < innerHeight, lines: h.querySelector('.last')!.getClientRects().length };
				});
				expect(r, p.name).toEqual({ left: true, right: true, tall: true, lines: 1 });
			}
		});
	}

}

for (const [width, scale] of [[320, 1], [375, 2], [390, 3], [412, 2.625], [1440, 1], [1440, 2]]) {
	test(`the grain covers the dot of the question mark at ${width} px, ${scale}x`, async ({ browser, baseURL }) => {
		const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: scale, baseURL });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(300);
		await show(page, '#contacto', 'start');
		await page.waitForTimeout(900);
		const clip = await page.locator('#contacto .last').evaluate((e) => {
			const r = e.getBoundingClientRect(), em = parseFloat(getComputedStyle(e).fontSize);
			return { x: r.right - em * 0.5, y: r.bottom - em * 0.36, width: em * 0.5, height: em * 0.36 };
		});
		const png = (await page.screenshot({ clip })).toString('base64');
		const seen = await page.evaluate(async (png) => {
			const i = new Image();
			i.src = `data:image/png;base64,${png}`;
			await i.decode();
			const c = document.createElement('canvas');
			c.width = i.width;
			c.height = i.height;
			const x = c.getContext('2d')!;
			x.drawImage(i, 0, 0);
			const d = x.getImageData(0, 0, c.width, c.height).data;
			let dark = 0, orange = 0;
			for (let k = 0; k < d.length; k += 4) {
				if (d[k] < 110) dark++;
				if (d[k] > 240 && d[k + 2] < 60) orange++;
			}
			return { dark, orange };
		}, png);
		expect(seen.orange).toBeGreaterThan(10);
		expect(seen.dark).toBeLessThanOrEqual(2 * scale);
		await page.close();
	});}

test('the page ends in orange', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('#contacto')).toHaveClass(/pinned/);
	await page.locator('#contacto').evaluate((e) => scrollTo(0, e.getBoundingClientRect().bottom + scrollY - innerHeight));
	await page.waitForTimeout(500);
	const png = await page.screenshot({ clip: { x: 1200, y: 20, width: 40, height: 40 } });
	const colour = await page.evaluate(async (png) => {
		const i = new Image();
		i.src = `data:image/png;base64,${png}`;
		await i.decode();
		const x = document.createElement('canvas').getContext('2d')!;
		x.drawImage(i, 0, 0);
		return [...x.getImageData(20, 20, 1, 1).data];
	}, png.toString('base64'));
	expect(colour).toEqual([255, 82, 0, 255]);
});

test('a place chosen before the page has finished loading still counts', async ({ page }) => {
	let release = () => {};
	const held = new Promise<void>((done) => (release = done));
	await page.route('**/*.js', async (r) => {
		await held;
		await r.continue();
	});
	await page.goto('/', { waitUntil: 'commit' });
	await page.locator('#place').selectOption('Calheta');
	release();
	await expect(page.locator('#contacto h2')).toHaveText('Tem um negócio na Calheta?');
	await expect(page.locator('#place')).toHaveValue('Calheta');
});

test('a place chosen before the scripts arrive survives a change of language', async ({ page }) => {
	let first = true;
	await page.route('**/*.js', (r) => (first ? r.abort() : r.continue()));
	await page.goto('/');
	await page.locator('#place').selectOption('Porto Santo');
	first = false;
	await page.locator('header a[hreflang]').click();
	await expect(page.locator('#contacto h2')).toHaveText('Got a business on Porto Santo?');
});

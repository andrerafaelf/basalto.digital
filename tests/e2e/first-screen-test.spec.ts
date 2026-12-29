import { expect, test, type Page } from '@playwright/test';

const GOOGLE = 'https://www.googleapis.com/**';
const report = { lighthouseResult: { audits: {}, categories: { performance: { score: 0.7 } } } };
let asked: string[];
test.beforeEach(async ({ page }) => {
	asked = [];
	await page.route(GOOGLE, async (r) => {
		asked.push(new URL(r.request().url()).searchParams.get('url')!);
		await new Promise((done) => setTimeout(done, 900));
		await r.fulfill({ json: report });
	});
});
const open = async (page: Page, path: string) => {
	await page.goto(path);
	await expect(page.locator('html')).toHaveClass(/sand|flat/, { timeout: 8000 });
	await expect(page.locator('.try button')).toBeEnabled();
};

for (const [path, done] of [['/', 'Teste terminado: x.pt'], ['/en/', 'Test finished: x.pt']] as const) {
	for (const [width, height] of [[390, 664], [1440, 900]]) {
		test(`${path} at ${width}: a site can be tested from the first screen`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await open(page, path);
			await expect(page.locator('.try button')).toBeInViewport({ ratio: 1 });
			await page.locator('#site').fill('x.pt');
			await page.locator('.try button').click();
			await expect(page.locator('#testar .stage')).toHaveText(done);
			await expect(page.locator('#testar .score')).toBeInViewport({ ratio: 1 });
			await expect(page.locator('#testar .verdict')).toBeInViewport({ ratio: 1 });
			await expect(page.locator('#address')).toHaveValue('x.pt');
			expect(asked).toEqual(['https://x.pt/']);
		});
	}
}

test('a wrong address is explained where it was typed', async ({ page }) => {
	await open(page, '/');
	const note = page.locator('.try [role=status]');
	await expect(note).toHaveText('O endereço é enviado ao Google.');
	await page.locator('#site').fill('abc');
	await page.locator('#site').press('Enter');
	await expect(note).toHaveText('Escreva um endereço, por exemplo oseunegocio.pt.');
	await expect(note).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#site')).toBeFocused();
	await expect(page.locator('#site')).toHaveAttribute('aria-invalid', 'true');
	expect(await page.evaluate(() => scrollY)).toBe(0);
	expect(asked).toEqual([]);
});

test('when Google fails, the explanation comes into view', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 664 });
	await page.route(GOOGLE, async (r) => { await new Promise((done) => setTimeout(done, 1200)); await r.fulfill({ status: 500, json: {} }); });
	await open(page, '/');
	await page.locator('#site').fill('x.pt');
	await page.locator('#site').press('Enter');
	await expect(page.locator('#testar [role=status]')).toContainText('não conseguiu');
	await expect(page.locator('#testar [role=status]')).toBeInViewport({ ratio: 1 });
});

test('the field stays while a phone keyboard moves the page', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 664 });
	await open(page, '/');
	await page.locator('#site').focus();
	await page.evaluate(() => scrollTo(0, 300));
	await page.waitForTimeout(300);
	await expect(page.locator('#site')).toBeFocused();
	expect(await page.locator('.open').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
	// scrolling on leaves it behind
	await page.evaluate(() => scrollTo(0, innerHeight * 1.5));
	await expect(page.locator('.open')).toBeHidden();
});

for (const [width, height] of [[320, 460], [320, 568], [375, 664], [390, 760], [667, 331], [844, 390], [768, 1024], [1024, 700], [1366, 650], [1920, 1080]]) {
	for (const path of ['/', '/en/']) {
		test(`${path} at ${width} x ${height}: the field fits the first screen and leaves Funchal in sight`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.setViewportSize({ width, height });
			await open(page, path);
			const m = await page.evaluate(() => {
				const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
				const grain = box('.spark');
				const covered = ['.lead', '.try label', '.bar', '.try p'].filter((s) => { const b = box(s); return b.width > 1 && grain.left < b.right && grain.right > b.left && grain.top < b.bottom && grain.bottom > b.top; });
				return { bottom: box('.under').bottom, field: box('#site').width, button: box('.try button').height, right: box('.bar').right, input: box('#site').height, covered };
			});
			expect(m.bottom).toBeLessThanOrEqual(height);
			expect(m.right).toBeLessThanOrEqual(width - 12);
			expect(m.field).toBeGreaterThan(110);
			expect(Math.min(m.button, m.input)).toBeGreaterThanOrEqual(44);
			if (await page.evaluate(() => document.documentElement.classList.contains('sand'))) expect(m.covered).toEqual([]);
		});
	}
}

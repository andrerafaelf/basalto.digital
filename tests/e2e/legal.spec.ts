import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const PRIVACY = {
	'/privacidade/': { other: '/en/privacy/', home: '/', title: 'Privacidade', covers: [/Google/, /OVHcloud/, /WhatsApp ou email/, /registo técnico/, /apaga/, /cnpd\.pt/], draft: 'Rascunho', services: ['/sites/', '/google/'] },
	'/en/privacy/': { other: '/privacidade/', home: '/en/', title: 'Privacy', covers: [/Google/, /OVHcloud/, /WhatsApp or email/, /technical log/, /delete/, /cnpd\.pt/], draft: 'Draft', services: ['/en/websites/', '/en/google/'] }
};
const PAGES = ['/', '/en/', '/sites/', '/en/websites/', '/google/', '/en/google/', '/privacidade/', '/en/privacy/'];

for (const [path, p] of Object.entries(PRIVACY)) {
	test.describe(path, () => {
		test.use({ javaScriptEnabled: false });
		test('explains everything, also without JavaScript', async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('h1')).toHaveText(p.title);
			for (const text of p.covers) await expect(page.locator('main')).toContainText(text);
			await expect(page.locator('main')).toContainText(p.draft);
			await expect(page.locator('main a[href^="mailto:"]')).toBeVisible();
			await expect(page.locator('header a[hreflang]')).toHaveAttribute('href', p.other);
			await expect(page.locator('header').getByRole('link', { name: /Falar|Talk/ })).toHaveAttribute('href', `${p.home}#contacto`);
		});
		test('details not supplied yet are left out', async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('body')).not.toContainText(/null|undefined|NIF/);
		});
		test('the complaints book is one tap away', async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('footer a', { hasText: 'Livro de Reclamações' })).toHaveAttribute('href', /^https:\/\/www\.livroreclamacoes\.pt\//);
		});
	});
	for (const width of [320, 1440]) {
		test(`${path} fits ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
		});
	}
}

test.describe('the footer', () => {
	for (const path of PAGES) {
		test(`leads on from ${path}`, async ({ page }) => {
			await page.goto(path);
			const p = PRIVACY[path.startsWith('/en/') ? '/en/privacy/' : '/privacidade/'];
			const footer = page.locator('footer');
			const privacy = path.startsWith('/en/') ? '/en/privacy/' : '/privacidade/';
			for (const href of [...p.services, privacy]) await expect(footer.locator(`a[href="${href}"]`)).toBeVisible();
			await expect(footer.locator('a[href*="wa.me"]')).toBeVisible();
			await expect(footer.locator('a[href^="mailto:"]')).toBeVisible();
			for (const link of await footer.locator('nav a').all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		});
	}
});

test.describe('page not found', () => {
	const file = 'build/404.html';
	test('is the file the host serves, and has no address of its own', () => {
		expect(existsSync(file)).toBe(true);
		expect(existsSync('build/nao-encontrada')).toBe(false);
		expect(readFileSync(file, 'utf8')).toMatch(/<meta name="robots" content="noindex"/);
	});
	for (const width of [320, 1440]) {
		test(`helps in both languages at any address, ${width} px`, async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (e) => errors.push(e.message));
			await page.route('**/en/nada/mesmo', (r) => r.fulfill({ status: 404, contentType: 'text/html', body: readFileSync(file, 'utf8') }));
			await page.setViewportSize({ width, height: 700 });
			await page.goto('/en/nada/mesmo');
			await expect(page.locator('h1')).toContainText('Esta página não existe');
			await expect(page.locator('[lang=en]').first()).toContainText('This page doesn’t exist');
			await expect(page.locator('main a[href="/"]')).toBeInViewport();
			await expect(page.locator('main a[href="/en/"]')).toBeInViewport();
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
			expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Archivo');
			expect(errors).toEqual([]);
		});
	}
});

test('no page sets a cookie', async ({ page, context }) => {
	const set: string[] = [];
	page.on('response', async (r) => {
		if ((await r.allHeaders().catch(() => ({}) as Record<string, string>))['set-cookie']) set.push(r.url());
	});
	for (const path of PAGES) {
		await page.goto(path);
		await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
	}
	expect(await page.evaluate(() => document.cookie)).toBe('');
	const own = (await context.cookies()).filter((c) => c.domain.includes('localhost'));
	expect(own).toEqual([]);
	expect(set.filter((u) => u.includes('localhost'))).toEqual([]);
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/en/', '/sites/', '/en/websites/', '/google/', '/en/google/', '/privacidade/', '/en/privacy/', '/404.html'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of PAGES) {
	test(`${path} has no accessibility faults`, async ({ page }) => {
		test.slow();
		await page.goto(path);
		await expect(page.locator('html')).toHaveClass(path === '/404.html' ? /^$/ : /sand|flat|started/);
		const found: string[] = [];
		const check = async (where: string) => {
			await page.waitForTimeout(900);
			const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
			found.push(...violations.flatMap((v) => v.nodes.map((n) => `${where}: ${v.id} ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`)));
		};
		await check('top');
		if (path !== '/404.html') {
			await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
			await check('end');
		}
		expect(found).toEqual([]);
	});

	for (const width of [320, 1280]) {
		test(`${path}: everything can be touched at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			const small = await page.locator('a, button, select, input').evaluateAll((all) =>
				all
					// links inside a sentence are exempt, and so is the skip link until it is focused
					.filter((e) => !e.closest('p') && !e.matches('.skip') && getComputedStyle(e).visibility !== 'hidden')
					.map((e) => [e, e.getBoundingClientRect()] as const)
					.filter(([, r]) => r.width > 0 && (r.height < 43.9 || r.width < 43.9))
					.map(([e, r]) => `${e.textContent!.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`)
			);
			expect(small).toEqual([]);
		});
	}

	test(`${path} works from the keyboard`, async ({ page, browserName }) => {
		test.skip(browserName === 'webkit', 'WebKit for Windows never tabs to links');
		test.slow();
		await page.goto(path);
		await page.waitForTimeout(1500);
		const goal = await page.locator('a[href], button, select, input').evaluateAll((all) => all.filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && (e as HTMLElement).tabIndex >= 0).length);
		const seen = new Set<string>();
		for (let i = 0; i < goal; i++) {
			await page.keyboard.press('Tab');
			await page.waitForTimeout(60);
			const at = await page.evaluate(() => {
				const e = document.activeElement as HTMLElement;
				const r = e.getBoundingClientRect();
				// the field on the first screen shares one frame with its button, and the frame carries the ring
				const ring = [e, e.closest('.bar')].some((x) => { const s = x && getComputedStyle(x); return s && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
				return { id: [...document.querySelectorAll('*')].indexOf(e) + e.textContent!.trim().slice(0, 30), body: e === document.body, shown: r.bottom > 0 && r.top < innerHeight, ring };
			});
			expect(at, `stop ${i + 1}`).toMatchObject({ body: false, shown: true, ring: true });
			seen.add(at.id);
		}
		expect(seen.size).toBe(goal);
	});
}

test('nothing is loaded from other sites, and no rule is broken', async ({ page }) => {
	test.slow();
	const outside: string[] = [], faults: string[] = [];
	page.on('request', (r) => {
		if (!r.url().startsWith('http://localhost:4173') && !/^(data|blob):/.test(r.url())) outside.push(r.url());
	});
	page.on('console', (m) => m.type() === 'error' && !m.location().url.endsWith('/404.html') && faults.push(m.text()));
	page.on('pageerror', (e) => faults.push(e.message));
	for (const path of PAGES) {
		await page.goto(path);
		await page.waitForTimeout(900);
		await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
		await page.evaluate(() => document.querySelector('#porque')?.scrollIntoView());
		await page.waitForTimeout(500);
	}
	expect(outside).toEqual([]);
	expect(faults).toEqual([]);
});

test('pages carry a content security policy', async ({ page }) => {
	for (const path of PAGES) {
		await page.goto(path);
		const policy = await page.locator('meta[http-equiv="content-security-policy" i]').getAttribute('content');
		expect(policy).toContain("default-src 'none'");
		expect(policy).toMatch(path === '/404.html' ? /script-src 'self'/ : /script-src 'self' [^;]*'sha256-/);
		expect(policy!.replace("style-src-attr 'unsafe-inline'", '')).not.toMatch(/unsafe/);
	}
});

test('the photo is shown', async ({ page }) => {
	await page.goto('/');
	const photo = page.locator('#porque img');
	await photo.scrollIntoViewIfNeeded();
	await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(700);
});

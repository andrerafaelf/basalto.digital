import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });
for (const [path, lang] of [['/', 'pt-PT'], ['/en/', 'en']]) {
	test(`${path} declares its language`, async ({ page }) => {
		await page.goto(path);
		await expect(page.locator('html')).toHaveAttribute('lang', lang);
	});
}

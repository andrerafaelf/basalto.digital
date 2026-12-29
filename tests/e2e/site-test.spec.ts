import { expect, test, type Page } from '@playwright/test';

const GOOGLE = 'https://www.googleapis.com/**';
const report = (score: number, check = 'image-delivery-insight') => ({
	lighthouseResult: { audits: { [check]: { title: '<img src=x onerror=alert(1)>', score: 0 } }, categories: { performance: { score } } }
});
const ask = async (page: Page, address: string) => {
	await expect(page.locator('#testar form button')).toBeEnabled();
	await page.locator('#address').fill(address);
	await page.locator('#address').press('Enter');
};
const status = (page: Page) => page.locator('#testar [role=status]');

test('shows the score, the fixes and the address', async ({ page }) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: report(0.72) }));
	await page.goto('/');
	await ask(page, 'pastelaria-são.pt');
	await expect(status(page)).toHaveText('pastelaria-são.pt: 72 em 100 em velocidade no telemóvel.');
	await expect(page.locator('.score strong')).toHaveText('72');
	await expect(page.locator('#testar li')).toHaveText(['As fotografias são demasiado pesadas']);
	await expect(page.locator('#testar li img')).toHaveCount(0);
	await expect(page.locator('#testar')).not.toContainText('inventado');
});

test('nothing wrong is said in words', async ({ page }) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: { lighthouseResult: { audits: {}, categories: { performance: { score: 1, auditRefs: [] } } } } }));
	await page.goto('/en/');
	await ask(page, 'x.pt');
	await expect(page.locator('#testar li')).toHaveText(['Nothing urgent']);
});

test('a wrong address is explained before anything is sent', async ({ page }) => {
	let sent = 0;
	await page.route(GOOGLE, (r) => (sent++, r.abort()));
	await page.goto('/');
	await ask(page, 'abc');
	await expect(status(page)).toHaveText('Escreva um endereço, por exemplo oseunegocio.pt.');
	await expect(page.locator('#address')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#address')).toBeFocused();
	expect(sent).toBe(0);
});

for (const [code, path, message] of [
	[429, '/', 'O Google já não aceita mais testes hoje. Fale connosco e testamos nós.'],
	[500, '/en/', 'Google couldn’t open that address. Check it and try again.']
] as const) {
	test(`status ${code} is explained and WhatsApp is offered`, async ({ page }) => {
		await page.route(GOOGLE, (r) => r.fulfill({ status: code, json: {} }));
		await page.goto(path);
		await ask(page, 'x.pt');
		await expect(status(page)).toHaveText(message);
		await expect(page.locator('#testar a[href*="wa.me"]')).toBeVisible();
		await expect(page.locator('#testar form button')).toBeEnabled();
	});
}

test('only the last address answers', async ({ page }) => {
	await page.route(GOOGLE, async (r) => {
		const slow = r.request().url().includes('devagar');
		await new Promise((done) => setTimeout(done, slow ? 1200 : 200));
		await r.fulfill({ json: report(slow ? 0.1 : 0.9, slow ? 'cache-insight' : 'image-delivery-insight') }).catch(() => {});
	});
	await page.goto('/');
	await ask(page, 'devagar.pt');
	await expect(status(page)).toHaveText('O Google está a abrir o site. Pode demorar meio minuto.');
	await ask(page, 'depressa.pt');
	await expect(status(page)).toContainText('depressa.pt: 90');
	await page.waitForTimeout(1500);
	await expect(status(page)).toContainText('depressa.pt: 90');
	await expect(page.locator('#testar li')).toHaveText(['As fotografias são demasiado pesadas']);
});

test('an address sent before the page has finished loading is not lost', async ({ page }) => {
	let release = () => {};
	const held = new Promise<void>((done) => (release = done));
	await page.route('**/*.js', async (r) => {
		await held;
		await r.continue();
	});
	await page.goto('/', { waitUntil: 'commit' });
	await page.locator('#address').fill('x.pt');
	await page.locator('#address').press('Enter');
	await page.waitForTimeout(300);
	release();
	await expect(page.locator('#testar form button')).toBeEnabled();
	await expect(page.locator('#address')).toHaveValue('x.pt');
	expect(new URL(page.url()).search).toBe('');
});

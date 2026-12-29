import { expect, test, type Page } from '@playwright/test';

const GOOGLE = 'https://www.googleapis.com/**';
const report = (score: number, check = 'image-delivery-insight') => ({
	lighthouseResult: { audits: { [check]: { title: '<img src=x onerror=alert(1)>', score: 0 } }, categories: { performance: { score } } }
});
const ask = async (page: Page, address: string) => {
	// the page above changes height if the sand can't be drawn, so wait until that is settled
	await expect(page.locator('html')).toHaveClass(/sand|flat/, { timeout: 8000 });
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
	await expect(page.locator('#testar li b')).toHaveText(['As fotografias são demasiado pesadas']);
	await expect(page.locator('#testar li img')).toHaveCount(0);
});

test('nothing wrong is said in words', async ({ page }) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: { lighthouseResult: { audits: {}, categories: { performance: { score: 1, auditRefs: [] } } } } }));
	await page.goto('/en/');
	await ask(page, 'x.pt');
	await expect(page.locator('#testar li b')).toHaveText(['Nothing urgent']);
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
		await expect(page.locator('#testar form a[href*="wa.me"]')).toBeVisible();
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
	await expect(page.locator('#testar li b')).toHaveText(['As fotografias são demasiado pesadas']);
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

test('every stage looks different: example, testing, result', async ({ page }) => {
	let answer: () => void = () => {};
	const wait = new Promise<void>((r) => (answer = r));
	await page.route(GOOGLE, async (r) => { await wait; await r.fulfill({ json: report(0.93) }); });
	await page.goto('/');
	const stage = page.locator('#testar .stage'), button = page.locator('#testar form button'), number = page.locator('.score strong');
	await expect(stage).toHaveText('Exemplo');
	await expect(button).toHaveText('Testar');
	await ask(page, 'https://x.pt/');
	await expect(stage).toHaveText('A testar x.pt');
	await expect(button).toHaveText('A testar…');
	await expect(number).toHaveText(/^[1-9]\d* s$/);
	await expect(page.locator('#testar ul')).toBeHidden();
	await expect(page.locator('#testar .verdict')).toHaveText('O Google está a abrir o site');
	await expect(page.locator('#testar .scale')).toBeHidden();
	await expect(page.locator('#testar .next')).toBeHidden();
	answer();
	await expect(stage).toHaveText('Teste terminado: x.pt');
	await expect(number).toHaveText('93');
	await expect(button).toHaveText('Testar');
	await expect(page.locator('#testar ul')).toBeVisible();
	await page.waitForTimeout(1500);
	await expect(number).toHaveText('93');
});
test('pressing twice does not start the same test again', async ({ page }) => {
	let asked = 0, answer: () => void = () => {};
	const wait = new Promise<void>((r) => (answer = r));
	await page.route(GOOGLE, async (r) => { asked++; await wait; await r.fulfill({ json: report(0.4) }).catch(() => {}); });
	await page.goto('/en/');
	await ask(page, 'x.pt');
	await page.locator('#testar form button').click();
	await page.waitForTimeout(300);
	expect(asked).toBe(1);
	answer();
	await expect(page.locator('#testar .stage')).toHaveText('Test finished: x.pt');
	expect(asked).toBe(1);
});
test('on a phone the ring comes into view, and an error brings the message back', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 664 });
	let code = 200;
	await page.route(GOOGLE, async (r) => { await new Promise((d) => setTimeout(d, 1500)); await r.fulfill({ status: code, json: report(0.7) }); });
	await page.goto('/');
	await ask(page, 'x.pt');
	await expect(page.locator('#testar .stage')).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#testar .score')).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#testar .stage')).toHaveText('Teste terminado: x.pt');
	await expect(page.locator('#testar .verdict')).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#testar .scale')).toBeInViewport({ ratio: 1 });
	code = 500;
	await ask(page, 'x.pt');
	await expect(page.locator('#testar .stage')).toHaveText('Exemplo');
	await expect(page.locator('#testar [role=status]')).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#testar form a')).toBeInViewport({ ratio: 1 });
	await expect(page.locator('#testar form button')).toHaveText('Testar');
});
test('the page does not jump when a test starts', async ({ page }) => {
	await page.route(GOOGLE, async (r) => { await new Promise((d) => setTimeout(d, 900)); await r.fulfill({ json: report(0.7) }); });
	await page.goto('/');
	const tall = () => page.locator('#testar').evaluate((e) => (e as HTMLElement).offsetHeight);
	const before = await tall();
	await ask(page, 'x.pt');
	await expect(page.locator('#testar .stage')).toHaveText('A testar x.pt');
	expect(Math.abs((await tall()) - before)).toBeLessThan(5);
	const ring = () => page.locator('#testar .score').evaluate((e) => (e as HTMLElement).offsetTop);
	const at = await ring();
	await expect(page.locator('#testar .stage')).toContainText('Teste terminado');
	expect(Math.abs((await ring()) - at)).toBeLessThan(5);
});
for (const [score, verdict, band] of [[0.49, 'Abre devagar no telemóvel', 'Lento'], [0.5, 'Podia abrir mais depressa no telemóvel', 'Médio'], [0.9, 'Abre depressa no telemóvel', 'Rápido']] as const) {
	test(`${score * 100} is explained in words and on the scale`, async ({ page }) => {
		await page.route(GOOGLE, (r) => r.fulfill({ json: report(score, 'render-blocking-insight') }));
		await page.goto('/');
		await ask(page, 'x.pt');
		await expect(page.locator('#testar .verdict')).toHaveText(verdict);
		await expect(page.locator('#testar .scale [aria-current]')).toHaveCount(1);
		await expect(page.locator('#testar .scale [aria-current]')).toContainText(band);
		await expect(page.locator('#testar li b')).toHaveText(['O início aparece mais tarde do que podia']);
		await expect(page.locator('#testar li span')).toHaveText(['O telemóvel tem de descarregar outros ficheiros antes de mostrar a página.']);
		await expect(page.locator('#testar .todo')).toHaveText(score < 0.9 ? 'O que corrigir primeiro' : 'Para ficar ainda melhor');
	});
}
test('a fast site hidden from Google is not told it only needs polish', async ({ page }) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: report(1, 'is-crawlable') }));
	await page.goto('/');
	await ask(page, 'x.pt');
	await expect(page.locator('#testar .todo')).toHaveText('O que corrigir primeiro');
});
test('the result says what to do next', async ({ page }) => {
	await page.route(GOOGLE, (r) => r.fulfill({ json: report(0.72) }));
	await page.goto('/');
	await expect(page.locator('#testar .next')).toBeHidden();
	await ask(page, 'x.pt');
	const link = page.locator('#testar .next a');
	await expect(link).toBeVisible();
	expect(new URL((await link.getAttribute('href'))!).searchParams.get('text')).toBe('Olá, testei o site x.pt e teve 72 em 100. Podem ajudar?');
	await page.locator('#testar .again').click();
	await expect(page.locator('#address')).toBeFocused();
	await expect(page.locator('#address')).toHaveValue('');
	await expect(page.locator('#address')).toBeInViewport({ ratio: 1 });
});

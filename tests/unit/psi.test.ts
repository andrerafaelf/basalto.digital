import { domainToASCII } from 'node:url';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { content } from '#lib/content/index.ts';
import { FIXES, parseAddress, testSite } from '#lib/psi.ts';

describe('addresses', () => {
	test.each([
		['oseunegocio.pt', 'https://oseunegocio.pt/'],
		[' www.x.pt/menu ', 'https://www.x.pt/menu'],
		['http://x.pt', 'http://x.pt/'],
		['HTTPS://X.PT/?a=1#b', 'https://x.pt/'],
		['pastelaria-são.pt', `https://${domainToASCII('pastelaria-são.pt')}/`]
	])('accepts %j', (input, url) => expect(parseAddress(input)?.href).toBe(url));
	test.each(['abc', '', '  ', 'ola@x.pt', 'localhost', 'localhost:3000', '192.168.1.1', 'http://[::1]/', 'ftp://x.pt', 'javascript:alert(1)', 'o meu site.pt', 'x.', '.pt'])(
		'refuses %j',
		(input) => expect(parseAddress(input)).toBeNull()
	);
});

const url = new URL('https://x.pt/menu');
type Audit = { title: string; score: number | null; metricSavings?: Record<string, number>; numericValue?: number; details?: { overallSavingsBytes?: number; items?: unknown[] } };
const audit = (score: number | null, metricSavings?: Record<string, number>): Audit => ({ title: 'Total Blocking Time', score, metricSavings });
const report = (performance: number, audits: Record<string, Audit>) => ({
	lighthouseResult: { audits, categories: { performance: { score: performance, auditRefs: Object.keys(audits).map((id) => ({ id, weight: id.includes('-') ? 0 : 25 })) } } }
});
const answer = (status: number, body: unknown = {}) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
const run = (fake: typeof fetch, key: string | undefined = 'k', signal = new AbortController().signal) => testSite(url, 'pt', signal, { fetch: fake, key });

test('names the problems in our own words, the one that costs most first', async () => {
	const body = report(0.41, {
		'total-blocking-time': audit(0.1), 'largest-contentful-paint': audit(0), 'cumulative-layout-shift': audit(0.2),
		'cache-insight': audit(0.5, { LCP: 100, FCP: 0 }), 'image-delivery-insight': audit(0, { LCP: 2400 }), 'render-blocking-insight': audit(0, { FCP: 900, LCP: 900 }),
		'unused-javascript': audit(0, { LCP: 1500 }), 'third-parties-insight': audit(null), 'color-contrast': audit(0), 'uses-http2': audit(0)
	});
	expect(await run(answer(200, body))).toMatchObject({ ok: true, score: 41, fixes: [{ id: 'images' }, { id: 'script' }, { id: 'blocking', amount: 900 }] });
});
test('a site hidden from Google comes first', async () => {
	const result = await run(answer(200, report(0.5, { 'image-delivery-insight': audit(0, { LCP: 9000 }), 'is-crawlable': audit(0) })));
	expect(result).toMatchObject({ fixes: [{ id: 'hidden' }, { id: 'images' }] });
});
test('a slow site is never told nothing is wrong', async () => {
	expect(await run(answer(200, report(0.6, { 'largest-contentful-paint': audit(0.2) })))).toEqual({ ok: true, score: 60, fixes: [{ id: 'slow' }] });
});
test('nothing wrong gives an empty list', async () => {
	expect(await run(answer(200, report(1, { 'image-delivery-insight': audit(1), 'cache-insight': audit(null) })))).toEqual({ ok: true, score: 100, fixes: [] });
});
test('gives the figures Google measured on the site itself', async () => {
	const body = report(0.58, {
		'largest-contentful-paint': { ...audit(0), numericValue: 20_198 }, 'unused-javascript': { ...audit(0, { LCP: 3650 }), details: { overallSavingsBytes: 753_466 } },
		'color-contrast': { ...audit(0), details: { items: Array(19).fill({}) } }, 'meta-description': audit(0)
	});
	expect(await run(answer(200, body))).toEqual({ ok: true, score: 58, wait: 20_198, fixes: [{ id: 'script', amount: 753_466 }, { id: 'contrast', amount: 19 }, { id: 'description' }] });
});
test('a page that jumps is noticed even when Google gives it no saving', async () => {
	const body = report(0.39, { 'cumulative-layout-shift': { ...audit(0.3), numericValue: 0.364 }, 'cls-culprits-insight': audit(0, { CLS: 0 }), 'color-contrast': audit(0) });
	expect(await run(answer(200, body))).toMatchObject({ fixes: [{ id: 'jumps' }, { id: 'contrast' }] });
});
test('heavy photos count even when Google gives no time', async () => {
	const body = report(0.6, { 'image-delivery-insight': { ...audit(0.5, { LCP: 0, FCP: 0 }), numericValue: 2_295_914 }, 'color-contrast': audit(0) });
	expect(await run(answer(200, body))).toMatchObject({ fixes: [{ id: 'images', amount: 2_295_914 }, { id: 'contrast' }] });
});
test('figures read well in both languages', () => {
	const { pt, en } = content;
	expect(pt.test.facts.script(753_466)).toBe('cerca de 736 KB de código que não usa');
	expect(pt.test.facts.images(2_295_914)).toBe('cerca de 2,2 MB a mais');
	expect(pt.test.facts.contrast(1)).toBe('1 texto');
	expect(pt.test.time(20_198)).toContain('cerca de 20 segundos');
	expect(pt.test.time(1000)).toContain('cerca de 1 segundo a');
	expect(en.test.time(3450)).toContain('about 3.5 seconds');
	expect(en.test.facts.names(2)).toBe('2 buttons, links or fields');
});
test('every problem we can name has a sentence in both languages', () => {
	for (const lang of ['pt', 'en'] as const) for (const id of FIXES) expect(content[lang].test.fixes[id], id).toBeTruthy();
});
test('a refused key is not blamed on the address', async () => {
	expect(await run(answer(403, { error: { message: 'Requests from referer are blocked.' } }))).toEqual({ ok: false, reason: 'no-key' });
	expect(await run(answer(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }))).toEqual({ ok: false, reason: 'no-key' });
	expect(await run(answer(400, { error: { message: 'Lighthouse returned error: FAILED_DOCUMENT_REQUEST' } }))).toEqual({ ok: false, reason: 'unreachable' });
});

test('asks Google for a phone test, in the visitor’s language', async () => {
	const fake = answer(200, report(1, {}));
	await run(fake);
	const asked = new URL(String(fake.mock.calls[0][0]));
	expect(asked.origin).toBe('https://www.googleapis.com');
	expect(asked.searchParams.get('url')).toBe('https://x.pt/menu');
	expect(asked.searchParams.get('strategy')).toBe('mobile');
	expect(asked.searchParams.get('locale')).toBe('pt-PT');
	expect(asked.searchParams.getAll('category')).toEqual(['PERFORMANCE', 'ACCESSIBILITY', 'SEO']);
	expect(asked.searchParams.get('key')).toBe('k');
});

test.each([[429, 'limit'], [500, 'unreachable'], [400, 'unreachable']])('status %i means %s', async (status, reason) => {
	expect(await run(answer(status))).toEqual({ ok: false, reason });
});

test('no connection, or an answer without a score, means unreachable', async () => {
	expect(await run(async () => { throw new TypeError('offline'); })).toEqual({ ok: false, reason: 'unreachable' });
	expect(await run(answer(200, {}))).toEqual({ ok: false, reason: 'unreachable' });
});

test('without a key nothing is sent', async () => {
	const fake = answer(200);
	expect(await testSite(url, 'pt', new AbortController().signal, { fetch: fake, key: '' })).toEqual({ ok: false, reason: 'no-key' });
	expect(fake).not.toHaveBeenCalled();
});

describe('waiting', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());
	const never: typeof fetch = (_, init) => new Promise((_, reject) => init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)));
	test('gives up after a minute', async () => {
		const result = run(never);
		await vi.advanceTimersByTimeAsync(60_000);
		expect(await result).toEqual({ ok: false, reason: 'timeout' });
	});
	test('a cancelled test never answers', async () => {
		const stop = new AbortController();
		const result = run(never, 'k', stop.signal);
		stop.abort();
		await expect(result).rejects.toThrow();
	});
});

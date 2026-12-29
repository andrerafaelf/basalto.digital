import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PLACES, findPlace, inPlace } from '#lib/places.ts';
import { emailLink, whatsappLink } from '#lib/site.ts';
import { content } from '#lib/content/index.ts';
import { privacy } from '#lib/content/privacy.ts';
import { service } from '#lib/content/service.ts';

const place = (name: string) => findPlace(name)!;
function texts(value: unknown, path = ''): [string, string][] {
	if (typeof value === 'string') return [[path, value]];
	if (typeof value === 'function') return PLACES.map((p) => [`${path}(${p.name})`, value(p) as string]);
	return Object.entries(value as object).flatMap(([k, v]) => texts(v, `${path}.${k}`));
}

describe('places', () => {
	test('27 places, each once', () => {
		expect(PLACES).toHaveLength(27);
		expect(new Set(PLACES.map((p) => p.name)).size).toBe(27);
	});
	test('each place takes its own preposition', () => {
		expect(['Porto Santo', 'Calheta', 'Funchal', 'Câmara de Lobos', 'Prazeres'].map((n) => inPlace(place(n), 'pt'))).toEqual([
			'no Porto Santo', 'na Calheta', 'no Funchal', 'em Câmara de Lobos', 'nos Prazeres'
		]);
		expect(['Porto Santo', 'Calheta'].map((n) => inPlace(place(n), 'en'))).toEqual(['on Porto Santo', 'in Calheta']);
	});
});

describe.each(['pt', 'en'] as const)('texts in %s', (lang) => {
	const all = [...texts(content[lang]), ...texts(service[lang]), ...texts(privacy[lang])];
	test('none is empty', () => expect(all.filter(([, t]) => !t.trim())).toEqual([]));
	test('no long dashes', () => expect(all.filter(([, t]) => /[—–]/.test(t))).toEqual([]));
	test('never "em Porto Santo"', () => expect(all.filter(([, t]) => /em Porto Santo/i.test(t))).toEqual([]));
});

test('both languages have the same texts', () => {
	expect(texts(content.en).map(([k]) => k)).toEqual(texts(content.pt).map(([k]) => k));
	expect(texts(privacy.en).map(([k]) => k)).toEqual(texts(privacy.pt).map(([k]) => k));
	expect(texts(service.en).map(([k]) => k)).toEqual(texts(service.pt).map(([k]) => k));
});

describe('contact links', () => {
	const message = (link: string | null) => new URL(link!).searchParams.get('text');
	test('WhatsApp opens with a message naming the place', () => {
		expect(whatsappLink('pt', place('Calheta'), '351900000000')).toMatch(/^https:\/\/wa\.me\/351900000000\?text=/);
		expect(message(whatsappLink('pt', place('Calheta'), '351900000000'))).toBe('Olá, tenho um negócio na Calheta.');
		expect(message(whatsappLink('pt', null, '351900000000'))).toBe('Olá, tenho um negócio na Madeira.');
		expect(message(whatsappLink('en', place('Calheta'), '351900000000'))).toBe('Hi, I have a business in Calheta.');
	});
	test('email carries the same message, readable by mail apps', () => {
		expect(emailLink('pt', place('Porto Santo'), 'x@example.com')).toBe(
			`mailto:x@example.com?subject=Basalto%20Digital&body=${encodeURIComponent('Olá, tenho um negócio no Porto Santo.')}`
		);
	});
	test('no link without the detail', () => {
		expect(whatsappLink('pt', null, null)).toBeNull();
		expect(emailLink('pt', null, null)).toBeNull();
	});
});

test('the privacy page names the real host, and no counter', () => {
	for (const lang of ['pt', 'en'] as const) {
		const all = texts(privacy[lang]).map(([, t]) => t).join(' ');
		expect(all).toMatch(/OVHcloud/);
		expect(all).not.toMatch(/Cloudflare/i);
	}
});

test('the service pages say exactly what was approved', () => {
	const doc = readFileSync('docs/textos-sites-google.md', 'utf8');
	const missing = (['pt', 'en'] as const).flatMap((lang) => texts(service[lang])).filter(([, t]) => !doc.includes(t));
	expect(missing).toEqual([]);
});

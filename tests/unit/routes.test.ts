import { expect, test } from 'vitest';
import { PATHS, langOf, pageOf } from '#lib/routes.ts';

test('language comes from the address', () => {
	expect(langOf('/en/google/')).toBe('en');
	expect(langOf('/en')).toBe('en');
	expect(langOf('/energia/')).toBe('pt');
	expect(langOf('/')).toBe('pt');
});

test('each page has one address per language', () => {
	expect(PATHS).toEqual({
		home: { pt: '/', en: '/en/' },
		sites: { pt: '/sites/', en: '/en/websites/' },
		google: { pt: '/google/', en: '/en/google/' },
		privacy: { pt: '/privacidade/', en: '/en/privacy/' }
	});
});

test('an address leads back to its page', () => {
	expect(pageOf('/en/websites/')).toBe('sites');
	expect(pageOf('/')).toBe('home');
	expect(pageOf('/nada/')).toBeNull();
});

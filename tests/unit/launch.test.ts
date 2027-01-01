import { expect, test } from 'vitest';
import { absentFromPage, missing, waits, wrongInPage } from '../../scripts/check-launch.mjs';

const READY = { name: 'x', whatsapp: '351911111111', email: 'a@b.pt', legalName: 'X', taxNumber: '500000000', address: 'Rua X, Funchal', complaintsUrl: 'https://x', privacyReviewed: true };
test('nothing is missing when everything is supplied', () => expect(missing(READY, 'key')).toEqual([]));
test('each missing detail is named', () => {
	expect(missing({ ...READY, address: null }, 'key')).toEqual(['business address']);
	expect(missing({ ...READY, email: null, privacyReviewed: false }, undefined)).toEqual(['email address', 'review of the privacy page by a lawyer or accountant', 'Google PageSpeed key (VITE_PSI_KEY in .env)']);
});
test('made-up details and files from other sites are caught', () => {
	expect(wrongInPage('a', '<a href="https://wa.me/351900000000">x</a>')).toHaveLength(1);
	expect(wrongInPage('a', '<img alt="" src="https://upload.example/x.jpg">')).toHaveLength(1);
	expect(wrongInPage('a', '<img src="/x.webp"><a href="https://commons.wikimedia.org/">y</a>')).toEqual([]);
});

const FULL = '<a href="https://wa.me/351911111111?text=x">a</a><a href="mailto:a@b.pt?subject=x">b</a><p>X, NIF 500000000</p><p>Rua X, Funchal</p><a href="https://x">Livro</a>';
test('a page built with every detail passes', () => expect(absentFromPage('a', FULL, READY)).toEqual([]));
test('a page built before the details were supplied is caught', () => {
	expect(absentFromPage('a', '<p>old</p>', READY)).toHaveLength(6);
	expect(wrongInPage('a', '<p class="draft">Rascunho: este texto</p>')).toHaveLength(1);
	expect(wrongInPage('a', '<p class="draft svelte-x1">Draft: a lawyer</p>')).toHaveLength(1);
});
test('details that would give broken links are caught', () => {
	expect(missing({ ...READY, whatsapp: '+351 912 345 678' }, 'key')).toHaveLength(1);
	expect(missing({ ...READY, whatsapp: '912345678' }, 'key')).toHaveLength(1);
	expect(missing({ ...READY, taxNumber: '123', email: 'a.pt', complaintsUrl: 'livro' }, 'key')).toHaveLength(3);
});
test('while only a few addresses see the site, legal details and the draft notice can wait, mistakes cannot', () => {
	const open = missing({ ...READY, legalName: null, taxNumber: null, address: null, privacyReviewed: false }, 'key');
	expect(open).toHaveLength(4);
	expect([...open, ...wrongInPage('a', '<p class="draft">Rascunho</p>')].every(waits)).toBe(true);
	for (const problem of [...missing({ ...READY, whatsapp: null, email: 'a.pt' }, undefined), ...wrongInPage('a', '351900000000<img src="https://x.pt/a.jpg">'), ...absentFromPage('a', '', READY), 'no finished build: run npm run build']) expect(waits(problem), problem).toBe(false);
});

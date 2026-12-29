import { expect, test } from 'vitest';
import { businessData } from '#lib/seo.ts';
import { SITE } from '#lib/site.ts';

const EMPTY = { ...SITE, whatsapp: null, email: null, legalName: null, taxNumber: null, address: null };

test('only supplied details are described', () => {
	const text = JSON.stringify(businessData('pt', EMPTY));
	expect(text).not.toMatch(/null|undefined|telephone|email|legalName|taxID|address|[rR]ating|review/);
	expect(businessData('pt', EMPTY)).toMatchObject({ '@type': 'ProfessionalService', name: 'Basalto Digital', url: 'https://basalto.digital/' });
});
test('supplied details appear', () => {
	expect(businessData('en', { ...EMPTY, whatsapp: '351911111111', email: 'a@b.pt', legalName: 'X Lda', taxNumber: '500000000', address: 'Rua X, Funchal' })).toMatchObject({
		telephone: '+351911111111', email: 'a@b.pt', legalName: 'X Lda', taxID: '500000000', address: 'Rua X, Funchal'
	});
});

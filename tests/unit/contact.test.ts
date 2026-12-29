import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Close from '#lib/home/Close.svelte';
import { SITE } from '#lib/site.ts';

test('a missing contact detail leaves its button out', () => {
	const was = { ...SITE };
	Object.assign(SITE, { whatsapp: null, email: null });
	const { body } = render(Close, { props: { lang: 'pt' } });
	Object.assign(SITE, was);
	expect(body).toContain('Tem um negócio');
	expect(body).not.toMatch(/wa\.me|mailto:|class="btn/);
});
test('supplied contact details are buttons', () => {
	const { body } = render(Close, { props: { lang: 'pt' } });
	expect(body).toContain(`https://wa.me/${SITE.whatsapp}?text=`);
	expect(body).toContain(`mailto:${SITE.email}?`);
});

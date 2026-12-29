import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Close from '#lib/home/Close.svelte';

test('a missing contact detail leaves its button out', () => {
	const { body } = render(Close, { props: { lang: 'pt' } });
	expect(body).toContain('Tem um negócio');
	expect(body).not.toMatch(/wa\.me|mailto:|class="btn/);
});

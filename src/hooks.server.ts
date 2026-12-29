import type { Handle } from '@sveltejs/kit/hooks';
import { HTML_LANG, langOf } from '#lib/routes.ts';

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', HTML_LANG[langOf(event.url.pathname)])
	});

import { HTML_LANG, PATHS } from '#lib/routes.ts';
import { ORIGIN } from '#lib/site.ts';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
	const urls = Object.values(PATHS).flatMap((page) => {
		const others = [[HTML_LANG.pt, page.pt], [HTML_LANG.en, page.en], ['x-default', page.en]]
			.map(([lang, path]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${ORIGIN}${path}"/>`)
			.join('');
		return [page.pt, page.en].map((path) => `<url><loc>${ORIGIN}${path}</loc>${others}</url>`);
	});
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
		{ headers: { 'Content-Type': 'application/xml' } }
	);
}

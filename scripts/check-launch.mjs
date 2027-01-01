// Fails, and names what is missing, until the site can be published: npm run check:launch
// With --limited, for a site only a few addresses can see, the legal details are named but don't stop it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer, loadEnv } from 'vite';

const NAMES = {
	whatsapp: 'WhatsApp number',
	email: 'email address',
	legalName: 'legal name',
	taxNumber: 'tax number (NIF)',
	address: 'business address',
	complaintsUrl: 'link to the complaints book',
	privacyReviewed: 'review of the privacy page by a lawyer or accountant'
};

/** @type {Record<string, [RegExp, string]>} */
const SHAPES = {
	whatsapp: [/^\d{11,15}$/, 'digits only, with the country code, like 351 and nine more'],
	email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'not an email address'],
	taxNumber: [/^\d{9}$/, 'nine digits'],
	complaintsUrl: [/^https:\/\/\S+$/, 'must start with https://']
};

/**
 * What still has to be supplied in src/lib/site.ts and .env.
 * @param {Record<string, unknown>} site
 * @param {string | undefined} key
 */
export function missing(site, key) {
	const list = Object.entries(NAMES).filter(([field]) => !site[field]).map(([, name]) => name);
	for (const [field, [shape, hint]] of Object.entries(SHAPES)) if (site[field] && !shape.test(String(site[field]))) list.push(`${NAMES[/** @type {keyof typeof NAMES} */ (field)]} (${hint})`);
	return key ? list : [...list, 'Google PageSpeed key (VITE_PSI_KEY in .env)'];
}

/**
 * What must never be published.
 * @param {string} name
 * @param {string} html
 */
export function wrongInPage(name, html) {
	const wrong = [];
	if (/351900000000|exemplo@example\.com/.test(html)) wrong.push(`${name}: made-up contact details (build again with npm run build)`);
	for (const [, url] of html.matchAll(/<(?:img|script|iframe|source)[^>]+src(?:set)?="(https?:[^"\s]+)/g)) wrong.push(`${name}: loads ${url} from another site`);
	if (/class="draft\b/.test(html)) wrong.push(`${name}: still says it is a draft`);
	return wrong;
}

/** What can wait while only a few addresses see the site. */
const LATER = [NAMES.legalName, NAMES.taxNumber, NAMES.address, NAMES.complaintsUrl, NAMES.privacyReviewed];

/** @param {string} problem */
export const waits = (problem) => LATER.includes(problem.replace('missing: ', '')) || problem.endsWith('still says it is a draft');

const escape = (/** @type {unknown} */ text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/**
 * Details a page with the contact screen has to carry, so an old build can't be published.
 * @param {string} name
 * @param {string} html
 * @param {Record<string, unknown>} site
 */
export function absentFromPage(name, html, site) {
	const needed = { whatsapp: `https://wa.me/${site.whatsapp}?`, email: `mailto:${site.email}?`, legalName: escape(site.legalName), taxNumber: `NIF ${site.taxNumber}`, address: escape(site.address), complaintsUrl: `href="${escape(site.complaintsUrl)}"` };
	return Object.entries(needed)
		.filter(([field, text]) => site[field] && !html.includes(text))
		.map(([field]) => `${name}: built without the ${NAMES[/** @type {keyof typeof NAMES} */ (field)]} (run npm run build)`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const vite = await createServer({ mode: 'production', server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
	const { SITE } = await vite.ssrLoadModule('/src/lib/site.ts');
	await vite.close();
	const key = loadEnv('production', process.cwd()).VITE_PSI_KEY;
	const problems = missing(SITE, key).map((m) => `missing: ${m}`);
	if (!existsSync('build/404.html')) problems.push('no finished build: run npm run build');
	else {
		const files = readdirSync('build', { recursive: true, encoding: 'utf8' });
		const text = (/** @type {string} */ file) => readFileSync(join('build', file), 'utf8');
		for (const file of files.filter((f) => f.endsWith('.html'))) {
			const html = text(file);
			problems.push(...wrongInPage(file, html));
			if (html.includes('id="contacto"')) problems.push(...absentFromPage(file, html, SITE));
		}
		if (key && !files.some((f) => f.endsWith('.js') && text(f).includes(key))) problems.push('the build has no Google key (run npm run build)');
	}
	console.log(problems.length ? `Not ready to publish:\n- ${problems.join('\n- ')}` : 'Ready to publish.');
	const stops = process.argv.includes('--limited') ? problems.filter((p) => !waits(p)) : problems;
	if (problems.length && !stops.length) console.log('Fine while only a few addresses can see the site.');
	process.exit(stops.length ? 1 : 0);
}

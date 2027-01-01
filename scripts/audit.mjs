// Lighthouse as a phone, three times per page, on the finished build: npm run build && npm run audit
// Name pages to check only those: npm run audit -- sites en/google
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { createSite } from '../server.mjs';

const server = createSite('*');

const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const ALL = ['/', '/en/', '/sites/', '/en/websites/', '/google/', '/en/google/', '/privacidade/', '/en/privacy/'];
const LIMITS = { score: 95, lcp: 2000, cls: 0.05, weight: 150_000 };
const PORT = 4180;
const pages = process.argv.slice(2).map((a) => `/${a}/`);
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
let failed = false;

/** Page, styles, script and font, compressed: what has to arrive before the page is readable. */
function weigh(path) {
	const html = readFileSync(`build${path}index.html`);
	const files = new Set(html.toString().match(/\/_app\/[^"]+\.(?:js|css|woff2)/g));
	return [html, ...[...files].map((f) => readFileSync(`build${f}`))].reduce((sum, data) => sum + gzipSync(data, { level: 9 }).length, 0);
}

await new Promise((ready) => server.listen(PORT, 'localhost', ready));
const chrome = await launch({ chromePath: EDGE, chromeFlags: ['--headless=new'] });
try {
	for (const path of pages.length ? pages : ALL) {
		const runs = [];
		for (let i = 0; i < 3; i++) {
			const { lhr } = await lighthouse(`http://localhost:${PORT}${path}`, { port: chrome.port, logLevel: 'error' });
			runs.push(lhr);
		}
		const scores = Object.keys(runs[0].categories).filter((c) => runs[0].categories[c].auditRefs.some((a) => a.weight)).map((c) => [c, Math.round(median(runs.map((r) => r.categories[c].score)) * 100)]);
		const lcp = Math.round(median(runs.map((r) => r.audits['largest-contentful-paint'].numericValue)));
		const cls = median(runs.map((r) => r.audits['cumulative-layout-shift'].numericValue));
		const tbt = Math.round(median(runs.map((r) => r.audits['total-blocking-time'].numericValue)));
		const weight = weigh(path);
		const bad = [
			...scores.filter(([c, s]) => s < LIMITS.score && ['performance', 'accessibility', 'best-practices', 'seo'].includes(c)).map(([c]) => c),
			lcp > LIMITS.lcp && 'LCP', cls >= LIMITS.cls && 'CLS', weight > LIMITS.weight && 'weight'
		].filter(Boolean);
		if (bad.length) failed = true;
		console.log(`${bad.length ? 'FAIL' : 'ok  '} ${path} ${scores.map(([c, s]) => `${c} ${s}`).join(', ')}, LCP ${lcp} ms, CLS ${cls.toFixed(3)}, blocked ${tbt} ms, ${weight} bytes${bad.length ? ` <- ${bad.join(', ')}` : ''}`);
		if (bad.length) {
			const worst = runs[1];
			for (const { auditRefs } of Object.values(worst.categories))
				for (const { id, weight } of auditRefs) {
					const a = worst.audits[id];
					if (weight && a.score !== null && a.score < 0.9) console.log(`       ${a.title}: ${a.displayValue ?? ''} ${JSON.stringify(a.details?.items?.slice(0, 2) ?? '').slice(0, 400)}`);
				}
		}
	}
} finally {
	chrome.kill();
	server.close();
}
process.exit(failed ? 1 : 0);

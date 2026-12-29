import { HTML_LANG, type Lang } from '#lib/routes.ts';

export type PsiResult =
	| { ok: true; score: number; wait?: number; fixes: Found[] }
	| { ok: false; reason: 'unreachable' | 'timeout' | 'limit' | 'no-key' };

/**
 * What we can name in plain words: Google's checks behind each problem, and roughly how many milliseconds
 * it is worth when Google gives no figure. Ordered by importance.
 */
const PROBLEMS = {
	hidden: { cost: Infinity, checks: ['is-crawlable'] },
	images: { cost: 600, checks: ['image-delivery-insight'] },
	blocking: { cost: 500, checks: ['render-blocking-insight'] },
	script: { cost: 450, checks: ['unused-javascript', 'bootup-time', 'legacy-javascript-insight', 'duplicated-javascript-insight'] },
	server: { cost: 400, checks: ['document-latency-insight', 'server-response-time'] },
	title: { cost: 400, checks: ['document-title'] },
	jumps: { cost: 350, checks: ['cumulative-layout-shift'] },
	outside: { cost: 300, checks: ['third-parties-insight'] },
	zoom: { cost: 300, checks: ['meta-viewport'] },
	tap: { cost: 250, checks: ['target-size'] },
	names: { cost: 220, checks: ['button-name', 'link-name', 'label', 'input-button-name', 'select-name'] },
	contrast: { cost: 200, checks: ['color-contrast'] },
	description: { cost: 150, checks: ['meta-description'] },
	photoText: { cost: 120, checks: ['image-alt'] },
	fonts: { cost: 100, checks: ['font-display-insight'] },
	cache: { cost: 80, checks: ['cache-insight'] },
	slow: { cost: 0, checks: [] }
} satisfies Record<string, { cost: number; checks: string[] }>;
export type Fix = keyof typeof PROBLEMS;
export const FIXES = Object.keys(PROBLEMS) as Fix[];
/** A problem on the tested site, with the figure Google measured: bytes, milliseconds or how many. */
export interface Found {
	id: Fix;
	amount?: number;
}
/** Problems that come with a figure. */
export type Measured = 'images' | 'script' | 'blocking' | 'server' | 'contrast' | 'tap' | 'names' | 'photoText';

interface Audit {
	score: number | null;
	metricSavings?: Record<string, number>;
	numericValue?: number;
	details?: { overallSavingsBytes?: number; items?: unknown[] };
}
type Audits = Record<string, Audit | undefined>;
interface Report {
	lighthouseResult?: {
		audits: Audits;
		categories: Record<string, { score: number | null }>;
	};
}

const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const PATIENCE_MS = 60_000;

/** Public by nature: it only works from this domain and for this one service. */
export const PSI_KEY: string | undefined = import.meta.env.MODE === 'demo' ? 'demo' : import.meta.env.VITE_PSI_KEY;

/** Reads what people type into an address. Returns null for anything that isn't a public website. */
export function parseAddress(input: string): URL | null {
	const typed = input.trim();
	if (!typed || /[\s@]/.test(typed)) return null;
	const scheme = /^([a-z][a-z\d+.-]*):(?!\d)/i.exec(typed)?.[1].toLowerCase();
	if (scheme && scheme !== 'http' && scheme !== 'https') return null;
	let url: URL;
	try {
		url = new URL(scheme ? typed : `https://${typed}`);
	} catch {
		return null;
	}
	// a name with an ending in letters: leaves out localhost, IP addresses and half-typed names
	if (!/^([a-z\d-]+\.)+([a-z]{2,}|xn--[a-z\d-]+)$/.test(url.hostname)) return null;
	return new URL(url.pathname, url.origin);
}

/** Milliseconds a visitor would save. A page that jumps is measured differently: 0.1 counts as one second. */
function costOf(audits: Audits, check: string, usual: number): number {
	const audit = audits[check];
	if (!audit || (audit.score ?? 1) >= 0.9) return 0;
	if (check === 'cumulative-layout-shift') return audit.numericValue ? audit.numericValue * 10_000 : usual;
	const saved = audit.metricSavings ? Math.max(0, ...Object.values(audit.metricSavings)) : usual;
	// heavy photos cost data even when the page doesn't wait for them
	return check === 'image-delivery-insight' ? Math.max(saved, (audit.numericValue ?? 0) / 4000) : saved;
}

/** Nothing when there is no figure, or it is too small to mention. */
function amountOf(id: Fix, audits: Audits): number | undefined {
	const over = (n: number | undefined, least: number) => (n && n >= least ? n : undefined);
	const nodes = (checks: string[]) => over(checks.reduce((sum, c) => sum + (audits[c]?.score === 0 ? (audits[c].details?.items?.length ?? 0) : 0), 0), 1);
	const server = audits['server-response-time'];
	switch (id) {
		case 'images': return over(audits['image-delivery-insight']?.numericValue, 10_240);
		case 'script': return over(audits['unused-javascript']?.details?.overallSavingsBytes, 10_240);
		case 'blocking': return over(Math.max(0, ...Object.values(audits['render-blocking-insight']?.metricSavings ?? {})), 100);
		case 'server': return (server?.score ?? 1) < 0.9 ? over(server?.numericValue, 100) : undefined;
		case 'contrast': case 'tap': case 'names': case 'photoText': return nodes(PROBLEMS[id].checks);
	}
}

function read(report: Report): PsiResult {
	const result = report.lighthouseResult;
	const speed = result?.categories.performance?.score;
	if (!result || typeof speed !== 'number') return { ok: false, reason: 'unreachable' };
	const { audits } = result;
	const fixes: Found[] = FIXES.map((id) => ({ id, cost: Math.max(0, ...PROBLEMS[id].checks.map((check) => costOf(audits, check, PROBLEMS[id].cost))) }))
		.filter((f) => f.cost > 0)
		.sort((a, b) => (a.cost === b.cost ? 0 : b.cost - a.cost))
		.slice(0, 3)
		.map(({ id }) => ({ id, amount: amountOf(id, audits) }));
	if (!fixes.length && speed < 0.9) fixes.push({ id: 'slow' });
	return { ok: true, score: Math.round(speed * 100), wait: audits['largest-contentful-paint']?.numericValue, fixes };
}

/** Asks Google to test a site as a phone would see it. Rejects only when `signal` cancels it. */
export async function testSite(url: URL, lang: Lang, signal: AbortSignal, o: { fetch?: typeof fetch; key?: string } = {}): Promise<PsiResult> {
	const { fetch: get = fetch, key = PSI_KEY } = o;
	if (!key) return { ok: false, reason: 'no-key' };
	const query = new URLSearchParams({ url: url.href, strategy: 'mobile', locale: lang === 'pt' ? HTML_LANG.pt : 'en-GB', key });
	for (const c of ['PERFORMANCE', 'ACCESSIBILITY', 'SEO']) query.append('category', c);

	const waiting = new AbortController();
	const cancel = () => waiting.abort(signal.reason);
	signal.addEventListener('abort', cancel);
	let late = false;
	const timer = setTimeout(() => {
		late = true;
		waiting.abort();
	}, PATIENCE_MS);
	try {
		signal.throwIfAborted();
		const response = await get(`${ENDPOINT}?${query}`, { signal: waiting.signal });
		if (response.status === 429) return { ok: false, reason: 'limit' };
		// our key is wrong or not allowed here: not the visitor's fault
		if (response.status === 403 || (response.status === 400 && /api key/i.test(await response.clone().text()))) return { ok: false, reason: 'no-key' };
		if (!response.ok) return { ok: false, reason: 'unreachable' };
		return read((await response.json()) as Report);
	} catch (e) {
		if (signal.aborted) throw e;
		return { ok: false, reason: late ? 'timeout' : 'unreachable' };
	} finally {
		clearTimeout(timer);
		signal.removeEventListener('abort', cancel);
	}
}

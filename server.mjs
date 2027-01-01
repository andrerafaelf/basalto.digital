// @ts-nocheck
// Serves the full site (build/) to the addresses in SITE_ALLOW_IPS and the coming soon
// page (teaser/) to everyone else. From memory, no dependencies.
// HOST, PORT and SITE_ALLOW_IPS come from /etc/basalto.env on the VPS.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { BlockList, isIP } from 'node:net';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const SQUEEZE = new Set(['.html', '.css', '.js', '.txt', '.xml', '.svg', '.bin']);
const HEADERS = {
	'x-frame-options': 'DENY',
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()'
};

/** Reads a folder into memory. Only what is listed here can ever be served, so no address can reach another file. */
function load(folder, policy) {
	const root = fileURLToPath(new URL(folder, import.meta.url));
	const files = new Map();
	for (const name of readdirSync(root, { recursive: true })) {
		const path = join(root, name);
		if (!statSync(path).isFile()) continue;
		const type = extname(name), body = readFileSync(path);
		const url = '/' + name.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1');
		files.set(url, {
			type: TYPES[type] ?? 'application/octet-stream',
			etag: createHash('sha256').update(body).digest('base64url').slice(0, 20),
			// the build puts a fingerprint in the names under immutable/; the others stay the same between releases
			cache: type === '.html' ? 'no-cache' : url.startsWith('/_app/immutable/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
			bodies: { identity: body, ...(SQUEEZE.has(type) && { br: brotliCompressSync(body), gzip: gzipSync(body) }) }
		});
	}
	return { files, headers: { ...HEADERS, 'content-security-policy': policy } };
}

// the rest of the full site's policy is written into each page (vite.config.ts)
const SITE = load('./build/', "frame-ancestors 'none'");
const TEASER = load('./teaser/', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self' https://www.googleapis.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");

/**
 * Who gets the full site: comma-separated addresses or ranges (IPv4 and IPv6), or * for everyone.
 * With no list nobody does, so a lost setting can't publish it. Mistyped entries are left out.
 */
function guestList(value = '') {
	if (value.trim() === '*') return () => true;
	const list = new BlockList();
	for (const entry of value.split(',').map((e) => e.trim()).filter(Boolean)) {
		const [address, bits] = entry.split('/');
		const family = isIP(address) && `ipv${isIP(address)}`;
		try {
			if (!family || bits === '') throw new Error('not an address');
			if (bits === undefined) list.addAddress(address, family);
			else list.addSubnet(address, Number(bits), family);
		} catch {
			console.warn('[basalto] SITE_ALLOW_IPS: skipped an entry that is not an address or range');
		}
	}
	return (ip) => isIP(ip) !== 0 && list.check(ip, `ipv${isIP(ip)}`);
}

/** Listed addresses get the full site, everyone else the coming soon page. */
export function createSite(allowed) {
	const isGuest = guestList(allowed);
	return createServer((req, res) => {
		// nginx writes X-Real-IP itself, so a visitor can't choose it
		const { files, headers: common } = isGuest(req.headers['x-real-ip'] ?? '') ? SITE : TEASER;
		const send = (status, headers = {}, body) => {
			res.writeHead(status, { ...common, ...headers });
			res.end(req.method === 'HEAD' ? undefined : body);
		};
		if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { allow: 'GET, HEAD' });
		const [url] = req.url.split('?');
		if (url === '/healthz') return send(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }, 'ok\n');
		if (files.has(`${url}/`)) return send(301, { location: `${url}/${req.url.slice(url.length)}`, 'cache-control': 'no-store' });
		const found = url === '/404.html' ? undefined : files.get(url);
		const file = found ?? files.get('/404.html');
		const accepted = String(req.headers['accept-encoding'] ?? '');
		const encoding = ['br', 'gzip'].find((e) => file.bodies[e] && new RegExp(`\\b${e}\\b`).test(accepted)) ?? 'identity';
		const etag = `W/"${file.etag}"`;
		const headers = { 'content-type': file.type, 'cache-control': found ? file.cache : 'no-store', vary: 'accept-encoding', etag };
		if (found && req.headers['if-none-match'] === etag) return send(304, headers);
		const body = file.bodies[encoding];
		send(found ? 200 : 404, { ...headers, 'content-length': body.length, ...(encoding !== 'identity' && { 'content-encoding': encoding }) }, body);
	});
}

// realpath: on the VPS it is started through the "current" link.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const { HOST = '127.0.0.1', PORT = '4300', SITE_ALLOW_IPS } = process.env;
	const server = createSite(SITE_ALLOW_IPS);
	server.listen(Number(PORT), HOST, () => console.log(`[basalto] http://${HOST}:${PORT}`));
	for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close(() => process.exit(0)).closeAllConnections());
}

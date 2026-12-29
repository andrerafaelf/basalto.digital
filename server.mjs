// Serves public/ from memory. No dependencies.
// HOST and PORT come from /etc/basalto.env on the VPS. Locally: npm start
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const SQUEEZE = new Set(['.html', '.css', '.js', '.txt', '.svg', '.bin']);
const HEADERS = {
	'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self' https://www.googleapis.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'permissions-policy': 'camera=(), microphone=(), geolocation=()'
};

// Only what is listed here can ever be served, so no address can reach another file.
const files = new Map();
for (const name of readdirSync(ROOT, { recursive: true })) {
	const path = join(ROOT, name);
	if (!statSync(path).isFile()) continue;
	const type = extname(name), body = readFileSync(path);
	const url = '/' + name.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1');
	files.set(url, {
		type: TYPES[type] ?? 'application/octet-stream',
		etag: createHash('sha256').update(body).digest('base64url').slice(0, 20),
		// names stay the same between releases, so nothing is kept for long
		cache: type === '.html' ? 'no-cache' : 'public, max-age=3600',
		bodies: { identity: body, ...(SQUEEZE.has(type) && { br: brotliCompressSync(body), gzip: gzipSync(body) }) }
	});
}

export const server = createServer((req, res) => {
	const send = (status, headers = {}, body) => {
		res.writeHead(status, { ...HEADERS, ...headers });
		res.end(req.method === 'HEAD' ? undefined : body);
	};
	if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { allow: 'GET, HEAD' });
	const url = req.url.split('?')[0];
	if (url === '/healthz') return send(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }, 'ok\n');
	if (url === '/en') return send(301, { location: '/en/' });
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

// realpath: on the VPS it is started through the "current" link.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const { HOST = '127.0.0.1', PORT = '4300' } = process.env;
	server.listen(Number(PORT), HOST, () => console.log(`[basalto] http://${HOST}:${PORT}`));
	for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close(() => process.exit(0)).closeAllConnections());
}

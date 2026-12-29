// Serves build/ the way the real host does: compressed, with the not-found page.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const PACKED = new Set(['.html', '.js', '.css', '.svg', '.xml', '.txt', '.bin']);
const cache = new Map();

/**
 * @param {number} port
 * @param {Record<string, string>} extra scripts added to every page, by path: only for tests
 */
export function serve(port, root = 'build', extra = {}) {
	const tags = Object.keys(extra).map((src) => `<script src="${src}" defer></script>`).join('');
	const server = createServer((req, res) => {
		let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
		const script = extra[path.replaceAll('\\', '/')];
		if (script) return void res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(script);
		let file = join(root, path);
		if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
		const found = existsSync(file);
		if (!found) file = join(root, '404.html');
		const type = extname(file);
		// browsers take Brotli only over https or from this computer; phones on the network get gzip
		const packing = !PACKED.has(type) ? '' : /\bbr\b/.test(String(req.headers['accept-encoding'])) ? 'br' : 'gzip';
		const saved = packing + file;
		if (!cache.has(saved)) {
			const body = type === '.html' && tags ? readFileSync(file, 'utf8').replace('</body>', () => `${tags}</body>`) : readFileSync(file);
			cache.set(saved, packing === 'br' ? brotliCompressSync(body) : packing ? gzipSync(body) : body);
		}
		res.writeHead(found ? 200 : 404, {
			'Content-Type': TYPES[type] ?? 'application/octet-stream',
			'Cache-Control': file.includes('immutable') ? 'public, max-age=31536000, immutable' : 'no-cache',
			...(packing && { 'Content-Encoding': packing })
		});
		res.end(cache.get(saved));
	});
	return new Promise((done) => server.listen(port, () => done(server)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await serve(Number(process.argv[2]));

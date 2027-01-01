// @ts-nocheck
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSite } from '../server.mjs';

const server = createSite('*');

let base;
before(async () => {
	await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
	base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
	server.close();
	server.closeAllConnections();
});

/** Sends the path exactly as written; fetch would tidy up the dots first. */
const raw = (path) =>
	new Promise((done, fail) => {
		const { hostname, port } = new URL(base);
		request({ hostname, port, path }, (res) => {
			res.resume();
			done(res.statusCode);
		}).on('error', fail).end();
	});

test('serves both languages', async () => {
	for (const [path, lang, words] of [['/', 'pt-PT', 'O que fazemos'], ['/en/', 'en', 'What we do']]) {
		const res = await fetch(base + path), html = await res.text();
		assert.equal(res.status, 200);
		assert.match(res.headers.get('content-type'), /text\/html/);
		assert.ok(html.includes(`<html lang="${lang}">`) && html.includes(words));
	}
});

test('every file the pages point to exists', async () => {
	for (const page of ['index.html', 'en/index.html', 'sites/index.html', 'en/google/index.html', 'privacidade/index.html', '404.html']) {
		const html = readFileSync(new URL(`../build/${page}`, import.meta.url), 'utf8');
		const links = [...html.matchAll(/(?:href|src|content)="(?:https:\/\/basalto\.digital)?(\/[^"#]*)(?:#[^"]*)?"/g)].map((m) => m[1]);
		assert.ok(links.length);
		for (const link of links) assert.equal((await fetch(base + link)).status, 200, `${page}: ${link}`);
	}
	assert.equal((await fetch(base + '/sand/relevo.bin')).status, 200);
});

test('nothing outside build/ can be read', async () => {
	for (const path of ['/server.mjs', '/package.json', '/../server.mjs', '/%2e%2e/server.mjs', '/..%2fserver.mjs', '/en/../../server.mjs', '//etc/passwd', '/404', '/_app', '/sites/../server.mjs']) assert.equal(await raw(path), 404, path);
});

test('unknown pages get the not-found page', async () => {
	const res = await fetch(base + '/nada');
	assert.equal(res.status, 404);
	assert.ok((await res.text()).includes('Esta página não existe'));
});

test('only reads', async () => {
	assert.equal((await fetch(base, { method: 'POST' })).status, 405);
	const head = await fetch(base, { method: 'HEAD' });
	assert.equal(head.status, 200);
	assert.equal(await head.text(), '');
});

test('compresses, and answers 304 when nothing changed', async () => {
	const script = /\/_app\/immutable\/[^"]+\.js/.exec(await (await fetch(base)).text())[0];
	const res = await fetch(base + script, { headers: { 'accept-encoding': 'gzip' } });
	assert.equal(res.headers.get('content-encoding'), 'gzip');
	assert.equal((await fetch(base + script, { headers: { 'if-none-match': res.headers.get('etag') } })).status, 304);
});

test('health check and security headers', async () => {
	const res = await fetch(base + '/healthz');
	assert.equal(await res.text(), 'ok\n');
	assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
	assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('an address without its last slash leads to the page, and keeps what follows', async () => {
	for (const [from, to] of [['/en', '/en/'], ['/sites', '/sites/'], ['/en/websites?utm=x', '/en/websites/?utm=x']]) {
		const res = await fetch(base + from, { redirect: 'manual' });
		assert.equal(res.status, 301, from);
		assert.equal(res.headers.get('location'), to);
	}
	// "//name/" would lead to another site
	const odd = await fetch(base + '//sites', { redirect: 'manual' });
	assert.equal(odd.status, 404);
});

test('files with a fingerprint in the name are kept for good, pages never', async () => {
	const page = await fetch(base), html = await page.text();
	assert.equal(page.headers.get('cache-control'), 'no-cache');
	const script = /\/_app\/immutable\/[^"]+\.js/.exec(html)[0];
	assert.match((await fetch(base + script)).headers.get('cache-control'), /max-age=31536000, immutable/);
	assert.doesNotMatch((await fetch(base + '/sand/relevo.bin')).headers.get('cache-control'), /immutable/);
});

test('every file goes out as what it is', async () => {
	const photo = /\/_app\/immutable\/[^" ]+\.webp/.exec(await (await fetch(base)).text())[0];
	for (const [path, type] of [['/sitemap.xml', 'application/xml'], [photo, 'image/webp'], ['/robots.txt', 'text/plain']]) assert.ok((await fetch(base + path)).headers.get('content-type').startsWith(type), path);
});

// The VPS runs it as /opt/basalto/current/server.mjs, and "current" is a link.
test('starts when run through a linked folder', async () => {
	const dir = mkdtempSync(join(tmpdir(), 'basalto-'));
	const link = join(dir, 'current');
	symlinkSync(fileURLToPath(new URL('..', import.meta.url)), link, 'junction');
	const child = spawn(process.execPath, [join(link, 'server.mjs')], { env: { ...process.env, HOST: '127.0.0.1', PORT: '0' } });
	try {
		const started = await Promise.race([
			once(child.stdout, 'data').then(([line]) => String(line)),
			once(child, 'exit').then(([code]) => `exited with ${code}`)
		]);
		assert.match(started, /\[basalto\] http/);
	} finally {
		child.kill();
		rmSync(link);
		rmSync(dir, { recursive: true });
	}
});

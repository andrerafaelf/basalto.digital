import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { server } from '../server.mjs';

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
	for (const [path, lang, words] of [['/', 'pt', 'Está a ganhar forma'], ['/en/', 'en', 'It’s taking shape']]) {
		const res = await fetch(base + path), html = await res.text();
		assert.equal(res.status, 200);
		assert.match(res.headers.get('content-type'), /text\/html/);
		assert.ok(html.includes(`<html lang="${lang}">`) && html.includes(words));
	}
});

test('every file the pages point to exists', async () => {
	for (const page of ['index.html', 'en/index.html', '404.html']) {
		const html = readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
		const links = [...html.matchAll(/(?:href|src|content)="(?:https:\/\/basalto\.digital)?(\/[^"?]*)(?:\?[^"]*)?"/g)].map((m) => m[1]);
		assert.ok(links.length);
		for (const link of links) assert.equal((await fetch(base + link)).status, 200, `${page}: ${link}`);
	}
	assert.equal((await fetch(base + '/madeira.bin')).status, 200);
});

test('WhatsApp and email are one tap away in both languages', async () => {
	for (const [path, hello] of [['/', 'Olá, tenho um negócio na Madeira.'], ['/en/', 'Hi, I have a business in Madeira.']]) {
		const html = await (await fetch(base + path)).text();
		const links = [...html.matchAll(/href="((?:https:\/\/wa\.me|mailto:)[^"]+)"/g)].map((m) => new URL(m[1].replaceAll('&amp;', '&')));
		assert.deepEqual(links.map((l) => l.pathname), ['/351926652761', 'ola@basalto.digital', '/351926652761', '/351926652761'], path);
		assert.equal(links[0].searchParams.get('text'), hello);
		assert.equal(links[1].searchParams.get('body'), hello);
	}
});

test('the site test is offered on the first screen, before the contacts', async () => {
	for (const [path, question] of [['/', 'O seu site abre depressa?'], ['/en/', 'Is your site fast?']]) {
		const main = (await (await fetch(base + path)).text()).split('</main>')[0];
		assert.ok(main.includes(question) && main.indexOf('id="site"') < main.indexOf('wa.me'), path);
		assert.ok(main.includes('id="site"'), path);
	}
});

test('no key is kept in the repo', () => assert.match(readFileSync(new URL('../public/key.js', import.meta.url), 'utf8'), /KEY = '';/));

test('nothing outside public/ can be read', async () => {
	for (const path of ['/server.mjs', '/package.json', '/../server.mjs', '/%2e%2e/server.mjs', '/..%2fserver.mjs', '/en/../../server.mjs', '//etc/passwd', '/404.html']) assert.equal(await raw(path), 404, path);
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
	const res = await fetch(base + '/sand.js', { headers: { 'accept-encoding': 'gzip' } });
	assert.equal(res.headers.get('content-encoding'), 'gzip');
	assert.ok((await res.text()).includes('drawArrays'));
	assert.equal((await fetch(base + '/sand.js', { headers: { 'if-none-match': res.headers.get('etag') } })).status, 304);
});

test('health check and security headers', async () => {
	const res = await fetch(base + '/healthz');
	assert.equal(await res.text(), 'ok\n');
	assert.match(res.headers.get('content-security-policy'), /connect-src 'self' https:\/\/www\.googleapis\.com;/);
	assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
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

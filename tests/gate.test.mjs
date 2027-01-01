// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSite } from '../server.mjs';

/** Which site an address gets, as nginx passes it on. */
async function seen(allow, headers = {}, path = '/') {
	const server = createSite(allow);
	await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
	try {
		const html = await (await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers })).text();
		return html.includes('Está a ganhar forma') || html.includes('It’s taking shape') ? 'teaser' : html.includes('/_app/') ? 'site' : html;
	} finally {
		server.close();
		server.closeAllConnections();
	}
}
const from = (ip) => ({ 'x-real-ip': ip });
const LIST = '198.51.100.7, 203.0.113.0/24,2001:db8:1::/64';

test('listed addresses get the full site, in both languages', async () => {
	for (const ip of ['198.51.100.7', '203.0.113.99', '2001:db8:1::5']) for (const path of ['/', '/en/']) assert.equal(await seen(LIST, from(ip), path), 'site', ip + path);
});

test('everyone else gets the coming soon page', async () => {
	for (const ip of ['198.51.100.8', '203.0.114.1', '2001:db8:2::5', 'nonsense', '']) for (const path of ['/', '/en/']) assert.equal(await seen(LIST, from(ip), path), 'teaser', ip + path);
	assert.equal(await seen(LIST), 'teaser', 'no address at all');
});

test('a visitor cannot claim a listed address', async () => {
	for (const name of ['x-forwarded-for', 'cf-connecting-ip', 'forwarded', 'true-client-ip']) assert.equal(await seen(LIST, { ...from('192.0.2.1'), [name]: '198.51.100.7' }), 'teaser', name);
});

test('without a list nobody gets the full site, and only * opens it to everyone', async () => {
	for (const list of [undefined, '', ' , ']) assert.equal(await seen(list, from('198.51.100.7')), 'teaser', String(list));
	assert.equal(await seen('*', from('192.0.2.1')), 'site');
});

test('a mistyped entry is left out, and the others still work', async () => {
	const list = '198.51.100.300,abc,10.0.0.0/99,10.0.0.0/,198.51.100.7';
	assert.equal(await seen(list, from('198.51.100.7')), 'site');
	assert.equal(await seen(list, from('10.0.0.1')), 'teaser');
});

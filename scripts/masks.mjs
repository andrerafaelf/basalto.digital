// Draws the five service shapes once, here, so no visitor's browser has to.
// Output: static/sand/masks.bin, five 210x210 single-byte pictures in the order below.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SIZE = 210;
const font = readFileSync('src/lib/styles/archivo.woff2').toString('base64');
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
const out = await page.evaluate(
	async ([font, SIZE]) => {
		const face = new FontFace('Archivo', `url(data:font/woff2;base64,${font})`, { weight: '100 900' });
		document.fonts.add(await face.load());
		const a = (x, v) => { x.globalAlpha = v; };
		const shapes = {
			site(x) { a(x, 1); x.lineWidth = 9; x.beginPath(); x.roundRect(112, 14, 196, 392, 32); x.stroke(); a(x, .85); x.fillRect(184, 26, 52, 7); a(x, .32); x.fillRect(132, 52, 156, 130); a(x, .95); x.beginPath(); x.moveTo(132, 182); x.lineTo(132, 150); x.lineTo(176, 104); x.lineTo(206, 138); x.lineTo(238, 86); x.lineTo(288, 146); x.lineTo(288, 182); x.fill(); a(x, 1); x.fillRect(132, 204, 132, 17); x.fillRect(132, 229, 92, 17); a(x, .5); for (const [y, w] of [[264, 156], [278, 148], [292, 110]]) x.fillRect(132, y, w, 6); },
			google(x) { a(x, 1); x.lineWidth = 34; x.beginPath(); x.arc(178, 172, 128, 0, 7); x.stroke(); x.lineWidth = 52; x.beginPath(); x.moveTo(290, 284); x.lineTo(370, 364); x.stroke(); a(x, .13); x.beginPath(); x.arc(178, 172, 110, 0, 7); x.fill(); },
			social(x) { const g = x.createLinearGradient(60, 40, 330, 380); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.beginPath(); x.moveTo(210, 372); x.bezierCurveTo(30, 250, 22, 150, 40, 112); x.bezierCurveTo(66, 48, 168, 44, 210, 122); x.bezierCurveTo(252, 44, 354, 48, 380, 112); x.bezierCurveTo(398, 150, 390, 250, 210, 372); x.fill(); },
			brand(x) { x.font = '800 300px Archivo'; x.textAlign = 'center'; x.letterSpacing = '-14px'; a(x, 1); x.fillText('Aa', 190, 312); },
			ads(x) { for (const [r, w, v] of [[188, 20, .55], [136, 26, .8], [80, 32, 1]]) { a(x, v); x.lineWidth = w; x.beginPath(); x.arc(210, 210, r, 0, 7); x.stroke(); } }
		};
		return Object.values(shapes).flatMap((paint) => {
			const c = new OffscreenCanvas(SIZE, SIZE), x = c.getContext('2d');
			x.scale(SIZE / 420, SIZE / 420); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
			paint(x);
			const d = x.getImageData(0, 0, SIZE, SIZE).data;
			return Array.from({ length: SIZE * SIZE }, (_, i) => d[i * 4 + 3]);
		});
	},
	[font, SIZE]
);
await browser.close();
writeFileSync('static/sand/masks.bin', Uint8Array.from(out));
console.log('masks.bin', out.length, 'bytes');

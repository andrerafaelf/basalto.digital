// Makes the font and photo files the site uses from the originals in assets/.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import subsetFont from 'subset-font';

const range = (from, to) => String.fromCodePoint(...Array.from({ length: to - from + 1 }, (_, i) => from + i));
// Portuguese, English and the other western languages; only the weights and widths the styles use
const font = await subsetFont(readFileSync('assets/archivo.woff2'), range(32, 126) + range(160, 255) + '‘’“”…–—•€', {
	targetFormat: 'woff2',
	variationAxes: { wght: { min: 400, max: 800, default: 400 }, wdth: { min: 62, max: 112, default: 100 } }
});
writeFileSync('src/lib/styles/archivo.woff2', font);
console.log('archivo.woff2', font.length);

const browser = await chromium.launch({ channel: 'msedge' });
try {
	const page = await browser.newPage();
	const photo = readFileSync('assets/basalt.jpg').toString('base64');
	for (const width of [800, 1280, 1920]) {
		const data = await page.evaluate(async ([photo, width]) => {
			const image = new Image();
			image.src = `data:image/jpeg;base64,${photo}`;
			await image.decode();
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = (width * image.height) / image.width;
			const draw = canvas.getContext('2d');
			draw.filter = 'grayscale(1) contrast(1.12)';
			draw.imageSmoothingQuality = 'high';
			draw.drawImage(image, 0, 0, canvas.width, canvas.height);
			return canvas.toDataURL('image/webp', 0.68).split(',')[1];
		}, [photo, width]);
		const file = Buffer.from(data, 'base64');
		writeFileSync(`src/lib/home/basalt-${width}.webp`, file);
		console.log(`basalt-${width}.webp`, file.length);
	}
} finally {
	await browser.close();
}

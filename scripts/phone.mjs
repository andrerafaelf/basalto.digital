// Shows the finished site to phones on the same Wi-Fi, with a frame counter that is not part of the site.
// npm run phone            Stop it with Ctrl+C.
import { networkInterfaces } from 'node:os';
import { serve } from './serve.mjs';

// Phones refuse some ports (4190 is one): see "bad port" in the Fetch standard.
const PORT = 8080;
const COUNTER = `
const box = document.createElement('div');
box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;border-radius:6px;background:#0b0e0f;color:#f4f5f6;font:600 13px system-ui;pointer-events:none';
document.body.append(box);
let frames = 0, slow = 0, last = performance.now(), since = last;
const tick = (now) => {
	frames++;
	if (now - last > 34) slow++;
	last = now;
	if (now - since >= 1000) {
		box.textContent = Math.round(frames * 1000 / (now - since)) + ' fps, ' + slow + ' slow, ' + innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio + ' ' + document.documentElement.className.replace(/[^a-z ]/g, '');
		frames = slow = 0;
		since = now;
	}
	requestAnimationFrame(tick);
};
requestAnimationFrame(tick);`;

await serve(PORT, 'build', { '/frame-counter.js': COUNTER });
const addresses = Object.values(networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address);
console.log(`On a phone on the same Wi-Fi, open:\n${addresses.map((a) => `  http://${a}:${PORT}/`).join('\n')}`);

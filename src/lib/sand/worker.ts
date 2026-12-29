import { MASK, SCENES, beach, fromMask, island } from './shapes.ts';

const load = async (url: string) => {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${url}: ${r.status}`);
	return new Uint8Array(await r.arrayBuffer());
};

self.onmessage = async ({ data: grains }: MessageEvent<number>) => {
	try {
		const [heights, masks] = await Promise.all([load('/sand/relevo.bin'), load('/sand/masks.bin')]);
		const pictures = SCENES.slice(2).map((_, i) => fromMask(grains, masks.subarray(i * MASK * MASK, (i + 1) * MASK * MASK), MASK));
		const shapes = [beach(grains), island(grains, heights), ...pictures];
		self.postMessage(shapes, { transfer: shapes.map((s) => s.buffer) });
	} catch (e) {
		self.postMessage(String(e));
	}
};

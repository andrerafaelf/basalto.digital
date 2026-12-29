// Where each grain sits in every scene: n points in a unit box, x and y centred on 0.
// The same input always gives the same grains, and grains come in random order, so the
// first few thousand are a thinner copy of the whole picture.
export const SCENES = ['beach', 'island', 'site', 'google', 'social', 'brand', 'ads'] as const;
export type Scene = (typeof SCENES)[number];

export const MASK = 210;
/** Height map of Madeira: one byte per cell, 0 is sea. */
export const MAP = { w: 420, h: 200, aspect: 0.487 };
const PEAK = 0.125;

function random(seed: number): () => number {
	let s = seed;
	return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function shuffle(a: Float32Array, rnd: () => number): Float32Array {
	for (let i = a.length / 3 - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		for (let k = 0; k < 3; k++) {
			const t = a[i * 3 + k];
			a[i * 3 + k] = a[j * 3 + k];
			a[j * 3 + k] = t;
		}
	}
	return a;
}

export function beach(n: number): Float32Array {
	const rnd = random(3);
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) out.set([(rnd() - 0.5) * 1.25, (rnd() - 0.5) * 1.25, (rnd() - 0.5) * 0.4], i * 3);
	return out;
}

/** Madeira as seen in low sun: grains gather on slopes facing away from it and along the coast. */
export function island(n: number, heights: Uint8Array): Float32Array {
	const { w, h, aspect } = MAP;
	const rnd = random(7);
	const at = (x: number, y: number) => heights[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
	const density = new Float32Array(w * h);
	let sum = 0;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			if (!at(x, y)) continue;
			const dx = (at(x + 1, y) - at(x - 1, y)) / 9;
			const dy = (at(x, y + 1) - at(x, y - 1)) / 9;
			const shade = (dx * 0.75 + dy * 0.66 + 0.55) / Math.sqrt(1 + dx * dx + dy * dy);
			const coast = !at(x + 1, y) || !at(x - 1, y) || !at(x, y + 1) || !at(x, y - 1);
			const d = 0.16 + Math.pow(Math.max(0, Math.min(1, shade)), 2.1) * 3.4 + (coast ? 3 : 0);
			density[y * w + x] = d;
			sum += d;
		}
	}
	const out = new Float32Array(n * 3);
	const land = Math.floor(n * 0.985);
	let i = 0;
	let owed = rnd();
	for (let c = 0; c < w * h && i < land; c++) {
		owed += (density[c] / sum) * land;
		while (owed >= 1 && i < land) {
			owed--;
			const x = (c % w) + rnd();
			const y = Math.floor(c / w) + rnd();
			out.set([x / w - 0.5, (0.5 - y / h) * aspect, ((heights[c] + rnd() * 3) / 255) * PEAK], i++ * 3);
		}
	}
	for (; i < n; i++) {
		const turn = rnd() * 6.283;
		const r = 0.45 + rnd() * 0.16;
		out.set([Math.cos(turn) * r * 1.08, Math.sin(turn) * r * 0.56, 0], i * 3);
	}
	return shuffle(out, rnd);
}

/** A flat picture, denser where the mask is brighter, with a little spilled sand around it. */
export function fromMask(n: number, mask: Uint8Array, size: number): Float32Array {
	const rnd = random(11);
	const sums = new Float32Array(size * size);
	let sum = 0;
	for (let i = 0; i < sums.length; i++) sums[i] = sum += (mask[i] / 255) ** 2;
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const target = rnd() * sum;
		let lo = 0;
		let hi = sums.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (sums[mid] < target) lo = mid + 1;
			else hi = mid;
		}
		const spill = rnd() < 0.035 ? 0.06 : 0;
		out.set(
			[
				((lo % size) + rnd()) / size - 0.5 + (rnd() - 0.5) * spill,
				0.5 - (Math.floor(lo / size) + rnd()) / size + (rnd() - 0.5) * spill,
				(rnd() - 0.5) * 0.07
			],
			i * 3
		);
	}
	return out;
}

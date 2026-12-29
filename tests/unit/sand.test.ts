import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PLACES } from '#lib/places.ts';
import { placeAt, spot, type View } from '#lib/sand/camera.ts';
import { createPace, fewerGrains } from '#lib/sand/pace.ts';
import { MASK, beach, fromMask, island } from '#lib/sand/shapes.ts';

const heights = new Uint8Array(readFileSync('static/sand/relevo.bin'));
const masks = new Uint8Array(readFileSync('static/sand/masks.bin'));
const N = 20_000;
const mask = (i: number) => masks.subarray(i * MASK * MASK, (i + 1) * MASK * MASK);
const shapes: [string, () => Float32Array][] = [
	['beach', () => beach(N)],
	['island', () => island(N, heights)],
	...['site', 'google', 'social', 'brand', 'ads'].map((n, i): [string, () => Float32Array] => [n, () => fromMask(N, mask(i), MASK)])
];
const axis = (a: Float32Array, k: number, n = a.length / 3) => Array.from({ length: n }, (_, i) => a[i * 3 + k]);
const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const spread = (v: number[]) => {
	const m = mean(v);
	return Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
};

describe.each(shapes)('shape %s', (_, make) => {
	const a = make();
	test('has every grain inside its box', () => {
		expect(a).toHaveLength(N * 3);
		expect(a.every((x) => Number.isFinite(x) && Math.abs(x) <= 0.75)).toBe(true);
	});
	test('comes out the same every time', () => expect(Buffer.compare(Buffer.from(make().buffer), Buffer.from(a.buffer))).toBe(0));
	test('keeps its picture with a tenth of the grains', () => {
		for (const k of [0, 1]) {
			const all = axis(a, k), few = axis(a, k, N / 10);
			expect(Math.abs(mean(few) - mean(all))).toBeLessThan(0.05 * spread(all) + 0.005);
			expect(Math.abs(spread(few) / spread(all) - 1)).toBeLessThan(0.05);
		}
	});
});

test('grains follow the mask', () => {
	const half = new Uint8Array(100 * 100).map((_, i) => (i % 100 < 50 ? 255 : 0));
	const x = axis(fromMask(N, half, 100), 0);
	expect(x.filter((v) => v < 0).length / N).toBeGreaterThan(0.9);
});

describe.each([[1440, 900], [390, 844]])('map at %i x %i', (w, h) => {
	test.each([-0.5, 0, 0.5])('pointing at a place picks it, pointer %f', (m) => {
		const v: View = { w, h, time: 3, mx: m, my: m, calm: false };
		expect(PLACES.filter((p) => placeAt(...spot('island', v, p), v, 46) !== p).map((p) => p.name)).toEqual([]);
	});
	test('pointing at open sea picks nothing', () => {
		const v: View = { w, h, time: 0, mx: 0, my: 0, calm: true };
		expect(placeAt(-w / 2, -h / 2, v, 46)).toBeNull();
	});
});

test('slow frames halve the grains, down to a floor', () => {
	const slow = Array(60).fill(25), fast = Array(60).fill(16.7);
	expect(fewerGrains(90_000, slow)).toBe(45_000);
	expect(fewerGrains(20_000, slow)).toBe(12_000);
	expect(fewerGrains(90_000, fast)).toBe(90_000);
	expect(fewerGrains(90_000, slow.slice(1))).toBe(90_000);
});

const draw = (pace: ReturnType<typeof createPace>, ms: (grains: number) => number, frames = 600) => {
	for (let i = 0; i < frames; i++) pace.frame(ms(pace.grains));
	return pace.grains;
};
test('a slow phone gets fewer grains until it keeps up', () => {
	expect(draw(createPace(90_000), (n) => Math.max(16.7, n / 1500))).toBe(22_500);
});
test('a phone held to 30 frames a second keeps its grains', () => {
	expect(draw(createPace(34_000), () => 33.3)).toBe(34_000);
});
test.each([[844, 340], [667, 331], [640, 360]])('on a phone held sideways (%i x %i) the map stays right of the headline and above the buttons', (w, h) => {
	const v: View = { w, h, time: 3, mx: 0, my: 0, calm: false };
	for (const p of PLACES) {
		const [x, y] = spot('island', v, p);
		expect(x, p.name).toBeGreaterThan(-5);
		expect(x, p.name).toBeLessThan(w / 2);
		expect(y, p.name).toBeGreaterThan(-h / 2 + 68);
	}
});

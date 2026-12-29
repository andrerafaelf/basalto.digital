import { expect, test } from 'vitest';
import { storyAt } from '#lib/motion/timing.ts';

test('the opening flies from beach to island', () => {
	expect(storyAt(0, 0, false)).toEqual({ from: 'beach', to: 'island', t: 0, active: -1 });
	const half = storyAt(0, 0.5, false);
	expect([half.from, half.to]).toEqual(['beach', 'island']);
	expect(half.t).toBeGreaterThan(0.5);
});

test('after the opening the island stays', () => {
	expect(storyAt(0, 1, false)).toEqual({ from: 'island', to: 'site', t: 0, active: -1 });
});

test.each([[0.2, 'site', 0], [0.4, 'google', 1], [0.6, 'social', 2], [0.8, 'brand', 3], [1, 'ads', 4]] as const)(
	'at %f the scene is %s',
	(progress, scene, active) => {
		const s = storyAt(progress, 1, false);
		expect(s.t === 1 ? s.to : s.from).toBe(scene);
		expect([0, 1]).toContain(s.t);
		expect(s.active).toBe(active);
	}
);

test('between scenes the sand is in flight', () => {
	expect(storyAt(0.3, 1, false).t).toBeCloseTo(0.5);
});

test('with reduced motion nothing is ever in flight', () => {
	for (let p = 0; p <= 1; p += 0.01) expect([0, 1]).toContain(storyAt(p, 1, true).t);
});

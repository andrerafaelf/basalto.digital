const FLOOR = 12_000;
const WINDOW = 60;

const median = (frames: readonly number[]) => [...frames].sort((a, b) => a - b)[Math.floor(frames.length / 2)];

/** After 60 frames with a median over 20 ms, draw half as many grains. */
export function fewerGrains(grains: number, frames: readonly number[]): number {
	if (frames.length < WINDOW) return grains;
	return median(frames) > 20 ? Math.max(Math.min(grains, FLOOR), Math.floor(grains / 2)) : grains;
}

/** Finds how many grains this device can draw. Keeps them all when fewer wouldn't be faster, as in Low Power Mode. */
export function createPace(grains: number) {
	let frames: number[] = [];
	let before: { grains: number; ms: number } | null = null;
	let settled = false;
	return {
		get grains() {
			return grains;
		},
		frame(ms: number) {
			if (settled) return;
			frames.push(ms);
			if (frames.length < WINDOW) return;
			const now = median(frames);
			if (before && now > before.ms * 0.85) {
				grains = before.grains;
				settled = true;
				return;
			}
			const fewer = fewerGrains(grains, frames);
			before = fewer < grains ? { grains, ms: now } : null;
			grains = fewer;
			frames = [];
		}
	};
}

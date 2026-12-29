import { SCENES, type Scene } from '#lib/sand/shapes.ts';

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

const STEPS = 5;

/**
 * Which two scenes to show and how far between them.
 * `progress` is the scroll through the story, `intro` the opening flight, both 0 to 1.
 * `active` is the service whose text shows, -1 for the opening.
 */
export function storyAt(progress: number, intro: number, calm: boolean): { from: Scene; to: Scene; t: number; active: number } {
	const p = clamp(progress) * STEPS;
	const active = p < 0.5 ? -1 : Math.min(STEPS - 1, Math.round(p) - 1);
	let at: number;
	if (intro < 1 && !calm) at = 1 - (1 - intro) ** 2;
	else {
		const step = Math.floor(p);
		const rest = p - step;
		// each scene holds still for a while around its stop
		at = 1 + step + (calm ? Number(rest > 0.5) : clamp((rest - 0.22) / 0.56));
	}
	const i = Math.min(STEPS, Math.floor(at));
	return { from: SCENES[i], to: SCENES[i + 1], t: at - i, active };
}

import { PLACES, type Place } from '#lib/places.ts';
import { MAP, type Scene } from './shapes.ts';

/** Stage size in CSS pixels, seconds, and the pointer from -0.5 to 0.5. Positions are measured from the centre, y up. */
export interface View {
	w: number;
	h: number;
	time: number;
	mx: number;
	my: number;
	calm: boolean;
}
export interface Frame {
	/** 3x3 rotation, column by column */
	m: number[];
	/** centre x, centre y, size */
	o: [number, number, number];
}
type Point = [number, number, number];

/** How strongly near grains grow. The shader uses the same number. */
export const DEPTH = 2600;

/** Where the orange grain sits in each picture, and how wide it is in pixels. */
const GRAIN: Record<Exclude<Scene, 'island'>, Point> = {
	beach: [0, 0, 0],
	site: [0, -0.31, 0],
	google: [-0.076, 0.09, 0],
	social: [0.36, 0.37, 0],
	brand: [0.4, -0.225, 0],
	ads: [0, 0, 0]
};
const GRAIN_SIZE: Record<Scene, number> = { beach: 0, island: 18, site: 46, google: 78, social: 64, brand: 62, ads: 74 };

export const isPhone = (w: number) => w < 760;
/** A phone held sideways, or a very low window. Keep in step with the media query in Story.svelte. */
const isLow = (v: View) => v.h <= 480 && v.w > v.h;
export const grainSize = (scene: Scene, w: number) => GRAIN_SIZE[scene] * (isPhone(w) ? 0.72 : 1);

/** The map lies flat and is seen from the south. */
function lying(yaw: number, pitch: number): number[] {
	const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.sin(pitch), b = Math.cos(pitch);
	return [c, s * a, -s * b, -s, c * a, -c * b, 0, b, a];
}
/** The other pictures stand upright and turn a little. */
function standing(yaw: number, pitch: number): number[] {
	const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch);
	return [c, s * b, -s * a, 0, a, b, s, -c * b, c * a];
}

export function frame(scene: Scene, v: View): Frame {
	const phone = isPhone(v.w);
	const sway = (speed: number, by: number) => (v.calm ? 0 : Math.sin(v.time * speed) * by);
	if (scene === 'beach') return { m: standing(0, 0), o: [0, 0, Math.max(v.w, v.h)] };
	if (scene === 'island' && isLow(v)) return { m: lying(sway(0.22, 0.06) - 0.08, 0.92), o: [v.w * 0.25, v.h * 0.03, v.w * 0.5] };
	if (scene === 'island')
		return {
			m: lying(sway(0.22, 0.1) + v.mx * 0.16 - 0.08, 0.92 + v.my * 0.1),
			o: phone ? [0, -v.h * 0.065, v.w * 1.06] : [v.w * 0.02, -v.h * 0.13, Math.min(v.w * 0.93, v.h * 1.75)]
		};
	return {
		m: standing(sway(0.5, 0.16) + v.mx * 0.45, -v.my * 0.3),
		o: phone ? [0, v.h * 0.14, Math.min(v.w * 0.84, v.h * 0.46)] : [Math.min(v.w * 0.24, 380), 0, Math.min(v.h * 0.78, v.w * 0.44)]
	};
}

/** Porto Santo lies beyond the map, so it sits at the north-east edge of the sea. */
function onMap(p: Place): Point {
	const x = (p.lon + 17.275) / 0.625 - 0.5;
	const y = (0.5 - (32.88 - p.lat) / 0.255) * MAP.aspect;
	return [Math.min(0.42, x), Math.min(0.2, y), 0.004];
}

function project({ m, o }: Frame, p: Point): [number, number] {
	const [x, y, z] = [0, 1, 2].map((r) => (m[r] * p[0] + m[r + 3] * p[1] + m[r + 6] * p[2]) * o[2]);
	const near = 1 + z / DEPTH;
	return [x * near + o[0], y * near + o[1]];
}

/** Where the orange grain belongs on screen. */
export function spot(scene: Scene, v: View, place: Place): [number, number] {
	return project(frame(scene, v), scene === 'island' ? onMap(place) : GRAIN[scene]);
}

/** The place nearest to a point on the map, if one is within reach. */
export function placeAt(x: number, y: number, v: View, radius: number): Place | null {
	const f = frame('island', v);
	let best: Place | null = null;
	let reach = radius;
	for (const p of PLACES) {
		const [px, py] = project(f, onMap(p));
		const d = Math.hypot(px - x, py - y);
		if (d < reach) {
			reach = d;
			best = p;
		}
	}
	return best;
}

import { choose, chosen } from '#lib/chosen.svelte.ts';
import { calm as isCalm, onScroll } from '#lib/motion/scroll.ts';
import { clamp, mix, smooth, storyAt } from '#lib/motion/timing.ts';
import { PLACES, type Place } from '#lib/places.ts';
import { grainSize, placeAt, spot } from '#lib/sand/camera.ts';
import { playSand, type PlayParts } from '#lib/sand/play.ts';

export interface StageParts extends PlayParts {
	story: HTMLElement;
	open: HTMLElement;
	label: HTMLElement;
	onActive(service: number): void;
	/** The town under the pointer, null for none. Pointing at a town doesn't choose it. */
	onNear(place: Place | null): void;
}

const OPENING_MS = 2400;
/** The opening plays once per visit, not again when the language changes. */
let played = false;

/** Runs the pinned story. Returns a function that stops it. */
export function runStage({ story, open, label, onActive, onNear, ...parts }: StageParts): () => void {
	const calm = isCalm();
	let intro = 0;
	let started = 0;
	let p = 0;
	let active: number | null = null;
	const progress = (h: number) => clamp(-story.getBoundingClientRect().top / (story.offsetHeight - h));

	let near: Place | null = null;
	const setNear = (place: Place | null) => {
		if (near !== place) onNear((near = place));
	};
	const onMap = (h: number) => intro === 1 && progress(h) <= 0.04;
	if (document.documentElement.classList.contains('flat')) return () => {};

	// the texts follow the scroll by themselves, they never wait for the sand
	const stopTexts = onScroll(() => {
		const h = parts.stage.clientHeight;
		p = progress(h);
		// a phone's keyboard pushes the page up a little: the field being typed in must not fade away
		const typing = p < 0.12 && document.activeElement?.tagName === 'INPUT' && open.contains(document.activeElement);
		const shown = typing ? 1 : clamp(1 - p * 13);
		open.style.opacity = String(shown);
		open.style.transform = typing ? 'none' : `translateY(${-p * 5 * h * 0.3}px)`;
		open.style.visibility = shown ? 'visible' : 'hidden';
		const next = typing ? (active ?? -1) : storyAt(p, 1, calm).active;
		if (next !== active) onActive((active = next));
	});

	const stopSand = playSand(parts, {
		shot(now, view) {
			p = progress(view.h);
			started ||= now;
			if (played || calm || p > 0.02) intro = 1;
			if (intro < 1) intro = Math.min(1, (now - started) / OPENING_MS);
			if (intro === 1) played = true;

			const at = storyAt(p, intro, calm);
			const { from, to, t } = at;
			const place = near ?? chosen.place ?? PLACES[0];
			const a = spot(from, view, place);
			const b = spot(to, view, place);
			const e = smooth(t);
			const arriving = from === 'beach';
			return {
				from, to, t,
				grain: {
					x: arriving ? b[0] : mix(a[0], b[0], e),
					y: (arriving ? b[1] : mix(a[1], b[1], e)) + (arriving ? (1 - smooth(intro)) * view.h * 0.6 : Math.sin(e * Math.PI) * view.h * 0.14),
					size: mix(grainSize(from, view.w), grainSize(to, view.w), e)
				}
			};
		},
		after(grain, view) {
			const width = label.offsetWidth;
			const left = grain.x + width + 30 > view.w / 2 ? grain.x - width - 18 : grain.x + 18;
			label.style.transform = `translate(${left}px, ${-grain.y - 46}px)`;
			label.style.opacity = String(clamp(1 - p * 30) * clamp((intro - 0.85) * 8));
		},
		point(at, view) {
			setNear(at && onMap(view.h) ? (placeAt(at.x, at.y, view, 46) ?? near) : null);
		},
		click({ x, y }, view) {
			const place = onMap(view.h) ? placeAt(x, y, view, 70) : null;
			// the town on the label is the one that is chosen
			if (place) choose(near ?? place);
		},
		flat() {
			stopTexts();
			open.removeAttribute('style');
			label.removeAttribute('style');
		}
	});
	return () => {
		stopTexts();
		stopSand();
	};
}

import { calm as isCalm, whenIdle } from '#lib/motion/scroll.ts';
import { frame, type View } from './camera.ts';
import type { Sand } from './sand.ts';
import type { Scene } from './shapes.ts';

export interface PlayParts {
	stage: HTMLElement;
	canvas: HTMLCanvasElement;
	spark: HTMLElement;
}
export interface Grain {
	x: number;
	y: number;
	size: number;
}
/** What to show in one frame: two scenes, how far between them, and where the orange grain is heading. */
export interface Shot {
	from: Scene;
	to: Scene;
	t: number;
	grain: Grain;
}
export interface Play {
	shot(now: number, view: View): Shot;
	/** Runs after each drawing, with the grain where it is now. */
	after?(grain: Grain, view: View): void;
	/** The pointer is over a point of the stage, measured from its centre; null when it has left. */
	point?(at: { x: number; y: number } | null, view: View): void;
	/** A real click or tap, never a swipe. */
	click?(at: { x: number; y: number }, view: View): void;
	/** The sand is gone for good: undo whatever was set on the page. */
	flat?(): void;
}

const TRAIL = 12;

/** Loads the sand and draws it while the stage is on screen. Returns a function that stops it. */
export function playSand({ stage, canvas, spark }: PlayParts, play: Play): () => void {
	const root = document.documentElement.classList;
	// the plain page has no stage to draw on
	if (root.contains('flat')) return () => {};
	const calm = isCalm();
	const trail = new Float32Array(TRAIL * 3);
	const pointer = { x: 0, y: 0 };
	const view: View = { w: 1, h: 1, time: 0, mx: 0, my: 0, calm };
	const last = { x: Infinity, y: Infinity, slot: 0 };
	const grain: Grain = { x: 0, y: 0, size: 0 };
	let placed = false;
	let sand: Sand | null = null;
	let request = 0;
	let onScreen = false;
	let stopped = false;

	const measure = () => {
		view.w = stage.clientWidth;
		view.h = stage.clientHeight;
		sand?.resize();
	};

	function draw(now: number) {
		request = 0;
		if (!sand || stopped) return;
		view.time = now / 1000;
		view.mx += (pointer.x - view.mx) * 0.06;
		view.my += (pointer.y - view.my) * 0.06;
		const { from, to, t, grain: goal } = play.shot(now, view);
		const ease = calm || !placed ? 1 : 0.16;
		placed = true;
		grain.x += (goal.x - grain.x) * ease;
		grain.y += (goal.y - grain.y) * ease;
		grain.size += (goal.size - grain.size) * ease;
		for (let k = 0; k < TRAIL; k++) trail[k * 3 + 2] *= 0.955;

		sand.draw({
			from, to, t, trail,
			a: frame(from, view),
			b: frame(to, view),
			time: view.time,
			live: calm ? 0 : 1,
			spark: [grain.x, grain.y, grain.size / 2 + (grain.size > 26 ? 16 : 9)]
		});
		spark.style.transform = `translate(${grain.x}px, ${-grain.y}px) scale(${grain.size / 100})`;
		play.after?.(grain, view);
		wake();
	}
	const wake = () => {
		if (sand && onScreen && !document.hidden && !stopped) request ||= requestAnimationFrame(draw);
	};

	const locate = (e: MouseEvent) => {
		const box = stage.getBoundingClientRect();
		return { x: e.clientX - box.left - view.w / 2, y: view.h / 2 - (e.clientY - box.top) };
	};
	const move = (e: PointerEvent) => {
		const at = locate(e);
		const { x, y } = at;
		pointer.x = x / view.w;
		pointer.y = y / view.h;
		if (!calm && Math.hypot(x - last.x, y - last.y) > 14) {
			trail.set([x, y, 1], last.slot * 3);
			last.slot = (last.slot + 1) % TRAIL;
			last.x = x;
			last.y = y;
		}
		play.point?.(at, view);
	};
	const down = (e: PointerEvent) => {
		last.x = Infinity;
		move(e);
	};
	const leave = () => play.point?.(null, view);
	const click = (e: MouseEvent) => {
		if (!(e.target as Element).closest('a, button')) play.click?.(locate(e), view);
	};

	function stop() {
		stopped = true;
		cancelAnimationFrame(request);
		watch.disconnect();
		stage.removeEventListener('pointermove', move);
		stage.removeEventListener('pointerdown', down);
		stage.removeEventListener('pointerleave', leave);
		stage.removeEventListener('click', click);
		removeEventListener('resize', measure);
		document.removeEventListener('visibilitychange', wake);
		root.remove('sand');
	}
	/** Shows the page without the sand: everything readable, nothing hidden. */
	function goFlat() {
		stop();
		root.add('flat');
		play.flat?.();
	}

	measure();
	const watch = new IntersectionObserver(([e]) => {
		onScreen = e.isIntersecting;
		wake();
	});
	watch.observe(stage);
	stage.addEventListener('pointermove', move, { passive: true });
	stage.addEventListener('pointerdown', down, { passive: true });
	stage.addEventListener('pointerleave', leave);
	stage.addEventListener('click', click);
	addEventListener('resize', measure);
	document.addEventListener('visibilitychange', wake);

	whenIdle(async () => {
		performance.mark('sand');
		try {
			const { createSand } = await import('./sand.ts');
			if (stopped) return;
			sand = await createSand(canvas, { grains: view.w < 760 ? 34_000 : 90_000, onLost: goFlat });
		} catch (e) {
			console.warn('sand:', e);
		}
		if (stopped) return sand?.destroy();
		if (!sand) return goFlat();
		measure();
		root.add('sand');
		wake();
	});

	return () => {
		stop();
		sand?.destroy();
	};
}

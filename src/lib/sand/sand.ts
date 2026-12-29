import { createPace } from './pace.ts';
import { Renderer, type SandState } from './renderer.ts';
import SandWorker from './worker.ts?worker';

export interface Sand {
	draw(s: SandState): void;
	resize(): void;
	destroy(): void;
	readonly grains: number;
}

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

function shapesFor(grains: number): Promise<Float32Array[]> {
	return new Promise((resolve, reject) => {
		const worker = new SandWorker();
		const end = () => worker.terminate();
		worker.onmessage = ({ data }: MessageEvent<Float32Array[] | string>) => {
			end();
			if (typeof data === 'string') reject(new Error(data));
			else resolve(data);
		};
		worker.onerror = (e) => {
			end();
			reject(new Error(e.message));
		};
		worker.postMessage(grains);
	});
}

/** Resolves to null when this browser can't draw the sand. `onLost` runs if the graphics are taken away later. */
export async function createSand(canvas: HTMLCanvasElement, o: { grains: number; onLost(): void }): Promise<Sand | null> {
	const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
	if (!gl) return null;
	let renderer: Renderer;
	try {
		const shapes = await shapesFor(o.grains);
		await nextFrame();
		renderer = new Renderer(canvas, gl, o.grains);
		// one shape per frame, so the page never stops
		for (const s of shapes) {
			await nextFrame();
			renderer.add(s);
		}
	} catch (e) {
		console.warn('sand:', e);
		return null;
	}
	if (gl.isContextLost()) return null;

	const pace = createPace(o.grains);
	let last = 0;
	const lost = () => o.onLost();
	canvas.addEventListener('webglcontextlost', lost);
	return {
		get grains() {
			return pace.grains;
		},
		draw(s) {
			const now = performance.now();
			// a long gap means the page was hidden, not that drawing is slow
			if (now - last < 200) pace.frame(now - last);
			last = now;
			renderer.draw(s, pace.grains);
		},
		resize: () => renderer.resize(),
		destroy() {
			canvas.removeEventListener('webglcontextlost', lost);
			// free the graphics memory now: moving between pages makes a new canvas each time
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}

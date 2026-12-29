<script lang="ts">
	import { onMount } from 'svelte';
	import { restoreChoice } from '#lib/chosen.svelte.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { service, type ServicePage } from '#lib/content/service.ts';
	import Close from '#lib/home/Close.svelte';
	import { calm, onScroll, rise } from '#lib/motion/scroll.ts';
	import { clamp, smooth } from '#lib/motion/timing.ts';
	import { PLACES } from '#lib/places.ts';
	import type { Lang } from '#lib/routes.ts';
	import { grainSize, spot } from '#lib/sand/camera.ts';
	import { playSand } from '#lib/sand/play.ts';

	let { lang, page }: { lang: Lang; page: ServicePage } = $props();
	const heads = $derived(service[lang].heads);
	const t = $derived(service[lang][page]);

	const OPENING_MS = 1800;
	let stage: HTMLElement, canvas: HTMLCanvasElement, spark: HTMLElement;

	onMount(() => {
		restoreChoice();
		const scene = page === 'sites' ? 'site' : 'google';
		const still = calm();
		let started = 0;
		return playSand({ stage, canvas, spark }, {
			shot(now, view) {
				started ||= now;
				const t = still ? 1 : 1 - (1 - clamp((now - started) / OPENING_MS)) ** 2;
				const [x, y] = spot(scene, view, PLACES[0]);
				return { from: 'beach', to: scene, t, grain: { x, y: y + (1 - smooth(t)) * view.h * 0.6, size: grainSize(scene, view.w) * t } };
			}
		});
	});

	/** The grain rolls down the steps as they are read. */
	function roll(list: HTMLElement) {
		if (calm()) return;
		return onScroll(() => {
			const { top, height } = list.getBoundingClientRect();
			list.style.setProperty('--at', String(clamp((innerHeight * 0.6 - top) / height)));
		});
	}
</script>

<Header {lang} {page} />
<main id="conteudo" tabindex="-1">
	<section class="top">
		<div class="sky" bind:this={stage}>
			<canvas aria-hidden="true" bind:this={canvas}></canvas>
			<div class="spark" aria-hidden="true" bind:this={spark}></div>
		</div>
		<div class="container">
			<h1>{t.title}</h1>
			<p class="lead">{t.intro}</p>
		</div>
	</section>

	<section class="container part">
		<h2 class="rise" {@attach rise}><span>{heads.get}</span></h2>
		<ul class="rows">{#each t.get as item (item)}<li>{item}</li>{/each}</ul>
	</section>

	<section class="container part">
		<h2 class="rise" {@attach rise}><span>{heads.steps}</span></h2>
		<ol {@attach roll}>{#each t.steps as step (step)}<li>{step}</li>{/each}</ol>
	</section>

	<section class="container part">
		<h2 class="rise" {@attach rise}><span>{heads.need}</span></h2>
		<ul class="rows">{#each t.need as item (item)}<li>{item}</li>{/each}</ul>
	</section>

	<section class="container part">
		<h2 class="rise" {@attach rise}><span>{heads.price}</span></h2>
		<p class="text">{t.price}</p>
	</section>

	{#if t.noPromise}
		<section class="dark">
			<div class="container part">
				<h2 class="rise" {@attach rise}><span>{heads.noPromise}</span></h2>
				<p class="text">{t.noPromise}</p>
			</div>
		</section>
	{/if}

	<Close {lang} />
</main>
<Footer {lang} />

<style>
	.top { position: relative; padding-block: var(--space-4xl) var(--space-2xl); }
	.top .container { position: relative; }
	h1 { max-width: 12ch; font-size: clamp(2.6rem, 6vw, 6.2rem); line-height: 0.94; letter-spacing: -0.045em; }
	.lead { max-width: 38ch; margin-top: var(--space-lg); color: var(--color-ink-2); }
	.sky { display: none; }

	.part { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: var(--space-xl) var(--space-2xl); align-items: start; padding-block: var(--section-gap-s) 0; }
	h2 span { display: block; }
	ul, ol { margin: 0; padding: 0; list-style: none; }
	/* on the list itself too, so the line and the grain follow the text size */
	ol, li, .text { font-size: clamp(1.25rem, 1.9vw, 1.75rem); font-weight: 500; line-height: 1.3; letter-spacing: -0.015em; text-wrap: pretty; }
	.text { max-width: 34ch; }
	.rows li { padding-block: var(--space-lg); border-bottom: var(--rule-hair) solid var(--color-rule); }
	.rows li:first-child { padding-top: 0; }

	ol { position: relative; display: grid; gap: var(--space-xl); padding-left: var(--space-2xl); }
	ol::before { content: ''; position: absolute; left: 9px; top: 0.65em; bottom: 0.65em; width: 2px; background: var(--color-rule); }
	ol::after { content: ''; position: absolute; left: 0; top: calc(0.65em - 10px + var(--at, 0) * (100% - 1.3em)); width: 20px; height: 20px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 0 6px var(--color-paper-2); }

	.dark { margin-top: var(--section-gap-s); padding-bottom: var(--section-gap-s); background: var(--color-ink); color: var(--color-paper); }
	.dark .text { max-width: 24ch; font-size: clamp(1.75rem, 3.6vw, 3.5rem); font-weight: 600; line-height: 1.08; letter-spacing: -0.035em; }

	@media (max-width: 60rem) { .part { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 47.5rem) {
		.top { padding-top: var(--space-3xl); }
		h1 { font-size: 12vw; }
		ol { padding-left: var(--space-xl); }
	}

	/* The first screen shares its space with the sand. Needs scripting and WebGL. */
	@media (scripting: enabled) {
		:global(html:not(.flat)) {
			.top { display: grid; align-content: center; min-height: 100svh; padding-block: var(--space-3xl) var(--space-xl); }
			.top .container { pointer-events: none; }
			h1, .lead { width: fit-content; max-width: min(48%, 640px); pointer-events: auto; }
			.lead { max-width: min(40%, 480px); }
			.sky { display: block; position: absolute; inset: 0 0 auto; height: 100svh; overflow: clip; }
			canvas { display: block; position: absolute; inset: 0; width: 100%; height: 100%; }
			.spark { position: absolute; left: calc(50% - 50px); top: calc(50% - 50px); width: 100px; height: 100px; border-radius: 50%; background: var(--color-accent); pointer-events: none; transform: scale(0); }
		}
	}
	@media (scripting: enabled) and (max-width: 47.5rem) {
		:global(html:not(.flat)) {
			/* the picture ends at about 60% of the screen on phones, see camera.ts */
			.top { align-content: start; padding-top: 62svh; }
			h1, .lead { max-width: 100%; }
			.lead { margin-top: var(--space-md); }
		}
	}
</style>

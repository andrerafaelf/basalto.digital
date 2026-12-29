<script lang="ts">
	import { onMount } from 'svelte';
	import { chosen } from '#lib/chosen.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import { content } from '#lib/content/index.ts';
	import { PLACES, type Place } from '#lib/places.ts';
	import { PSI_KEY, parseAddress } from '#lib/psi.ts';
	import { PATHS, type Lang } from '#lib/routes.ts';
	import { runStage } from './stage.ts';

	let { lang, ontest }: { lang: Lang; ontest: (address: string) => void } = $props();
	const t = $derived(content[lang]);

	let story: HTMLElement, stage: HTMLElement, canvas: HTMLCanvasElement, open: HTMLElement, spark: HTMLElement, label: HTMLElement;
	let active = $state(-1);
	let near = $state<Place | null>(null);
	const PAGE = { site: 'sites', google: 'google' } as const;
	const pageFor = (scene: string) => (scene in PAGE ? PATHS[PAGE[scene as keyof typeof PAGE]][lang] : null);

	/** Reaching a service with the keyboard brings its scene on. */
	function onfocusin(i: number) {
		if (active === i || document.documentElement.classList.contains('flat')) return;
		const top = story.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + ((story.offsetHeight - innerHeight) * (i + 1)) / t.services.list.length, behavior: 'instant' });
	}
	let site = $state('');
	let field = $state<HTMLInputElement>();
	let wrong = $state(false);
	/** Until scripting runs, sending the form would only reload the page. */
	let ready = $state(false);
	onMount(() => void (ready = true));
	function onsubmit(e: SubmitEvent) {
		e.preventDefault();
		wrong = !parseAddress(site);
		if (wrong) return field?.focus();
		field?.blur();
		ontest(site);
	}
	onMount(() => runStage({ story, stage, canvas, open, spark, label, onActive: (i) => (active = i), onNear: (place) => (near = place) }));
</script>

<section class="story" bind:this={story}>
	<div class="stage" bind:this={stage}>
		<canvas aria-hidden="true" bind:this={canvas}></canvas>
		<div class="spark" aria-hidden="true" bind:this={spark}></div>
		<div class="label" aria-hidden="true" bind:this={label}>{(near ?? chosen.place ?? PLACES[0]).name}</div>
		<div class="container open" bind:this={open}>
			<h1>{#each t.hero.lines as line, i (i)}<span><b>{line}</b></span>{' '}{/each}</h1>
			<div class="under">
				<p class="lead">{t.hero.lead}</p>
				{#if PSI_KEY}
				<form class="try" novalidate {onsubmit}>
					<label for="site">{t.hero.question}</label>
					<div class="bar">
						<input id="site" bind:this={field} bind:value={site} aria-invalid={wrong} type="url" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" aria-describedby="site-note" placeholder={t.test.placeholder} />
						<button disabled={!ready}>{t.hero.free}</button>
					</div>
					<p role="status" id="site-note">{wrong ? t.test.badAddress : t.hero.sent}</p>
				</form>
				{/if}
				<div class={['actions', { spare: PSI_KEY }]}>
					<Button href="#contacto">{t.hero.talk}</Button>
					<Button href="#testar" quiet>{t.hero.test}</Button>
				</div>
			</div>
		</div>
		<div class="container services">
			<h2 class="visually-hidden">{t.services.title}</h2>
			{#each t.services.list as s, i (s.scene)}
				<article class={{ on: active === i }} onfocusin={() => onfocusin(i)}>
					<h3><b>{#if pageFor(s.scene)}<a href={pageFor(s.scene)}>{s.title}</a>{:else}{s.title}{/if}</b></h3>
					<p>{s.text}</p>
				</article>
			{/each}
		</div>
	</div>
</section>

<style>
	b { font-weight: inherit; }
	.open { padding-top: var(--space-4xl); }
	h1 { max-width: 100%; font-size: clamp(2.6rem, 7.7vw, 7.1rem); line-height: 0.94; letter-spacing: -0.045em; }
	h1 span { display: block; padding-bottom: 0.08em; margin-bottom: -0.08em; }
	h1 b { display: inline-block; }
	.under { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--space-xl); margin-top: var(--space-2xl); }
	.lead { max-width: 30ch; color: var(--color-ink-2); background: var(--color-paper-2); }
	.actions { display: flex; flex-wrap: wrap; gap: var(--space-sm); }
	/* the site test starts here; the result is in SiteTest */
	.try { order: -1; flex: none; width: 25rem; }
	label { display: block; width: fit-content; background: var(--color-paper-2); margin-bottom: var(--space-sm); font-weight: 800; font-stretch: var(--wide); font-size: 1.375rem; line-height: 1.1; letter-spacing: -0.035em; }
	.bar { display: flex; padding: 4px; border: 2px solid var(--color-ink); border-radius: var(--radius-pill); background: var(--color-paper-2); }
	.bar:has(input:focus-visible) { outline: 3px solid var(--color-ink); outline-offset: 3px; }
	.bar:has([aria-invalid='true']) { border-color: var(--color-accent); }
	input { flex: 1; min-width: 0; min-height: 48px; padding: 0 8px 0 18px; border: 0; outline: none; background: none; color: var(--color-ink); font: inherit; }
	input::placeholder { color: var(--color-muted); opacity: 1; }
	.bar button { min-height: 48px; padding: 0 clamp(16px, 5vw, 24px); border: 0; border-radius: var(--radius-pill); background: var(--color-accent); color: var(--color-accent-ink); font: inherit; font-weight: 700; line-height: 1; white-space: nowrap; cursor: pointer; transition: background var(--dur-short), color var(--dur-short); }
	.bar button:hover { background: var(--color-ink); color: var(--color-paper); }
	.try p { width: fit-content; margin-top: var(--space-xs); background: var(--color-paper-2); color: var(--color-muted); font-size: var(--text-sm); line-height: 1.35; }
	.try:has([aria-invalid='true']) p { color: var(--color-ink); font-weight: 600; }
	/* without scripting the field can't work, so the buttons stand in */
	@media (scripting: none) { .try { display: none; } }
	@media (scripting: enabled) { .spare { display: none; } }
	.services { display: grid; gap: var(--space-2xl); padding-top: var(--section-gap-s); }
	h3 { font-size: clamp(3rem, 7.6vw, 8rem); line-height: 0.9; letter-spacing: -0.05em; padding-bottom: 0.12em; }
	h3 a { font-weight: inherit; text-decoration: underline; text-decoration-color: var(--color-accent); text-decoration-thickness: 0.06em; text-underline-offset: 0.1em; }
	h3 a:hover { text-decoration-thickness: 0.11em; }
	article p { margin-top: var(--space-md); max-width: 30ch; font-size: var(--text-lead); line-height: 1.4; color: var(--color-ink-2); }
	@media (max-width: 70rem) { .lead { max-width: 23ch; } }
	@media (max-width: 47.5rem) {
		.open { padding-top: var(--space-3xl); }
		h1 { font-size: 13.2vw; line-height: 0.92; }
		h3 { font-size: 15.5vw; }
		.under { flex-direction: column; align-items: flex-start; gap: var(--space-sm); }
		.lead { max-width: 34ch; font-size: var(--text-md); line-height: 1.4; }
		.try { order: 0; width: 100%; max-width: 26rem; }
		label { margin-bottom: var(--space-xs); font-size: 1.25rem; }
		.actions { width: 100%; flex-wrap: nowrap; gap: var(--space-xs); }
		.actions :global(.btn) { flex: 1; font-size: var(--text-sm); }
	}
	canvas, .spark, .label { display: none; }

	/* The pinned story: one screen that stays while the sand changes shape. Needs scripting and WebGL. */
	@media (scripting: enabled) {
		:global(html:not(.flat)) {
			.story { position: relative; height: 640svh; }
			.stage { position: sticky; top: 0; height: 100svh; overflow: clip; }
			.stage > .container { position: absolute; inset: 0; pointer-events: none; }
			.stage .open :global(a), .try, .on a { pointer-events: auto; }
			canvas { display: block; position: absolute; inset: 0; width: 100%; height: 100%; }
			.spark { display: block; position: absolute; left: calc(50% - 50px); top: calc(50% - 50px); width: 100px; height: 100px; border-radius: 50%; background: var(--color-accent); pointer-events: none; transform: scale(0); }
			.spark::after { content: ''; position: absolute; inset: 0; border: 6px solid var(--color-accent); border-radius: 50%; animation: ping 2.6s var(--ease-out) infinite; }
			.label { display: block; position: absolute; left: 50%; top: 50%; padding: var(--space-xs) var(--space-md); border-radius: var(--radius-pill); background: var(--color-ink); color: var(--color-paper); font-weight: 600; line-height: 1.2; white-space: nowrap; pointer-events: none; opacity: 0; }

			h1 span { overflow: clip; overflow-clip-margin: 0.1em; }
			h1 b { animation: rise 1s var(--ease-out) backwards; }
			h1 span:nth-child(2) b { animation-delay: 0.1s; }
			.under { position: absolute; left: var(--gutter); right: var(--gutter); bottom: var(--space-xl); margin: 0; }

			.services { display: block; padding-top: 0; }
			article { position: absolute; left: var(--gutter); top: 50%; width: min(46%, 600px); transform: translateY(-50%); }
			h3 { overflow: clip; overflow-clip-margin: 0.12em; }
			h3 b { display: block; transform: translateY(118%); font-stretch: 62%; opacity: 0; transition: transform 0.35s var(--ease-in), font-stretch 0.35s var(--ease-in), opacity 0s 0.35s; }
			.on h3 b { opacity: 1; transform: none; font-stretch: var(--wide); transition: transform 0.8s var(--ease-out), font-stretch 1.1s var(--ease-out); }
			article p { margin-top: var(--space-lg); opacity: 0; transform: translateY(16px); transition: opacity 0.2s, transform 0.2s; }
			.on p { opacity: 1; transform: none; transition: opacity 0.6s 0.18s var(--ease-out), transform 0.8s 0.18s var(--ease-out); }
		}
	}
	@keyframes ping { from { transform: scale(1); opacity: 0.9; } to { transform: scale(3.6); opacity: 0; } }
	@keyframes rise { from { transform: translateY(115%); font-stretch: 62%; } }
	@media (scripting: enabled) and (max-width: 47.5rem) {
		:global(html:not(.flat)) {
			.under { bottom: var(--space-lg); }
			article { top: auto; bottom: var(--space-2xl); width: calc(100% - 2 * var(--gutter)); transform: none; }
			article p { margin-top: var(--space-md); }
		}
	}
	/* the smallest phones: the map needs the room, and the services follow anyway */
	@media (scripting: enabled) and (max-width: 47.5rem) and (max-height: 38rem) and (orientation: portrait) {
		:global(html:not(.flat)) {
			.lead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
			.under { bottom: var(--space-md); }
			label { margin-bottom: var(--space-2xs); }
		}
	}
	/* phones held sideways, and small windows: the headline and the buttons share a short screen */
	@media (scripting: enabled) and (max-height: 30rem) and (orientation: landscape) {
		:global(html:not(.flat)) {
			.open { padding-top: 72px; }
			h1 { max-width: 50%; font-size: min(5.8vw, 12.5svh); }
			h3 { font-size: min(7.6vw, 20svh); }
			.under { flex-direction: row; align-items: flex-end; bottom: var(--space-md); }
			.actions { width: auto; flex: none; }
			.try { position: relative; order: 0; width: min(50%, 22rem); }
			label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
			.try p { position: absolute; bottom: calc(100% + 6px); margin: 0; }
		}
	}
	@media (prefers-reduced-motion: reduce) { .spark::after { display: none !important; } }
</style>

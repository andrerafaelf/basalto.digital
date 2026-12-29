<script lang="ts">
	import { calm, onScroll, rise } from '#lib/motion/scroll.ts';
	import { clamp, smooth } from '#lib/motion/timing.ts';
	import { content } from '#lib/content/index.ts';
	import type { Lang } from '#lib/routes.ts';
	import small from './basalt-800.webp';
	import medium from './basalt-1280.webp';
	import large from './basalt-1920.webp';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].rock);

	/** The photo opens out from one point as it is reached. */
	function openOut(photo: HTMLElement) {
		if (calm()) return;
		const frame = photo.parentElement!;
		const img = photo.firstElementChild as HTMLElement;
		return onScroll(() => {
			const k = clamp((innerHeight - frame.getBoundingClientRect().top) / (innerHeight * 0.95));
			photo.style.clipPath = k < 1 ? `circle(${3 + smooth(k) * 80}% at 50% 50%)` : 'none';
			img.style.transform = `scale(${1.25 - k * 0.25})`;
		});
	}
</script>

<section id="porque">
	<figure><div class="photo" {@attach openOut}><img src={medium} srcset="{small} 800w, {medium} 1280w, {large} 1920w" sizes="(max-width: 47.5rem) max(100vw, 94svh), 100vw" alt={t.alt} loading="lazy" width="1920" height="1440" /></div></figure>
	<div class="container rise" {@attach rise}>
		<h2>{t.title}</h2>
		<p class="lead">{t.text}</p>
	</div>
</section>

<style>
	section { padding-top: var(--section-gap); }
	figure { position: relative; margin: 0; height: min(92svh, 860px); overflow: clip; }
	.photo { position: absolute; inset: 0; background: var(--color-paper-3); }
	img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 62%; }
	.container { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 6fr); gap: var(--space-2xl); align-items: baseline; padding-top: var(--space-xl); }
	.lead { color: var(--color-ink-2); }
	@media (max-width: 47.5rem) { .container { grid-template-columns: minmax(0, 1fr); gap: var(--space-sm); } figure { height: 70svh; } }
</style>

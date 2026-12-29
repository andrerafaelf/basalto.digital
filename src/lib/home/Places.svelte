<script lang="ts">
	import { calm, onScroll } from '#lib/motion/scroll.ts';
	import { clamp } from '#lib/motion/timing.ts';
	import { PLACES } from '#lib/places.ts';

	const rows = [0, 1].map((row) => PLACES.filter((_, i) => i % 2 === row));

	function slide(section: HTMLElement) {
		if (calm()) return;
		const [first, second] = section.children as unknown as HTMLElement[];
		return onScroll(() => {
			const { top, bottom, height } = section.getBoundingClientRect();
			if (bottom < -50 || top > innerHeight + 50) return;
			const k = clamp((innerHeight - top) / (innerHeight + height));
			first.style.translate = `${-k * 34}% 0`;
			second.style.translate = `${(k - 1) * 34}% 0`;
		});
	}
</script>

<!-- Decoration: the same names are in the list at the end of the page. -->
<section class="places" aria-hidden="true" {@attach slide}>
	{#each rows as row, r (r)}
		<div>
			{#each [...row, ...row] as p, i (i)}<span>{p.name}</span>{' '}{/each}
		</div>
	{/each}
</section>

<style>
	.places { overflow: clip; padding-block: var(--section-gap-s) 0; content-visibility: auto; contain-intrinsic-block-size: auto calc(2.12 * clamp(3rem, 8vw, 8.5rem)); }
	div { display: flex; gap: 0.32em; width: max-content; font-weight: 800; font-stretch: var(--wide); font-size: clamp(3rem, 8vw, 8.5rem); letter-spacing: -0.045em; line-height: 1.06; white-space: nowrap; }
	div + div { color: var(--color-muted); translate: -18% 0; }
	span { text-decoration: underline transparent 0.08em; text-underline-offset: 0.08em; transition: text-decoration-color var(--dur-short); }
	span:hover { text-decoration-color: var(--color-accent); }
</style>

<script lang="ts">
	import { calm, onScroll } from '#lib/motion/scroll.ts';
	import { clamp } from '#lib/motion/timing.ts';
	import { content } from '#lib/content/index.ts';
	import type { Lang } from '#lib/routes.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].price);
	const words = $derived(t.text.split(' '));
	/** How many words are inked in; all of them until the scroll takes over. */
	let inked = $state(Infinity);

	/** The words darken as they are read. */
	function read(p: HTMLElement) {
		if (calm()) return;
		return onScroll(() => {
			const { top, height } = p.getBoundingClientRect();
			inked = Math.ceil(clamp((innerHeight * 0.86 - top) / (height + innerHeight * 0.28)) * words.length);
		});
	}
</script>

<section id="preco">
	<div class="container">
		<h2>{t.title}</h2>
		<p class="big" {@attach read}>{#each words as word, i (i)}<span class={{ faint: i >= inked }}>{word}</span>{' '}{/each}</p>
	</div>
</section>

<style>
	section { padding-block: var(--section-gap-l) var(--section-gap); }
	.big { margin-top: var(--space-xl); max-width: 28ch; font-size: clamp(2.2rem, 5.8vw, 6rem); font-weight: 600; font-stretch: 106%; line-height: 1.02; letter-spacing: -0.045em; }
	.big span { transition: color 0.3s; }
	/* 3:1 against the paper, enough for text this large */
	.faint { color: #85898b; }
</style>

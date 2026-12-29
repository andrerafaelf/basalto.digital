<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import { choose, chosen } from '#lib/chosen.svelte.ts';
	import { content } from '#lib/content/index.ts';
	import { calm, onScroll } from '#lib/motion/scroll.ts';
	import { clamp } from '#lib/motion/timing.ts';
	import { PLACES, findPlace } from '#lib/places.ts';
	import type { Lang } from '#lib/routes.ts';
	import { emailLink, whatsappLink } from '#lib/site.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].close);
	const title = $derived(chosen.place ? t.titleIn(chosen.place) : t.title);
	// the last word keeps its question mark, whose dot is the grain
	const cut = $derived(title.lastIndexOf(' ') + 1);
	const whatsapp = $derived(whatsappLink(lang, chosen.place));
	const email = $derived(emailLink(lang, chosen.place));
	const names = PLACES.map((p) => p.name).sort((a, b) => a.localeCompare(b, 'pt'));

	// a place picked before the page had finished loading: read it now, before the list is set to `chosen`
	const early = typeof document === 'undefined' ? null : findPlace(document.querySelector<HTMLSelectElement>('#place')?.value ?? null);
	onMount(() => {
		if (early) choose(early);
	});

	/** The section stays on screen while its grain grows; without scripting it is orange from the start. */
	let pinned = $state(false);
	let wet = $state(true);
	function flood(screen: HTMLElement) {
		if (calm()) return;
		// a new title moves the question mark, so measure again
		void title;
		pinned = true;
		const measure = () => {
			if (!screen.isConnected) return;
			// on a short screen the content is taller: let it scroll up before it stays
			screen.parentElement!.style.setProperty('--over', `${Math.max(0, screen.offsetHeight - innerHeight)}px`);
			const grain = screen.querySelector('.grain')!.getBoundingClientRect();
			const box = screen.getBoundingClientRect();
			const k = clamp(-screen.parentElement!.getBoundingClientRect().top / (innerHeight * 0.85));
			const radius = grain.width / 2 + k ** 2.2 * Math.hypot(innerWidth, innerHeight) * 1.05;
			wet = k > 0.03;
			screen.style.setProperty('--clip', `circle(${radius}px at ${grain.left + grain.width / 2 - box.left}px ${grain.top + grain.height / 2 - box.top}px)`);
		};
		document.fonts.ready.then(measure);
		return onScroll(measure);
	}
</script>

<section id="contacto" class={{ pinned, wet }}>
	<div class="flood" {@attach flood}>
		<div class="container">
			<h2>{title.slice(0, cut)}<span class="last">{title.slice(cut)}<i class="grain"></i></span></h2>
			<div class="talk">
				<div class="where">
					<label for="place">{t.label}</label>
					<select id="place" value={chosen.place?.name ?? ''} onchange={(e) => choose(findPlace(e.currentTarget.value))}>
						<option value="">{t.choose}</option>
						{#each names as name (name)}<option>{name}</option>{/each}
					</select>
				</div>
				{#if whatsapp || email}
					<div class="actions">
						{#if whatsapp}<Button href={whatsapp}>WhatsApp</Button>{/if}
						{#if email}<Button href={email}>Email</Button>{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>
</section>

<style>
	/* the contact link lands where the whole screen shows */
	section { overflow: clip; scroll-margin-top: calc(-1 * var(--space-3xl)); }
	.flood { position: relative; display: grid; align-content: center; padding-block: var(--section-gap); }
	.flood::before { content: ''; position: absolute; inset: 0 0 auto; height: max(100%, 100lvh); background: var(--color-accent); clip-path: var(--clip, none); }
	.pinned { height: calc(210svh + var(--over, 0px)); }
	.pinned .flood { position: sticky; top: calc(-1 * var(--over, 0px)); min-height: 100svh; padding-block: var(--space-md); }
	.container { position: relative; z-index: var(--z-base); }
	section :global(:focus-visible) { outline-color: var(--color-ink); }
	h2 { max-width: 100%; font-size: clamp(min(2.9rem, 12.2vw), 9vw, 9.5rem); line-height: 0.94; letter-spacing: -0.05em; }
	.last { position: relative; white-space: nowrap; }
	.grain { position: absolute; right: 0.139em; bottom: 0.153em; width: 0.28em; height: 0.28em; border-radius: 50%; background: var(--color-accent); transition: background-color var(--dur-short); }
	.wet .grain { background: var(--color-ink); }
	.talk { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: var(--space-2xl); align-items: end; margin-top: var(--space-2xl); }
	label { display: block; margin-bottom: var(--space-xs); font-weight: 600; }
	select { width: 100%; min-height: 52px; padding: var(--space-sm) var(--space-lg); border: 2px solid var(--color-ink); border-radius: var(--radius-pill); background: transparent; color: var(--color-ink); font-weight: 600; }
	.actions { display: flex; flex-wrap: wrap; gap: var(--space-sm); }
	.actions :global(.btn) { min-width: 150px; }
	@media (scripting: none) { .where { display: none; } .talk { grid-template-columns: minmax(0, 1fr); } }
	@media (max-width: 60rem) { .talk { grid-template-columns: minmax(0, 1fr); gap: var(--space-xl); } }
	@media (max-width: 47.5rem) { .actions :global(.btn) { flex: 1 0 auto; } }
</style>

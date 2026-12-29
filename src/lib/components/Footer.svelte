<script lang="ts">
	import { chosen } from '#lib/chosen.svelte.ts';
	import { content } from '#lib/content/index.ts';
	import { PATHS, type Lang } from '#lib/routes.ts';
	import { SITE, emailLink, whatsappLink } from '#lib/site.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].footer);
	const services = $derived(content[lang].services.list);
	const whatsapp = $derived(whatsappLink(lang, chosen.place));
	const email = $derived(emailLink(lang, chosen.place));
</script>

<footer>
	<div class="container">
		<p class="about">{t.about}</p>
		<nav aria-label={SITE.name}>
			<a href={PATHS.sites[lang]}>{services[0].title}</a>
			<a href={PATHS.google[lang]}>{services[1].title}</a>
			<a href={PATHS.privacy[lang]}>{t.privacy}</a>
			{#if whatsapp}<a href={whatsapp}>WhatsApp</a>{/if}
			{#if email}<a href={email}>Email</a>{/if}
		</nav>
		{#if SITE.legalName}<p>{SITE.legalName}{#if SITE.taxNumber}, NIF {SITE.taxNumber}{/if}</p>{/if}
		{#if SITE.address}<p>{SITE.address}</p>{/if}
		{#if SITE.complaintsUrl}<p><a href={SITE.complaintsUrl}>Livro de Reclamações</a></p>{/if}
		<p>
			{t.photo}: <a href="https://commons.wikimedia.org/wiki/File:BasaltColumns_PortoSanto.JPG">Nmnogueira</a>
			(<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, Wikimedia Commons).
			{t.terrain}: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>.
		</p>
	</div>
</footer>

<style>
	footer { padding-block: var(--space-xl); background: var(--color-ink); color: var(--color-on-ink-2); font-size: var(--text-sm); }
	p { max-width: 75ch; }
	p + p { margin-top: var(--space-xs); }
	nav { display: flex; flex-wrap: wrap; gap: 0 var(--space-lg); margin-block: var(--space-md); }
	nav a { display: inline-flex; align-items: center; min-width: 44px; min-height: 44px; color: var(--color-paper); font-size: var(--text-md); text-underline-offset: 0.3em; }
	nav a:hover { text-decoration-color: var(--color-accent); text-decoration-thickness: 3px; }
	a:focus-visible { outline-color: var(--color-accent); }
</style>

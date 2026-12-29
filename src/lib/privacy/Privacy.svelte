<script lang="ts">
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { privacy } from '#lib/content/privacy.ts';
	import type { Lang } from '#lib/routes.ts';
	import { SITE } from '#lib/site.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(privacy[lang]);
</script>

<Header {lang} page="privacy" />
<main id="conteudo" class="container" tabindex="-1">
	<h1>{t.title}</h1>
	<p class="lead">{t.intro}</p>
	{#if !SITE.privacyReviewed}<p class="draft">{t.draft}</p>{/if}

	<section>
		<h2>{t.who.title}</h2>
		<div>
			<p>{t.who.text}</p>
			{#if SITE.legalName}<p>{SITE.legalName}{#if SITE.taxNumber}, {t.who.taxNumber} {SITE.taxNumber}{/if}</p>{/if}
			{#if SITE.address}<p>{SITE.address}</p>{/if}
			{#if SITE.complaintsUrl}<p><a href={SITE.complaintsUrl} hreflang="pt" lang="pt">Livro de Reclamações</a></p>{/if}
		</div>
	</section>
	{#each t.parts as part (part.title)}
		<section><h2>{part.title}</h2><div><p>{part.text}</p></div></section>
	{/each}
	<section>
		<h2>{t.yours.title}</h2>
		<div>
			<p>{t.yours.text}</p>
			{#if SITE.email}<p>{t.yours.write} <a href="mailto:{SITE.email}">{SITE.email}</a>.</p>{/if}
			<p>{t.yours.complain} <a href="https://www.cnpd.pt/">cnpd.pt</a>.</p>
		</div>
	</section>
</main>
<Footer {lang} />

<style>
	main { padding-block: var(--space-4xl) var(--section-gap); }
	h1 { font-size: clamp(2.6rem, 7.7vw, 7.1rem); line-height: 0.94; letter-spacing: -0.045em; }
	.lead { margin-top: var(--space-lg); max-width: 40ch; color: var(--color-ink-2); }
	.draft { width: fit-content; margin-top: var(--space-lg); padding: var(--space-sm) var(--space-md); border-radius: var(--radius-card); background: var(--color-accent-soft); color: var(--color-accent-soft-ink); font-weight: 600; }
	section { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: var(--space-md) var(--space-2xl); margin-top: var(--space-2xl); padding-top: var(--space-lg); border-top: var(--rule-hair) solid var(--color-rule); }
	h2 { font-size: var(--text-title); line-height: 1.2; }
	section p { font-size: var(--text-lg); line-height: 1.5; overflow-wrap: break-word; }
	section p + p { margin-top: var(--space-md); }
	@media (max-width: 60rem) { main { padding-top: var(--space-4xl); } section { grid-template-columns: minmax(0, 1fr); margin-top: var(--space-xl); } }
	@media (max-width: 47.5rem) { h1 { font-size: 13vw; } section p { font-size: var(--text-md); line-height: 1.55; } }
</style>

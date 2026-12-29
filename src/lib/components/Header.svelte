<script lang="ts">
	import { content } from '#lib/content/index.ts';
	import { PATHS, type Lang, type PageId } from '#lib/routes.ts';
	import { SITE } from '#lib/site.ts';

	let { lang, page }: { lang: Lang; page: PageId } = $props();
	const t = $derived(content[lang].nav);
	// the privacy page has no contact screen of its own
	const talk = $derived(page === 'privacy' ? `${PATHS.home[lang]}#contacto` : '#contacto');
</script>

<a class="skip" href="#conteudo">{t.skip}</a>
<header>
	<div class="container">
		<a class="mark" href={PATHS.home[lang]}>{SITE.name}<span class="grain"></span></a>
		<a class="link test" href="{PATHS.home[lang]}#testar">{t.test}</a>
		<a class="link" href={talk}>{t.talk}</a>
		<div class="lang">
			{#each ['pt', 'en'] as const as l (l)}
				{#if l === lang}
					<span class="current" aria-hidden="true">{l.toUpperCase()}</span>
				{:else}
					<a href={PATHS[page][l]} hreflang={l} lang={l}>
						{l.toUpperCase()}<span class="visually-hidden">: {t.otherLanguage}</span>
					</a>
				{/if}
			{/each}
		</div>
	</div>
</header>

<style>
	.skip { position: absolute; left: var(--space-md); top: var(--space-xs); z-index: var(--z-toast); padding: var(--space-sm); background: var(--color-paper); }
	.skip:not(:focus) { width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); }
	header { position: absolute; inset: 0 0 auto; z-index: var(--z-sticky-nav); }
	.container { display: flex; align-items: center; gap: var(--space-xl); min-height: 80px; }
	.mark { display: inline-flex; align-items: baseline; margin-right: auto; padding-block: var(--space-sm); font-weight: 800; font-stretch: var(--wide); font-size: var(--text-lg); letter-spacing: -0.03em; text-decoration: none; white-space: nowrap; }
	.grain { width: 0.28em; height: 0.28em; margin-left: 0.06em; border-radius: 50%; background: var(--color-accent); }
	.link { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; white-space: nowrap; }
	.link:hover, .lang a:hover { text-decoration: underline; text-decoration-color: var(--color-accent); text-decoration-thickness: 3px; }
	.lang { display: flex; font-size: var(--text-sm); }
	.lang > * { display: grid; place-content: center; min-width: 44px; min-height: 44px; text-decoration: none; }
	.lang a { color: var(--color-muted); font-weight: 400; }
	.current { font-weight: 600; }
	@media (max-width: 60rem) { .container { gap: var(--space-md); } .test { display: none; } }
	@media (max-width: 47.5rem) { .mark { font-size: var(--text-md); } .link { font-size: var(--text-sm); } }
	@media (max-width: 23rem) { .container { gap: var(--space-sm); } .current { display: none; } }
</style>

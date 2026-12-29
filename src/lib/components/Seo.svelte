<script lang="ts">
	import { HTML_LANG, PATHS, type Lang, type PageId } from '#lib/routes.ts';
	import { businessData, seo, shareImage } from '#lib/seo.ts';
	import { ORIGIN, SITE } from '#lib/site.ts';

	let { lang, page }: { lang: Lang; page: PageId } = $props();
	const t = $derived(seo[lang][page]);
	const address = $derived(ORIGIN + PATHS[page][lang]);
	// "<" is escaped so no text can ever end the script early
	const data = $derived(JSON.stringify(businessData(lang)).replaceAll('<', '\\u003c'));
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
	<link rel="canonical" href={address} />
	<link rel="alternate" hreflang={HTML_LANG.pt} href={ORIGIN + PATHS[page].pt} />
	<link rel="alternate" hreflang={HTML_LANG.en} href={ORIGIN + PATHS[page].en} />
	<link rel="alternate" hreflang="x-default" href={ORIGIN + PATHS[page].en} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE.name} />
	<meta property="og:title" content={t.title} />
	<meta property="og:description" content={t.description} />
	<meta property="og:url" content={address} />
	<meta property="og:locale" content={lang === 'pt' ? 'pt_PT' : 'en_GB'} />
	<meta property="og:locale:alternate" content={lang === 'pt' ? 'en_GB' : 'pt_PT'} />
	<meta property="og:image" content={shareImage(lang)} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={lang === 'pt' ? 'A ilha da Madeira desenhada em areia preta, com um grão cor de laranja' : 'The island of Madeira drawn in black sand, with one orange grain'} />
	<meta name="twitter:card" content="summary_large_image" />
	{@html `<script type="application/ld+json">${data}<\/script>`}
</svelte:head>

<script lang="ts">
	import '#lib/styles/tokens.css';
	import '#lib/styles/base.css';
	import archivo from '#lib/styles/archivo.woff2';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { HTML_LANG, langOf, pageOf } from '#lib/routes.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const lang = $derived(langOf(page.url.pathname));
	const id = $derived(pageOf(page.url.pathname));

	// the server writes this into the page; moving between languages has to update it
	$effect(() => {
		document.documentElement.lang = HTML_LANG[lang];
	});

	// tells app.html that the scripts arrived
	onMount(() => document.documentElement.classList.add('started'));
</script>

<svelte:head>
	<link rel="preload" href={archivo} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{#if id}<Seo {lang} page={id} />{/if}
{@render children()}

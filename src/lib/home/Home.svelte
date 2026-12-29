<script lang="ts">
	import { onMount } from 'svelte';
	import { restoreChoice } from '#lib/chosen.svelte.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import type { Lang } from '#lib/routes.ts';
	import Close from './Close.svelte';
	import Found from './Found.svelte';
	import Places from './Places.svelte';
	import Price from './Price.svelte';
	import Rock from './Rock.svelte';
	import SiteTest from './SiteTest.svelte';
	import Story from './Story.svelte';

	let { lang }: { lang: Lang } = $props();
	let siteTest: SiteTest;
	onMount(restoreChoice);
</script>

<Header {lang} page="home" />
<main id="conteudo" tabindex="-1">
	<Story {lang} ontest={(address) => siteTest.start(address)} />
	<Places />
	<Found {lang} />
	<Rock {lang} />
	<SiteTest {lang} bind:this={siteTest} />
	<Price {lang} />
	<Close {lang} />
</main>
<Footer {lang} />

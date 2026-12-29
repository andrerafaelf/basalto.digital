<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { SITE } from '#lib/site.ts';
</script>

<svelte:head>
	<title>Página não encontrada | {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="container">
	<div>
		<h1>Esta página não existe<span class="grain" aria-hidden="true"></span></h1>
		<Button href="/">Ir para o início</Button>
	</div>
	<div lang="en">
		<p class="second">This page doesn’t exist.</p>
		<Button href="/en/" quiet>Go to the home page</Button>
	</div>
</main>

<style>
	main { display: grid; align-content: center; gap: var(--space-2xl); min-height: 100svh; padding-block: var(--space-xl); }
	h1 { max-width: 12ch; margin-bottom: var(--space-xl); font-size: clamp(2.6rem, 10vw, 9rem); line-height: 0.94; letter-spacing: -0.05em; }
	/* the full stop is the grain, and it drops in */
	.grain { display: inline-block; width: 0.22em; height: 0.22em; margin-left: 0.05em; border-radius: 50%; background: var(--color-accent); animation: drop 0.9s 0.2s cubic-bezier(0.34, 1.4, 0.64, 1) backwards; }
	.second { margin-bottom: var(--space-md); font-size: var(--text-lead); }
	@keyframes drop { from { transform: translateY(-100vh); } }
</style>

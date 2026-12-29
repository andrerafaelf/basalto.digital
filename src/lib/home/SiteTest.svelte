<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import { chosen } from '#lib/chosen.svelte.ts';
	import { calm, rise } from '#lib/motion/scroll.ts';
	import { clamp } from '#lib/motion/timing.ts';
	import { content } from '#lib/content/index.ts';
	import { PSI_KEY, parseAddress, testSite, type Fix } from '#lib/psi.ts';
	import type { Lang } from '#lib/routes.ts';
	import { whatsappLink } from '#lib/site.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].test);

	const EXAMPLE = 41;
	/** Until scripting runs, sending the form would only reload the page. */
	let ready = $state(false);
	onMount(() => void (ready = true));
	let address = $state('');
	let input = $state<HTMLInputElement>();
	let message = $state('');
	let wrong = $state(false);
	let failed = $state(false);
	let result = $state<{ score: number; fixes: Fix[] } | null>(null);
	/** What the ring shows; it counts up to the score. */
	let shown = $state(EXAMPLE);
	let counting = 0;
	let current: AbortController | undefined;

	const fixes = $derived(result ? (result.fixes.length ? result.fixes.map((f) => t.fixes[f]) : [t.nothingUrgent]) : t.example.fixes);
	const whatsapp = $derived(whatsappLink(lang, chosen.place));

	function countTo(score: number) {
		cancelAnimationFrame(counting);
		if (calm()) return void (shown = score);
		const start = performance.now();
		const step = (now: number) => {
			const k = clamp((now - start) / 1500);
			shown = score * (1 - (1 - k) ** 4);
			if (k < 1) counting = requestAnimationFrame(step);
		};
		counting = requestAnimationFrame(step);
	}
	function countWhenSeen(ring: HTMLElement) {
		const watch = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				watch.disconnect();
				countTo(result?.score ?? EXAMPLE);
			},
			{ threshold: 0.5 }
		);
		watch.observe(ring);
		return () => {
			watch.disconnect();
			cancelAnimationFrame(counting);
			current?.abort();
		};
	}

	/** Back to the example, so an old score never stands under a newer answer. */
	function forget() {
		cancelAnimationFrame(counting);
		result = null;
		shown = EXAMPLE;
	}
	async function onsubmit(e: SubmitEvent) {
		e.preventDefault();
		current?.abort();
		failed = false;
		const url = parseAddress(address);
		wrong = !url;
		if (!url) {
			forget();
			message = t.badAddress;
			input?.focus();
			return;
		}
		const mine = (current = new AbortController());
		const typed = address.trim().replace(/^https?:\/\//i, '');
		message = t.running;
		const answer = await testSite(url, lang, mine.signal).catch(() => null);
		// null: a newer test has taken over
		if (!answer || mine !== current) return;
		if (answer.ok) {
			result = answer;
			message = t.result(typed, answer.score);
			countTo(answer.score);
		} else {
			forget();
			failed = true;
			message = t.errors[answer.reason];
		}
	}
</script>

<section id="testar">
	<div class="container">
		<div class="rise" {@attach rise}>
			<h2>{t.title}</h2>
			<p class="lead">{t.lead}</p>
			{#if PSI_KEY}
			<form novalidate {onsubmit}>
				<label for="address">{t.label}</label>
				<div class="field">
					<input id="address" bind:this={input} bind:value={address} aria-invalid={wrong} type="url" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" aria-describedby="to-google" placeholder={t.placeholder} />
					<Button disabled={!ready}>{t.button}</Button>
				</div>
				<p class="note" id="to-google">{t.sentToGoogle}</p>
				<p role="status">{message}</p>
				{#if failed && whatsapp}<Button href={whatsapp}>WhatsApp</Button>{/if}
			</form>
			{/if}
		</div>
		<div>
			<div class="score" {@attach countWhenSeen}>
				<svg viewBox="0 0 200 200" aria-hidden="true">
					<circle cx="100" cy="100" r="92" />
					<circle class="arc" cx="100" cy="100" r="92" pathLength="100" stroke-dasharray="{shown} 100" />
				</svg>
				<strong aria-hidden="true">{Math.round(shown)}</strong>
			</div>
			<ul>
				{#each fixes as fix (fix)}<li>{fix}</li>{/each}
			</ul>
			{#if !result}<p class="note">{t.example.note}</p>{/if}
		</div>
	</div>
</section>

<style>
	section { margin-top: var(--section-gap); padding-block: var(--section-gap-s); background: var(--color-ink); color: var(--color-paper); --btn-bg: var(--color-paper); --btn-ink: var(--color-ink); }
	section :global(:focus-visible) { outline-color: var(--color-accent); }
	.container { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: var(--space-2xl); align-items: start; }
	.lead { margin: var(--space-lg) 0 var(--space-xl); color: var(--color-on-ink-2); }
	label { display: block; margin-bottom: var(--space-xs); font-weight: 600; }
	.field { display: flex; gap: var(--space-xs); }
	input { flex: 1; min-width: 0; min-height: 52px; padding: var(--space-sm) var(--space-lg); border: var(--rule-hair) solid var(--color-on-ink-2); border-radius: var(--radius-pill); background: var(--color-ink); color: var(--color-paper); }
	input::placeholder { color: var(--color-on-ink-2); opacity: 1; }
	input[aria-invalid='true'] { border-color: var(--color-accent); }
	[role='status'] { min-height: 3em; margin-top: var(--space-sm); }
	.note { margin-top: var(--space-md); font-size: var(--text-sm); color: var(--color-on-ink-2); }
	.score { position: relative; width: min(100%, 420px); }
	svg { width: 100%; height: auto; transform: rotate(-90deg); }
	circle { fill: none; stroke: var(--color-ink-rule); stroke-width: 5; }
	.arc { stroke: var(--color-accent); stroke-width: 9; stroke-linecap: round; }
	strong { position: absolute; inset: 0; display: grid; place-content: center; font-weight: 800; font-stretch: var(--wide); font-size: clamp(5rem, 11vw, 9.5rem); letter-spacing: -0.06em; line-height: 1; font-variant-numeric: tabular-nums; }
	ul { margin: var(--space-xl) 0 0; padding: 0; list-style: none; }
	li { padding-block: var(--space-md); border-bottom: var(--rule-hair) solid var(--color-ink-rule); font-size: var(--text-lead); line-height: 1.35; overflow-wrap: anywhere; }
	@media (scripting: none) { form { display: none; } }
	@media (max-width: 60rem) { .container { grid-template-columns: minmax(0, 1fr); gap: var(--space-xl); } }
	@media (max-width: 47.5rem) { .field { flex-direction: column; } .score { width: min(72%, 260px); } strong { font-size: 4.5rem; } }
</style>

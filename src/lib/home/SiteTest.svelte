<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import { chosen } from '#lib/chosen.svelte.ts';
	import { calm, rise } from '#lib/motion/scroll.ts';
	import { clamp } from '#lib/motion/timing.ts';
	import { content } from '#lib/content/index.ts';
	import { PSI_KEY, parseAddress, testSite, type Found } from '#lib/psi.ts';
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
	let result = $state<{ score: number; wait?: number; fixes: Found[] } | null>(null);
	/** What the ring shows; it counts up to the score. */
	let shown = $state(EXAMPLE);
	let counting = 0;
	/** Google gives no progress, so while testing the ring turns and counts the seconds. */
	let stage = $state<'example' | 'running' | 'done'>('example');
	let tested = $state('');
	let testing = '';
	let seconds = $state(0);
	let clock: ReturnType<typeof setInterval> | undefined;
	let form = $state<HTMLFormElement>();
	let panel = $state<HTMLElement>();
	const heading = $derived(stage === 'running' ? t.testingAddress(tested) : stage === 'done' && result ? t.done(tested) : t.example.title);
	let current: AbortController | undefined;

	const factOf = ({ id, amount }: Found) => (amount && id in t.facts ? t.here + t.facts[id as keyof typeof t.facts](amount) : '');
	const fixes = $derived<string[][]>(result ? (result.fixes.length ? result.fixes.map((f) => [...t.fixes[f.id], factOf(f)]) : [t.nothingUrgent]) : t.example.fixes);
	const slowness = $derived(stage === 'done' && result?.wait ? t.time(result.wait) : '');
	const whatsapp = $derived(whatsappLink(lang, chosen.place));
	/** Slow, average or fast, as Google divides it. */
	const band = $derived(((score) => (score >= 90 ? 2 : score >= 50 ? 1 : 0))(result?.score ?? EXAMPLE));
	const says = $derived(stage === 'running' ? t.waiting : result ? t.verdicts[band] : t.example.says);
	const listTitle = $derived(result && band === 2 && !result.fixes.some((f) => f.id === 'hidden') ? t.polish : t.fixFirst);
	const talk = $derived(result && whatsappLink(lang, chosen.place, undefined, t.askAbout(tested, result.score)));

	function enter(next: typeof stage) {
		clearInterval(clock);
		stage = next;
		if (next !== 'running') testing = '';
	}
	async function wait() {
		cancelAnimationFrame(counting);
		enter('running');
		const begun = Date.now();
		seconds = 0;
		clock = setInterval(() => (seconds = Math.floor((Date.now() - begun) / 1000)), 250);
		// on a phone the ring is further down, behind the keyboard
		input?.blur();
		await tick();
		const down = panel?.getBoundingClientRect().top ?? 0;
		// from the first screen it is a long way: jump, or the whole story flashes past
		if (down > innerHeight * 0.4) panel?.scrollIntoView({ block: 'start', behavior: calm() || down > innerHeight * 2 ? 'auto' : 'smooth' });
	}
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
				if (stage !== 'running') countTo(result?.score ?? EXAMPLE);
			},
			{ threshold: 0.5 }
		);
		watch.observe(ring);
		return () => {
			watch.disconnect();
			cancelAnimationFrame(counting);
			clearInterval(clock);
			current?.abort();
		};
	}

	/** Back to the example, so an old score never stands under a newer answer. */
	function forget() {
		cancelAnimationFrame(counting);
		enter('example');
		result = null;
		shown = EXAMPLE;
	}
	function again() {
		address = '';
		form?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
		input?.focus({ preventScroll: true });
	}
	/** Tests an address typed somewhere else on the page. */
	export function start(typed: string) {
		address = typed;
		void check();
	}
	function onsubmit(e: SubmitEvent) {
		e.preventDefault();
		void check();
	}
	async function check() {
		const url = parseAddress(address);
		// pressed again while the same address is being tested
		if (url && url.href === testing) return;
		current?.abort();
		failed = false;
		wrong = !url;
		if (!url) {
			forget();
			message = t.badAddress;
			input?.focus();
			return;
		}
		const mine = (current = new AbortController());
		tested = address.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
		void wait();
		testing = url.href;
		message = t.running;
		const answer = await testSite(url, lang, mine.signal).catch(() => null);
		// null: a newer test has taken over
		if (!answer || mine !== current) return;
		if (answer.ok) {
			result = answer;
			message = [t.result(tested, answer.score), answer.wait ? t.time(answer.wait) : ''].join(' ').trim();
			enter('done');
			countTo(answer.score);
		} else {
			forget();
			failed = true;
			message = t.errors[answer.reason];
			// once the message is in place: Safari drops a scroll when the page changes height under it
			await tick();
			if (mine !== current) return;
			if (form && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
		}
	}
</script>

<section id="testar" data-stage={stage}>
	<div class="container">
		<div class="rise" {@attach rise}>
			<h2>{t.title}</h2>
			<p class="lead">{t.lead}</p>
			{#if PSI_KEY}
			<form novalidate bind:this={form} {onsubmit}>
				<label for="address">{t.label}</label>
				<div class="field">
					<input id="address" bind:this={input} bind:value={address} aria-invalid={wrong} type="url" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" aria-describedby="to-google" placeholder={t.placeholder} />
					<Button disabled={!ready}>{stage === 'running' ? t.testing : t.button}</Button>
				</div>
				<p class="note" id="to-google">{t.sentToGoogle}</p>
				<p role="status">{message}</p>
				{#if failed && whatsapp}<Button href={whatsapp}>WhatsApp</Button>{/if}
			</form>
			{/if}
		</div>
		<div class="panel" bind:this={panel}>
			<p class="stage">{heading}</p>
			<div class="sum">
			<div class="score" {@attach countWhenSeen}>
				<svg viewBox="0 0 200 200" aria-hidden="true">
					<circle cx="100" cy="100" r="92" />
					<circle class="arc" cx="100" cy="100" r="92" pathLength="100" stroke-dasharray="{stage === 'running' ? 22 : shown} 100" />
				</svg>
				<strong aria-hidden="true">{stage === 'running' ? `${seconds} s` : Math.round(shown)}</strong>
				<small aria-hidden="true">{t.outOf}</small>
			</div>
			<div class="says">
				<p class="verdict">{says[0]}</p>
				{#if slowness}<p class="time">{slowness}</p>{/if}
				<p class="means">{says[1]}</p>
				<div class="scale">
					<p>{t.scale}</p>
					{#each t.bands as [name, range], i (name)}<span aria-current={i === band ? 'true' : undefined}><b>{name}</b> {range}</span>{/each}
				</div>
			</div>
			</div>
			<p class="todo" hidden={result?.fixes.length === 0}>{listTitle}</p>
			<ul>
				{#each fixes as [problem, meaning, fact] (problem)}<li><b>{problem}</b><span>{meaning}</span>{#if fact}<span class="fact">{fact}</span>{/if}</li>{/each}
			</ul>
			{#if stage === 'done'}
				<div class="next">
					{#if talk}<Button href={talk}>{t.talk}</Button>{/if}
					<button type="button" class="again" onclick={again}>{t.again}</button>
				</div>
			{/if}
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
	/* while testing and when done, the ring says it instead */
	:is([data-stage='running'], [data-stage='done']) [role='status'] { position: absolute; width: 1px; height: 1px; min-height: 0; overflow: hidden; clip-path: inset(50%); }
	.stage { margin-bottom: var(--space-lg); font-weight: 700; font-size: clamp(1.25rem, 2vw, 1.75rem); line-height: 1.2; letter-spacing: -0.02em; overflow-wrap: anywhere; }
	[data-stage='example'] .stage { color: var(--color-on-ink-2); }
	/* a tick, so the end can't be missed */
	[data-stage='done'] .stage::before { content: ''; display: inline-block; width: 0.38em; height: 0.72em; margin: 0 0.55em 0.08em 0.2em; border: solid var(--color-accent); border-width: 0 0.17em 0.17em 0; transform: rotate(42deg); }
	.panel { container-type: inline-size; }
	.sum { display: grid; gap: 24px 40px; align-items: start; }
	@container (min-width: 34rem) { .sum { grid-template-columns: minmax(0, 260px) minmax(0, 1fr); } }
	.says { min-height: 13.5rem; }
	.verdict { font-weight: 800; font-stretch: var(--wide); font-size: clamp(1.5rem, 2.2vw, 2rem); line-height: 1.12; letter-spacing: -0.03em; text-wrap: balance; }
	.time { margin-top: 12px; font-weight: 600; font-size: 1.125rem; text-wrap: pretty; }
	.means { margin-top: 10px; font-size: 1.125rem; text-wrap: pretty; }
	.scale { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 6px; margin-top: 24px; color: var(--color-on-ink-2); font-size: 0.875rem; line-height: 1.3; }
	.scale p { grid-column: 1 / -1; }
	.scale span { padding-top: 8px; border-top: 6px solid var(--color-ink-rule); }
	.scale b { display: block; font-weight: 600; }
	.scale [aria-current] { border-color: var(--color-accent); color: var(--color-paper); }
	.todo { margin-top: 32px; font-weight: 700; font-size: 1.25rem; }
	.next { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; margin-top: 28px; }
	.again { min-height: 44px; padding: 0; border: 0; background: none; color: var(--color-paper); font: inherit; text-decoration: underline; text-underline-offset: 0.3em; cursor: pointer; }
	.again:hover { text-decoration: underline var(--color-accent) 3px; }
	/* hidden parts keep their room, so the page doesn't jump */
	[data-stage='running'] :is(ul, .todo, small) { display: block !important; visibility: hidden; }
	[data-stage='running'] .scale { visibility: hidden; }
	[data-stage='running'] { --btn-bg: var(--color-ink-rule); --btn-ink: var(--color-paper); }
	[data-stage='running'] strong { font-size: 3.5rem; }
	@media (prefers-reduced-motion: no-preference) {
		[data-stage='running'] svg { animation: turn 1.1s linear infinite; }
		[data-stage='done'] .score { animation: land 0.5s ease-out; }
		[data-stage='done'] :is(li, .todo, .next) { animation: up 0.5s 0.9s ease-out backwards; }
		[data-stage='done'] li:nth-child(2) { animation-delay: 1.05s; }
		[data-stage='done'] li:nth-child(3) { animation-delay: 1.2s; }
	}
	@keyframes turn { from { transform: rotate(-90deg); } to { transform: rotate(270deg); } }
	@keyframes land { 40% { transform: scale(1.05); } }
	@keyframes up { from { opacity: 0; transform: translateY(12px); } }
	.note { margin-top: var(--space-md); font-size: var(--text-sm); color: var(--color-on-ink-2); }
	.score { position: relative; width: min(100%, 260px); }
	svg { width: 100%; height: auto; transform: rotate(-90deg); }
	circle { fill: none; stroke: var(--color-ink-rule); stroke-width: 5; }
	.arc { stroke: var(--color-accent); stroke-width: 9; stroke-linecap: round; }
	strong { position: absolute; inset: 0; display: grid; place-content: center; font-weight: 800; font-stretch: var(--wide); font-size: 5rem; letter-spacing: -0.06em; line-height: 1; font-variant-numeric: tabular-nums; }
	small { position: absolute; inset: 68% 0 auto; text-align: center; color: var(--color-on-ink-2); font-size: 1rem; line-height: 1; }
	ul { margin: 0; padding: 0; list-style: none; }
	li { padding-block: 16px; border-bottom: 1px solid var(--color-ink-rule); overflow-wrap: anywhere; }
	li b, li span { display: block; }
	li b { font-weight: 600; font-size: 1.125rem; line-height: 1.35; }
	li span { margin-top: 4px; color: var(--color-on-ink-2); }
	li .fact { color: var(--color-paper); font-weight: 600; }
	@media (scripting: none) { form { display: none; } }
	@media (max-width: 60rem) { .container { grid-template-columns: minmax(0, 1fr); gap: var(--space-xl); } }
	@media (max-width: 47.5rem) { .field { flex-direction: column; } .score { width: min(64%, 220px); } strong { font-size: 4.25rem; } [data-stage='running'] strong { font-size: 3rem; } .stage { min-height: 2.4em; margin-bottom: 12px; } }
</style>

<script lang="ts">
	import { calm, rise } from '#lib/motion/scroll.ts';
	import { content } from '#lib/content/index.ts';
	import type { Lang } from '#lib/routes.ts';

	let { lang }: { lang: Lang } = $props();
	const t = $derived(content[lang].found);
	const uid = $props.id();

	let after = $state(false);
	let used = false;
	/** Set once scripting runs; until then both columns of answers are readable. */
	let live = $state(false);
	const buttons: HTMLButtonElement[] = [];

	function set(value: boolean) {
		used = true;
		after = value;
	}
	function onkeydown(e: KeyboardEvent) {
		if (!/^Arrow/.test(e.key)) return;
		e.preventDefault();
		set(!after);
		buttons[Number(after)].focus();
	}
	/** Shows the difference once, unless the visitor got there first. */
	function flipOnce(list: HTMLElement) {
		live = true;
		let timer = 0;
		const watch = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				watch.disconnect();
				timer = window.setTimeout(() => {
					if (!used) after = true;
				}, 1300);
			},
			{ threshold: 0.6 }
		);
		if (!calm()) watch.observe(list);
		return () => {
			clearTimeout(timer);
			watch.disconnect();
		};
	}
</script>

<section id="encontrar">
	<div class={["container", { live, after }]}>
		<div class="rise" {@attach rise}>
			<h2>{t.title}</h2>
			<p class="lead">{t.lead}</p>
			<div class="switch" role="radiogroup" aria-label={t.switchLabel} aria-controls={uid}>
				{#each [t.before, t.after] as name, i (i)}
					<button role="radio" aria-checked={after === (i === 1)} tabindex={after === (i === 1) ? 0 : -1} onclick={() => set(i === 1)} {onkeydown} bind:this={buttons[i]}>{name}</button>
				{/each}
			</div>
		</div>
		<div>
			<dl id={uid} {@attach flipOnce}>
				{#each t.rows as row, i (i)}
					<div style="--i: {i}">
						<dt>{row.label}</dt>
						<dd class="flip"><span aria-hidden={live && after}>{row.before}</span><span aria-hidden={live && !after}>{row.after}</span></dd>
						<dd class="dot" aria-hidden="true"></dd>
					</div>
				{/each}
			</dl>
			<p class="note">{t.note}</p>
		</div>
	</div>
</section>

<style>
	section { padding-top: var(--section-gap); }
	.container { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-2xl); align-items: start; }
	.lead { margin: var(--space-lg) 0 var(--space-xl); color: var(--color-ink-2); }
	dl { margin: 0; }
	dl > div { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) auto; gap: var(--space-lg); align-items: center; min-height: 92px; border-bottom: var(--rule-hair) solid var(--color-rule); }
	dt { font-weight: 800; font-stretch: var(--wide); font-size: clamp(1.5rem, 2.4vw, 2.25rem); letter-spacing: -0.035em; line-height: 1.1; }
	dd { margin: 0; }
	.flip { display: grid; overflow: clip; }
	.flip span + span { font-weight: 600; }
	.dot { width: 22px; height: 22px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--color-muted); }
	.note { margin-top: var(--space-md); font-size: var(--text-sm); color: var(--color-muted); }
	@media (max-width: 60rem) { .container { grid-template-columns: minmax(0, 1fr); gap: var(--space-xl); } }
	@media (max-width: 47.5rem) {
		dl > div { grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-2xs) var(--space-md); padding-block: var(--space-md); }
		.flip { grid-column: 1; }
		.dot { grid-column: 2; grid-row: 1 / span 2; }
	}
	.switch { position: relative; display: none; grid-template-columns: 1fr 1fr; padding: var(--space-2xs); border-radius: var(--radius-pill); background: var(--color-paper-3); }
	.live .switch { display: inline-grid; }
	.switch::before { content: ''; position: absolute; inset: var(--space-2xs) 50% var(--space-2xs) var(--space-2xs); border-radius: var(--radius-pill); background: var(--color-ink); transition: transform var(--dur-long) var(--ease-out), background-color var(--dur-long); }
	.after .switch::before { transform: translateX(100%); background: var(--color-accent); }
	button { position: relative; min-height: 48px; padding: var(--space-xs) var(--space-lg); border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--color-ink-2); font-weight: 600; white-space: nowrap; cursor: pointer; transition: color var(--dur-short); }
	button[aria-checked='true'] { color: var(--color-paper); }
	.after button[aria-checked='true'] { color: var(--color-accent-ink); }
	.live .flip span { grid-area: 1 / 1; align-self: center; transition: transform 0.55s var(--ease-out), opacity 0.3s; transition-delay: calc(var(--i) * 60ms); }
	.live .flip span + span, .live.after .flip span { opacity: 0; }
	.live .flip span + span { transform: translateY(130%); }
	.live.after .flip span { transform: translateY(-130%); }
	.live.after .flip span + span { opacity: 1; transform: none; }
	.dot::after { content: ''; display: block; width: 100%; height: 100%; border-radius: 50%; background: var(--color-accent); transform: scale(0); transition: transform 0.5s var(--ease-out); transition-delay: calc(var(--i) * 60ms); }
	.after .dot::after { transform: none; }
	@media (max-width: 47.5rem) { button { padding-inline: var(--space-md); } }
</style>

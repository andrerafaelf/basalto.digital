<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		href?: string;
		quiet?: boolean;
		disabled?: boolean;
		children: Snippet;
	}
	let { href, quiet = false, disabled = false, children }: Props = $props();
</script>

{#if href}
	<a class={['btn', { quiet }]} {href}>{@render children()}</a>
{:else}
	<button class={['btn', { quiet }]} {disabled}>{@render children()}</button>
{/if}

<style>
	.btn {
		position: relative; isolation: isolate; overflow: hidden;
		display: inline-flex; align-items: center; justify-content: center; gap: var(--space-sm);
		min-height: 52px; padding: var(--space-sm) var(--space-lg);
		border: 0; border-radius: var(--radius-pill);
		background: var(--btn-bg, var(--color-ink)); color: var(--btn-ink, var(--color-paper));
		font-weight: 600; line-height: 1.2; text-decoration: none; white-space: nowrap; cursor: pointer;
		transition: color var(--dur-short) var(--ease-out);
	}
	/* the button holds a grain; pointing at it lets the grain fill the button */
	.btn::before {
		content: ''; flex-shrink: 0; z-index: -1; width: 10px; height: 10px; border-radius: 50%;
		background: var(--btn-grain, var(--color-accent)); transition: transform 0.6s var(--ease-out);
	}
	.btn:hover, .btn:focus-visible { color: var(--color-accent-ink); }
	.btn:hover::before, .btn:focus-visible::before { transform: scale(60); }
	.btn:active { transform: translateY(1px); }
	.quiet { background: var(--color-paper-2); color: var(--color-ink); box-shadow: inset 0 0 0 2px var(--color-ink); }
	.quiet::before { position: absolute; left: 50%; top: 50%; translate: -50% -50%; transform: scale(0); }
	.btn[disabled] { background: var(--color-ink-rule); color: var(--color-on-ink-2); cursor: progress; }
	.btn[disabled]::before { transform: none; }
	@media (max-width: 47.5rem) { .btn { padding-inline: var(--space-sm); } }
</style>

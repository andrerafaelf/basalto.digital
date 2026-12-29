export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `fn` now, and at most once per frame while scrolling or resizing. Returns a function that stops it. */
export function onScroll(fn: () => void): () => void {
	let queued = 0;
	const queue = () => {
		queued ||= requestAnimationFrame(() => {
			queued = 0;
			fn();
		});
	};
	addEventListener('scroll', queue, { passive: true });
	addEventListener('resize', queue);
	fn();
	return () => {
		cancelAnimationFrame(queued);
		removeEventListener('scroll', queue);
		removeEventListener('resize', queue);
	};
}

export function whenIdle(fn: () => void): void {
	if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 1500 });
	else setTimeout(fn, 200);
}

/** Lets a heading rise into view the first time it is reached. Only hides what is still below the screen. */
export function rise(node: HTMLElement): () => void {
	if (calm() || node.getBoundingClientRect().top < innerHeight) return () => {};
	node.classList.add('waiting');
	const watch = new IntersectionObserver(
		([e]) => {
			if (!e.isIntersecting) return;
			node.classList.remove('waiting');
			watch.disconnect();
		},
		{ rootMargin: '0px 0px -8% 0px' }
	);
	watch.observe(node);
	return () => watch.disconnect();
}

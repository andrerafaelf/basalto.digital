import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit only allows the scripts it writes itself; this is the one in app.html
const inline = /<script>([^]*?)<\/script>/.exec(readFileSync('src/app.html', 'utf8').replaceAll('\r\n', '\n'))![1];
const inlineHash = `sha256-${createHash('sha256').update(inline).digest('base64')}` as const;

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: { runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true) },
			adapter: adapter(),
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['none'],
					'script-src': ['self', inlineHash],
					'connect-src': ['self', 'https://www.googleapis.com'],
					'style-src': ['self'],
					// style attributes only, which SvelteKit itself writes; style sheets still have to be ours
					'style-src-attr': ['unsafe-inline'],
					'font-src': ['self'],
					'img-src': ['self', 'data:'],
					'worker-src': ['self'],
					'base-uri': ['none'],
					'form-action': ['self']
				}
			},
			paths: { relative: false, origin: 'https://basalto.digital' }
		})
	],
	test: { include: ['tests/unit/**/*.test.ts'] }
});

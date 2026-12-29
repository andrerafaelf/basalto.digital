import type { Place } from '#lib/places.ts';
import type { Fix, Measured } from '#lib/psi.ts';

export type ServiceScene = 'site' | 'google' | 'social' | 'brand' | 'ads';
export type TestError = 'unreachable' | 'timeout' | 'limit' | 'no-key';

/** Something short, and what it means in a sentence. */
export type Explained = [short: string, long: string];

export interface Content {
	nav: { skip: string; test: string; talk: string; otherLanguage: string };
	hero: { lines: [string, string]; lead: string; talk: string; test: string; question: string; free: string; sent: string };
	services: { title: string; list: { scene: ServiceScene; title: string; text: string }[] };
	found: {
		title: string;
		lead: string;
		switchLabel: string;
		before: string;
		after: string;
		note: string;
		rows: { label: string; before: string; after: string }[];
	};
	rock: { title: string; text: string; alt: string };
	test: {
		title: string;
		lead: string;
		label: string;
		placeholder: string;
		button: string;
		sentToGoogle: string;
		example: { title: string; says: Explained; fixes: Explained[] };
		waiting: Explained;
		/** Slow, average and fast. */
		verdicts: [Explained, Explained, Explained];
		outOf: string;
		scale: string;
		/** A name and its range, for slow, average and fast. */
		bands: [Explained, Explained, Explained];
		talk: string;
		again: string;
		askAbout: (address: string, score: number) => string;
		fixFirst: string;
		/** Instead of fixFirst when the site is already fast. */
		polish: string;
		testing: string;
		testingAddress: (address: string) => string;
		done: (address: string) => string;
		running: string;
		result: (address: string, score: number) => string;
		badAddress: string;
		nothingUrgent: Explained;
		fixes: Record<Fix, Explained>;
		/** How long the main content takes to appear, in milliseconds. */
		time: (ms: number) => string;
		/** Goes before a figure measured on the tested site. */
		here: string;
		facts: Record<Measured, (amount: number) => string>;
		errors: Record<TestError, string>;
	};
	price: { title: string; text: string };
	close: {
		title: string;
		titleIn: (p: Place) => string;
		message: (p: Place | null) => string;
		label: string;
		choose: string;
	};
	footer: { about: string; privacy: string; photo: string; terrain: string };
}

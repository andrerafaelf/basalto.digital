import type { Place } from '#lib/places.ts';
import type { Fix } from '#lib/psi.ts';

export type ServiceScene = 'site' | 'google' | 'social' | 'brand' | 'ads';
export type TestError = 'unreachable' | 'timeout' | 'limit' | 'no-key';

export interface Content {
	nav: { skip: string; test: string; talk: string; otherLanguage: string };
	hero: { lines: [string, string]; lead: string; talk: string; test: string };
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
		example: { title: string; fixes: string[]; note: string };
		fixFirst: string;
		testing: string;
		testingAddress: (address: string) => string;
		done: (address: string, score: number) => string;
		running: string;
		result: (address: string, score: number) => string;
		badAddress: string;
		nothingUrgent: string;
		fixes: Record<Fix, string>;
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

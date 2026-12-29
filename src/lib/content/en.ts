import { inPlace } from '#lib/places.ts';
import type { Content } from './types.ts';

export const en: Content = {
	nav: { skip: 'Skip to content', test: 'Test your site', talk: 'Talk to us', otherLanguage: 'Versão portuguesa' },
	hero: {
		lines: ['Madeira businesses,', 'made easy to\u00a0find'],
		lead: 'Websites, Google, social media and branding for people who work here',
		talk: 'Talk to us',
		test: 'Test my site'
	},
	services: {
		title: 'What we do',
		list: [
			{ scene: 'site', title: 'Websites', text: 'Quick on a phone and easy to update without calling us.' },
			{ scene: 'google', title: 'Google', text: 'So you show up when someone nearby searches for what you sell.' },
			{ scene: 'social', title: 'Social media', text: 'Photos taken at your place, captions that sound like you.' },
			{ scene: 'brand', title: 'Branding', text: 'Logo and colours that work on the menu, the van and the door.' },
			{ scene: 'ads', title: 'Ads', text: 'On Google and Instagram, with a budget you set.' }
		]
	},
	found: {
		title: 'How do people find me today?',
		lead: 'Before calling, a customer looks for five things.',
		switchLabel: 'Before or after',
		before: 'Today',
		after: 'After us',
		note: 'An invented restaurant, as an example.',
		rows: [
			{ label: 'Opening hours', before: 'Google says closed', after: 'Open until 22:00' },
			{ label: 'Menu', before: 'One blurry photo', after: 'Today’s, with prices' },
			{ label: 'Phone', before: 'The old number', after: 'One tap and it rings' },
			{ label: 'Photos', before: 'Two, by customers', after: 'The room, the food, the view' },
			{ label: 'Directions', before: 'The map goes to the wrong street', after: 'To the door' }
		]
	},
	rock: {
		title: 'Why Basalto?',
		text: 'It’s the rock these islands are made of, and the black sand on this page. These columns are on Porto Santo.',
		alt: 'A wall of basalt columns on Porto Santo'
	},
	test: {
		title: 'Is my site any good?',
		lead: 'Google opens it on a phone and scores it. You get the three things to fix first.',
		label: 'Your site’s address',
		placeholder: 'yourbusiness.com',
		button: 'Test',
		sentToGoogle: 'The address is sent to Google to run the test.',
		example: {
			title: 'Example',
			fixes: ['Photos are bigger than the screen', 'The phone number can’t be tapped', 'Google can’t tell what the page is called'],
			note: 'Invented example: 41 out of 100 for speed.'
		},
		fixFirst: 'Fix first',
		testing: 'Testing…',
		testingAddress: (address) => `Testing ${address}`,
		done: (address, score) => `Done: ${address} ${score >= 90 ? 'is fast' : score >= 50 ? 'could be faster' : 'is slow'}`,
		running: 'Google is opening the site. It can take half a minute.',
		result: (address, score) => `${address}: ${score} out of 100 for speed on a phone.`,
		badAddress: 'Enter an address, for example yourbusiness.com.',
		nothingUrgent: 'Nothing urgent',
		fixes: {
			hidden: 'The site is hidden from Google',
			images: 'The photos are too heavy',
			blocking: 'The page waits for files before it shows anything',
			script: 'Too much code slows the page down',
			server: 'The hosting is slow to answer',
			title: 'Google can’t tell what the page is called',
			jumps: 'The page jumps around while it opens',
			outside: 'Other companies’ services slow the page down',
			zoom: 'The text can’t be enlarged',
			tap: 'Buttons are hard to hit with a finger',
			names: 'Some buttons or fields have no name for people who can’t see the screen',
			contrast: 'Some text is hard to read because of low contrast',
			description: 'The page has no description for Google',
			photoText: 'The photos have no description',
			fonts: 'The text takes a while to appear',
			cache: 'Returning visitors download everything again',
			slow: 'The page is slow to open on a phone'
		},
		errors: {
			unreachable: 'Google couldn’t open that address. Check it and try again.',
			timeout: 'The site took more than a minute to answer. Try again or talk to us.',
			limit: 'Google isn’t taking more tests today. Talk to us and we’ll run it.',
			'no-key': 'The test isn’t available right now. Talk to us and we’ll run it.'
		}
	},
	price: { title: 'What does it cost?', text: 'It depends what you need. You get the price and the date in writing before we start.' },
	close: {
		title: 'Got a business in Madeira?',
		titleIn: (p) => `Got a business ${inPlace(p, 'en')}?`,
		message: (p) => `Hi, I have a business ${p ? inPlace(p, 'en') : 'in Madeira'}.`,
		label: 'Where is it?',
		choose: 'Choose a place'
	},
	footer: {
		about: 'Basalto Digital is a two-person studio in Madeira: one designs, one builds.',
		privacy: 'Privacy',
		photo: 'Photo, shown here in black and white',
		terrain: 'Terrain'
	}
};

import { figures } from '#lib/figures.ts';
import { inPlace } from '#lib/places.ts';
import type { Content } from './types.ts';

const { count, size, time } = figures('en-GB', ['second', 'seconds']);

export const en: Content = {
	nav: { skip: 'Skip to content', test: 'Test your site', talk: 'Talk to us', otherLanguage: 'Versão portuguesa' },
	hero: {
		lines: ['Madeira businesses,', 'made easy to\u00a0find'],
		lead: 'Websites, Google, social media and branding for people who work here',
		talk: 'Talk to us',
		test: 'Test my site',
		question: 'Is your site fast?',
		free: 'Test for free',
		sent: 'The address is sent to Google.'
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
			says: ['Slow to open on a phone', 'This example is invented. Test your site to see its own score.'],
			fixes: [
				['Photos are bigger than the screen', 'They take longer to open and look no better.'],
				['The phone number can’t be tapped', 'Anyone who wants to call has to copy it.'],
				['Google can’t tell what the page is called', 'Without a title, it picks one for you.']
			]
		},
		waiting: ['Google is opening the site', 'It usually takes 10 to 30 seconds. The result appears here.'],
		verdicts: [
			['Slow to open on a phone', 'Visitors are kept waiting, and some leave before they see it.'],
			['Could open faster on a phone', 'It works, but anyone with a weak signal or an older phone has to wait.'],
			['Opens fast on a phone', 'Visitors hardly wait at all. That’s a good score.']
		],
		outOf: 'out of 100',
		scale: 'Google’s score for speed, from 0 to 100',
		bands: [['Slow', '0 to 49'], ['Average', '50 to 89'], ['Fast', '90 to 100']],
		talk: 'Get help on WhatsApp',
		again: 'Test another site',
		askAbout: (address, score) => `Hi, I tested the site ${address} and it got ${score} out of 100. Can you help?`,
		fixFirst: 'What to fix first',
		polish: 'To make it even better',
		testing: 'Testing…',
		testingAddress: (address) => `Testing ${address}`,
		done: (address) => `Test finished: ${address}`,
		running: 'Google is opening the site. It can take half a minute.',
		result: (address, score) => `${address}: ${score} out of 100 for speed on a phone.`,
		badAddress: 'Enter an address, for example yourbusiness.com.',
		nothingUrgent: ['Nothing urgent', 'Google found nothing important to fix.'],
		fixes: {
			hidden: ['The site is hidden from Google', 'The site asks to be left out of search. People looking for it won’t find it.'],
			images: ['The photos are too heavy', 'They’re slow to download. They can be made lighter with no visible difference.'],
			blocking: ['The page starts to show later than it could', 'The phone has to download other files before it can show the page.'],
			script: ['Too much code slows the page down', 'The phone loses time on code that is old, repeated or never used.'],
			server: ['The hosting is slow to answer', 'The computer that stores the site takes a while to send the page.'],
			title: ['Google can’t tell what the page is called', 'Without a title, it picks one for you.'],
			jumps: ['The page jumps around while it opens', 'Text and buttons move, so it’s easy to tap the wrong one.'],
			outside: ['Other companies’ services slow the page down', 'For example maps, videos, chats or visitor statistics.'],
			zoom: ['The text can’t be enlarged', 'People with poor sight can’t zoom in with their fingers.'],
			tap: ['Buttons are hard to hit with a finger', 'They’re small or too close together.'],
			names: ['Some buttons or fields have no name', 'People who use a screen reader can’t tell what they’re for.'],
			contrast: ['Some text is hard to read', 'Its colour is too close to the background. In the sun it almost disappears.'],
			description: ['The page has no description for Google', 'It’s the text that usually appears under the name in search results.'],
			photoText: ['The photos have no description', 'Google and people who can’t see the screen don’t know what they show.'],
			fonts: ['The text takes a while to appear', 'The page waits for its typeface before it shows the words.'],
			cache: ['Returning visitors download everything again', 'The phone could keep the files from the first visit.'],
			slow: ['The page is slow to open on a phone', 'Google didn’t point to a specific cause.']
		},
		time: (ms) => `On a phone with a slow connection, the main content takes about ${time(ms)} to appear.`,
		here: 'On this site: ',
		facts: {
			images: (n) => `about ${size(n)} too much`,
			script: (n) => `about ${size(n)} of code it doesn’t use`,
			blocking: (n) => `could appear about ${time(n)} sooner`,
			server: (n) => `took ${time(n)} to answer`,
			contrast: (n) => count(n, 'piece of text', 'pieces of text'),
			tap: (n) => count(n, 'button or link', 'buttons or links'),
			names: (n) => count(n, 'button, link or field', 'buttons, links or fields'),
			photoText: (n) => count(n, 'photo', 'photos')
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

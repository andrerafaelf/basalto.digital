import type { Lang } from '#lib/routes.ts';

export type ServicePage = 'sites' | 'google';
export interface ServiceText {
	title: string;
	intro: string;
	get: string[];
	steps: string[];
	need: string[];
	price: string;
	/** What we say plainly we can't guarantee. */
	noPromise?: string;
}
type Heads = Record<'get' | 'steps' | 'need' | 'price' | 'noPromise', string>;

/** Approved word for word in docs/textos-sites-google.md. Kept apart from the other texts so the home page doesn't carry it. */
export const service: Record<Lang, { heads: Heads } & Record<ServicePage, ServiceText>> = {
	pt: {
		heads: { get: 'O que recebe', steps: 'Como funciona', need: 'O que precisamos de si', price: 'O que muda o preço', noPromise: 'O que não prometemos' },
		sites: {
			title: 'Sites para negócios da Madeira',
			intro: 'Um site rápido no telemóvel, com o que os seus clientes procuram: horário, preços, fotografias e como chegar.',
			get: [
				'Um site desenhado para o seu negócio, em português e, se precisar, em inglês',
				'Um editor simples para mudar textos, fotografias, horários e preços sem nos ligar',
				'Fotografias tiradas na sua casa',
				'O essencial para o Google perceber quem é, onde está e o que vende'
			],
			steps: [
				'Conversamos, por WhatsApp ou em pessoa, sobre o que faz e quem quer atrair.',
				'Recebe o preço e a data por escrito.',
				'Mostramos-lhe o desenho antes de programar. Diz-nos o que mudar.',
				'Construímos, testamos em telemóveis a sério e publicamos.',
				'Mostramos-lhe como usar o editor.'
			],
			need: [
				'Uma hora para conversar',
				'Os preços, os horários e os contactos certos',
				'Alguém que decida e responda às nossas perguntas'
			],
			price: 'O número de páginas, as línguas, as fotografias e o que o site tem de fazer além de informar, como aceitar reservas ou encomendas.'
		},
		google: {
			title: 'Aparecer no Google, na Madeira',
			intro: 'Quando alguém aqui perto procura o que vende, o seu nome deve aparecer com a morada, o horário e o telefone certos.',
			get: [
				'A sua ficha no Google com informação certa e fotografias boas',
				'Páginas escritas para o que as pessoas procuram mesmo',
				'Os problemas técnicos do seu site corrigidos',
				'Um resumo claro do que mudou: quantas pessoas o encontraram e o que procuravam'
			],
			steps: [
				'Vemos como aparece hoje, no Google e no mapa.',
				'Dizemos-lhe o que corrigir primeiro e quanto custa, por escrito.',
				'Corrigimos a ficha, o site e os textos.',
				'Acompanhamos os resultados e ajustamos.'
			],
			need: [
				'Acesso à sua ficha no Google e ao seu site',
				'Que peça aos seus clientes uma opinião verdadeira. Não compramos nem inventamos avaliações.'
			],
			price: 'O estado do site atual, o número de páginas a escrever e quanta concorrência existe para o que vende.',
			noPromise: 'O primeiro lugar. Ninguém o pode garantir, porque quem decide é o Google.'
		}
	},
	en: {
		heads: { get: 'What you get', steps: 'How it goes', need: 'What we need from you', price: 'What changes the price', noPromise: 'What we don’t promise' },
		sites: {
			title: 'Websites for Madeira businesses',
			intro: 'A website that’s quick on a phone and has what customers look for: opening hours, prices, photos and how to get there.',
			get: [
				'A site designed for your business, in Portuguese and, if you need it, English',
				'A simple editor to change text, photos, hours and prices without calling us',
				'Photos taken at your place',
				'The basics Google needs to know who you are, where you are and what you sell'
			],
			steps: [
				'We talk, on WhatsApp or in person, about what you do and who you want to reach.',
				'You get the price and the date in writing.',
				'We show you the design before we build. You tell us what to change.',
				'We build it, test it on real phones and publish it.',
				'We show you how to use the editor.'
			],
			need: [
				'An hour to talk',
				'The right prices, hours and contact details',
				'Someone who can decide and answer our questions'
			],
			price: 'The number of pages, the languages, the photos, and anything the site has to do beyond informing, such as taking bookings or orders.'
		},
		google: {
			title: 'Get found on Google in Madeira',
			intro: 'When someone nearby searches for what you sell, your name should come up with the right address, hours and phone number.',
			get: [
				'Your Google listing with correct details and good photos',
				'Pages written around what people really search for',
				'Your site’s technical problems fixed',
				'A clear summary of what changed: how many people found you and what they searched for'
			],
			steps: [
				'We look at how you show up today, on Google and on the map.',
				'We tell you what to fix first and what it costs, in writing.',
				'We fix the listing, the site and the texts.',
				'We follow the results and adjust.'
			],
			need: [
				'Access to your Google listing and your website',
				'Ask your customers for honest reviews. We don’t buy or invent them.'
			],
			price: 'The state of your current site, how many pages need writing, and how much competition there is for what you sell.',
			noPromise: 'First place. Nobody can guarantee it, because Google decides.'
		}
	}
};

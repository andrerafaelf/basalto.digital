import { ORIGIN, SITE, type Site } from '#lib/site.ts';
import { PATHS, type Lang, type PageId } from '#lib/routes.ts';

/** What search results and shared links show. Titles up to 60 characters, descriptions up to 155. */
export const seo: Record<Lang, Record<PageId, { title: string; description: string }>> = {
	pt: {
		home: { title: 'Basalto Digital: sites, Google e redes sociais na Madeira', description: 'Estúdio de duas pessoas na Madeira. Sites, Google, redes sociais, marca e anúncios para negócios da Madeira e do Porto Santo.' },
		sites: { title: 'Criação de sites na Madeira | Basalto Digital', description: 'Sites rápidos no telemóvel para negócios da Madeira, com um editor simples para os atualizar sem nos ligar. Preço e data por escrito.' },
		google: { title: 'Aparecer no Google na Madeira (SEO) | Basalto Digital', description: 'Para o seu negócio aparecer quando alguém na Madeira procura o que vende: ficha no Google, páginas e problemas técnicos do site.' },
		privacy: { title: 'Privacidade | Basalto Digital', description: 'Que dados recebe a Basalto Digital, para que servem e como pedir para os ver, corrigir ou apagar.' }
	},
	en: {
		home: { title: 'Basalto Digital: websites, Google and social media, Madeira', description: 'A two-person studio in Madeira. Websites, Google, social media, branding and ads for businesses in Madeira and on Porto Santo.' },
		sites: { title: 'Website design in Madeira | Basalto Digital', description: 'Websites that are quick on a phone, for businesses in Madeira, with a simple editor to update them yourself. Price and date in writing.' },
		google: { title: 'Google and SEO in Madeira | Basalto Digital', description: 'Get found when someone in Madeira searches for what you sell: your Google listing, your pages and your site’s technical problems.' },
		privacy: { title: 'Privacy | Basalto Digital', description: 'What data Basalto Digital receives, what it’s used for and how to ask to see, correct or delete it.' }
	}
};

export const shareImage = (lang: Lang) => `${ORIGIN}/share-${lang}.jpg`;

/** The business in the vocabulary search engines read (schema.org). Details not supplied yet are left out. */
export function businessData(lang: Lang, site: Site = SITE) {
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfessionalService',
		'@id': `${ORIGIN}/#business`,
		name: site.name,
		url: ORIGIN + PATHS.home.pt,
		description: seo[lang].home.description,
		image: shareImage(lang),
		areaServed: ['Madeira', 'Porto Santo'].map((name) => ({ '@type': 'Place', name })),
		...(site.whatsapp && { telephone: `+${site.whatsapp}` }),
		...(site.email && { email: site.email }),
		...(site.address && { address: site.address }),
		...(site.legalName && { legalName: site.legalName }),
		...(site.taxNumber && { taxID: site.taxNumber })
	};
}

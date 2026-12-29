import { content } from '#lib/content/index.ts';
import type { Place } from '#lib/places.ts';
import type { Lang } from '#lib/routes.ts';

export const ORIGIN = 'https://basalto.digital';

/** Business details. null means "not supplied yet": the site leaves it out, and `npm run check:launch` names it. */
export interface Site {
	name: string;
	/** Digits only, with country code: 351... */
	whatsapp: string | null;
	email: string | null;
	legalName: string | null;
	taxNumber: string | null;
	/** Portuguese law (DL 7/2004, article 10) asks for it on the site. */
	address: string | null;
	complaintsUrl: string | null;
	/** Set to true once a lawyer or accountant has read the privacy page; until then it says it is a draft. */
	privacyReviewed: boolean;
}

const REAL: Site = {
	name: 'Basalto Digital',
	whatsapp: '351926652761',
	email: 'ola@basalto.digital',
	legalName: null,
	taxNumber: null,
	address: null,
	// the public platform, the same address for every business
	complaintsUrl: 'https://www.livroreclamacoes.pt/Inicio/',
	privacyReviewed: false
};

// Made-up details for tests and previews: `vite build --mode demo`. Never published.
const DEMO: Site = { ...REAL, whatsapp: '351900000000', email: 'exemplo@example.com' };

export const SITE = import.meta.env.MODE === 'demo' ? DEMO : REAL;

export function whatsappLink(lang: Lang, place: Place | null, number = SITE.whatsapp, message = content[lang].close.message(place)): string | null {
	return number && `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function emailLink(lang: Lang, place: Place | null, address = SITE.email): string | null {
	return (
		address &&
		`mailto:${address}?subject=${encodeURIComponent(SITE.name)}&body=${encodeURIComponent(content[lang].close.message(place))}`
	);
}

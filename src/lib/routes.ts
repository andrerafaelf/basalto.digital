export type Lang = 'pt' | 'en';
export type PageId = 'home' | 'sites' | 'google' | 'privacy';

export const PATHS: Record<PageId, Record<Lang, string>> = {
	home: { pt: '/', en: '/en/' },
	sites: { pt: '/sites/', en: '/en/websites/' },
	google: { pt: '/google/', en: '/en/google/' },
	privacy: { pt: '/privacidade/', en: '/en/privacy/' }
};

export const HTML_LANG: Record<Lang, string> = { pt: 'pt-PT', en: 'en' };

export function langOf(pathname: string): Lang {
	return /^\/en(\/|$)/.test(pathname) ? 'en' : 'pt';
}

export function pageOf(pathname: string): PageId | null {
	const lang = langOf(pathname);
	return (Object.keys(PATHS) as PageId[]).find((id) => PATHS[id][lang] === pathname) ?? null;
}

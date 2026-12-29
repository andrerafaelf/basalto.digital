import type { Lang } from '#lib/routes.ts';

export interface Place {
	name: string;
	prep: 'no' | 'na' | 'em' | 'nos' | 'nas';
	lat: number;
	lon: number;
}

const place = (name: string, prep: Place['prep'], lat: number, lon: number): Place => ({ name, prep, lat, lon });

// Positions checked on 26 December 2026: all within 1 km of OpenStreetMap's.
export const PLACES: readonly Place[] = [
	place('Funchal', 'no', 32.6496, -16.9086),
	place('Câmara de Lobos', 'em', 32.6504, -16.9772),
	place('Ribeira Brava', 'na', 32.6735, -17.064),
	place('Ponta do Sol', 'na', 32.6812, -17.1025),
	place('Calheta', 'na', 32.7215, -17.176),
	place('Porto Moniz', 'no', 32.866, -17.168),
	place('São Vicente', 'em', 32.804, -17.043),
	place('Santana', 'em', 32.8055, -16.8815),
	place('Machico', 'em', 32.718, -16.769),
	place('Santa Cruz', 'em', 32.689, -16.793),
	place('Curral das Freiras', 'no', 32.721, -16.968),
	place('Caniço', 'no', 32.651, -16.838),
	place('Caniçal', 'no', 32.74, -16.74),
	place('Paul do Mar', 'no', 32.757, -17.227),
	place('Faial', 'no', 32.789, -16.853),
	place('Seixal', 'no', 32.822, -17.104),
	place('Monte', 'no', 32.676, -16.901),
	place('Camacha', 'na', 32.679, -16.845),
	place('Ponta do Pargo', 'na', 32.811, -17.256),
	place('Estreito de Câmara de Lobos', 'no', 32.672, -16.981),
	place('Porto da Cruz', 'no', 32.772, -16.829),
	place('São Jorge', 'em', 32.826, -16.906),
	place('Boaventura', 'na', 32.817, -16.971),
	place('Prazeres', 'nos', 32.756, -17.202),
	place('Santo da Serra', 'no', 32.723, -16.818),
	place('Serra de Água', 'na', 32.729, -17.023),
	place('Porto Santo', 'no', 33.061, -16.339)
];

export const findPlace = (name: string | null): Place | null => PLACES.find((p) => p.name === name) ?? null;

export function inPlace(p: Place, lang: Lang): string {
	if (lang === 'pt') return `${p.prep} ${p.name}`;
	return `${p.name === 'Porto Santo' ? 'on' : 'in'} ${p.name}`;
}

import { findPlace, type Place } from '#lib/places.ts';

const KEY = 'place';

/** The place the visitor picked, on the map or in the list. Change it with `choose`. */
export const chosen = $state<{ place: Place | null }>({ place: null });

export function choose(place: Place | null) {
	if (chosen.place === place) return;
	chosen.place = place;
	try {
		if (place) sessionStorage.setItem(KEY, place.name);
		else sessionStorage.removeItem(KEY);
	} catch {
		// storage is blocked: the choice lasts until the page is closed
	}
}

export function restoreChoice() {
	try {
		chosen.place ??= findPlace(sessionStorage.getItem(KEY));
	} catch {
		// storage is blocked: start without a place
	}
}

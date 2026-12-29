/** Writes the figures Google measured the way people say them. */
export function figures(locale: string, second: [one: string, many: string]) {
	const decimal = (n: number, digits: number) => n.toLocaleString(locale, { maximumFractionDigits: digits });
	return {
		count: (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`,
		size(bytes: number) {
			const kb = bytes / 1024;
			return kb < 1000 ? `${Math.round(kb)} KB` : `${decimal(kb / 1024, 1)} MB`;
		},
		time(ms: number) {
			const s = decimal(ms / 1000, ms < 9950 ? 1 : 0);
			return `${s} ${s === '1' ? second[0] : second[1]}`;
		}
	};
}

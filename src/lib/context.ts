// Small helpers for the context in the grey strip.
import type { ProfileView } from '#lib/colibri/types.ts';

export const DAY = 864e5;
export const WEEK = 7 * DAY;

/** Within `ms` of now. */
export const within = (iso: string | undefined, ms: number, now = Date.now()) => !!iso && now - Date.parse(iso) <= ms;

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** The people who posted, most recent first, with how many of the posts are theirs. */
export function tally<T extends { author: ProfileView; createdAt: string }>(posts: T[]) {
	const by = new Map<string, { author: ProfileView; n: number; last: number }>();
	for (const p of posts) {
		const at = Date.parse(p.createdAt), e = by.get(p.author.did);
		if (e) { e.n++; e.last = Math.max(e.last, at); }
		else by.set(p.author.did, { author: p.author, n: 1, last: at });
	}
	return [...by.values()].sort((a, b) => b.last - a.last);
}

// Small helpers for the context in the grey strip.
import type { ProfileView } from '#lib/colibri/types.ts';

export const DAY = 864e5;
export const WEEK = 7 * DAY;

/** Within `ms` of now. */
export const within = (iso: string | undefined, ms: number, now = Date.now()) => !!iso && now - Date.parse(iso) <= ms;

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** Distinct links in some texts, newest text first, as [url, label]: host and path, without "www." or a trailing slash. */
export function linksIn(texts: string[], max = 6): [string, string][] {
	const seen = new Map<string, string>();
	for (const text of texts)
		for (const url of text.match(/https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"]/g) ?? []) {
			if (seen.has(url)) continue;
			try {
				const u = new URL(url);
				seen.set(url, u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, ''));
			} catch { /* not a URL after all */ }
		}
	return [...seen].slice(0, max);
}

/** People by how many of the posts are theirs, most first. */
export function tally<T extends { author: ProfileView }>(posts: T[]) {
	const by = new Map<string, { author: ProfileView; n: number }>();
	for (const p of posts) {
		const e = by.get(p.author.did);
		if (e) e.n++;
		else by.set(p.author.did, { author: p.author, n: 1 });
	}
	return [...by.values()].sort((a, b) => b.n - a.n);
}

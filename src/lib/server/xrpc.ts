// Small XRPC helpers shared by the reader account and signed-in members.

export class XrpcError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string
	) {
		super(message);
	}
}

/** A read of the Colibri AppView, optionally cached for `ttl` milliseconds. */
export type Read = <T>(method: string, params?: Record<string, unknown>, ttl?: number) => Promise<T>;

export function query(params: Record<string, unknown>) {
	const qs = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) qs.set(k, String(v));
	return qs;
}

export async function json(res: Response) {
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new XrpcError(res.status, body.error ?? 'Error', body.message ?? res.statusText);
	return body;
}

// Read cache, stale-while-revalidate. However many people read a page, Colibri
// sees at most one request per query per ttl, and concurrent misses share one
// fetch. Past its ttl an answer is still served at once (for up to STALE_MS)
// while a fresh one loads in the background, so a page someone has already
// seen, such as the one the back button returns to, never waits on Colibri.
// The 2-second poll picks up the refreshed answer on its next tick. The stale
// window is a day, so only a fresh server start (warmed in hooks.server.ts) or
// a page nobody has opened all day makes a visitor wait on Colibri.
const STALE_MS = 24 * 60 * 60_000;
interface Entry { at: number; ttl: number; value: Promise<unknown>; settled?: unknown; refreshing?: boolean }
const cache = new Map<string, Entry>();

function load<T>(key: string, ttl: number, fetcher: () => Promise<T>, prev?: Entry): Promise<T> {
	const entry: Entry = { at: Date.now(), ttl, value: fetcher() };
	entry.value.then(
		(v) => {
			entry.settled = v;
			cache.set(key, entry);
		},
		() => {
			// A failed refresh keeps the last good answer; a failed first load is forgotten.
			if (prev?.settled !== undefined) cache.set(key, { ...prev, refreshing: false });
			else if (cache.get(key) === entry) cache.delete(key);
		}
	);
	if (!prev) cache.set(key, entry);
	return entry.value as Promise<T>;
}

export function cached<T>(key: string, ttl: number, fetcher: () => Promise<T>): Promise<T> {
	const now = Date.now();
	const hit = cache.get(key);
	if (hit && now - hit.at < hit.ttl) return hit.value as Promise<T>;
	if (hit && hit.settled !== undefined && now - hit.at < STALE_MS) {
		if (!hit.refreshing) {
			hit.refreshing = true;
			load(key, ttl, fetcher, hit).catch(() => {});
		}
		return Promise.resolve(hit.settled as T);
	}
	if (cache.size > 5000) for (const [k, v] of cache) if (now - v.at > STALE_MS) cache.delete(k);
	return load(key, ttl, fetcher);
}

/** Drops cached reads (not identity lookups), so the page after a write shows it. */
export function forgetReads() {
	for (const k of cache.keys()) if (!k.startsWith('host:')) cache.delete(k);
}

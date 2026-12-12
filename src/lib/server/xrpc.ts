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

// Short-lived cache: however many people read a page, Colibri sees at most one
// request per query per ttl. Concurrent misses share one fetch.
const cache = new Map<string, { at: number; ttl: number; value: Promise<unknown> }>();

export function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
	const now = Date.now();
	const hit = cache.get(key);
	if (hit && now - hit.at < hit.ttl) return hit.value as Promise<T>;
	const value = load();
	cache.set(key, { at: now, ttl, value });
	value.catch(() => cache.delete(key));
	if (cache.size > 5000) for (const [k, v] of cache) if (now - v.at > v.ttl) cache.delete(k);
	return value;
}

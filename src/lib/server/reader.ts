// The reader account: a member of the community whose view of it is shown to
// everyone. Colibri's AppView has no anonymous read path, so public pages are
// built from this account's reads, made through its PDS with an atproto-proxy
// header naming the AppView (the PDS mints the service auth).
import { error } from '@sveltejs/kit';
import {
	COLIBRI_APPVIEW,
	READER_APP_PASSWORD,
	READER_IDENTIFIER,
	READER_PDS,
	READ_CACHE_MS
} from '$app/env/private';

interface Session {
	did: string;
	pds: string;
	accessJwt: string;
	refreshJwt: string;
}

export class XrpcError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string
	) {
		super(message);
	}
}

const PROXY = `${COLIBRI_APPVIEW}#colibri_appview`;

export const readerConfigured = () => !!(READER_IDENTIFIER && READER_APP_PASSWORD);

async function json(res: Response) {
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new XrpcError(res.status, body.error ?? 'Error', body.message ?? res.statusText);
	return body;
}

async function resolveDid(identifier: string): Promise<string> {
	if (identifier.startsWith('did:')) return identifier;
	const res = await fetch(
		`https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(identifier)}`
	);
	return (await json(res)).did;
}

async function resolvePds(did: string): Promise<string> {
	const url = did.startsWith('did:web:')
		? `https://${did.slice(8)}/.well-known/did.json`
		: `https://plc.directory/${did}`;
	const doc = await json(await fetch(url));
	const service = doc.service?.find((s: { id: string }) => s.id.endsWith('#atproto_pds'));
	if (!service) throw new Error(`No PDS in the DID document of ${did}`);
	return service.serviceEndpoint;
}

let session: Promise<Session> | null = null;

async function login(): Promise<Session> {
	if (!readerConfigured()) throw error(503, 'This forum has no reader account configured yet.');
	const did = await resolveDid(READER_IDENTIFIER!);
	const pds = READER_PDS ?? (await resolvePds(did));
	const res = await fetch(`${pds}/xrpc/com.atproto.server.createSession`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ identifier: did, password: READER_APP_PASSWORD })
	});
	const body = await json(res);
	return { did, pds, accessJwt: body.accessJwt, refreshJwt: body.refreshJwt };
}

async function refresh(old: Session): Promise<Session> {
	const res = await fetch(`${old.pds}/xrpc/com.atproto.server.refreshSession`, {
		method: 'POST',
		headers: { authorization: `Bearer ${old.refreshJwt}` }
	});
	if (!res.ok) return login();
	const body = await res.json();
	return { ...old, accessJwt: body.accessJwt, refreshJwt: body.refreshJwt };
}

function current() {
	session ??= login().catch((e) => {
		session = null;
		throw e;
	});
	return session;
}

async function call<T>(method: string, params: Record<string, unknown>): Promise<T> {
	const qs = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) qs.set(k, String(v));
	for (let attempt = 0; ; attempt++) {
		const s = await current();
		const res = await fetch(`${s.pds}/xrpc/${method}?${qs}`, {
			headers: { authorization: `Bearer ${s.accessJwt}`, 'atproto-proxy': PROXY }
		});
		if (res.status === 400 || res.status === 401) {
			const body = await res.clone().json().catch(() => ({}));
			if (body.error === 'ExpiredToken' && attempt === 0) {
				session = refresh(s);
				continue;
			}
		}
		return json(res);
	}
}

// Short-lived cache, so that however many people read a page, Colibri sees at
// most one request per query per READ_CACHE_MS. Concurrent misses share a fetch.
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

export function read<T>(method: string, params: Record<string, unknown> = {}, ttl = READ_CACHE_MS): Promise<T> {
	const key = method + JSON.stringify(params);
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < ttl) return hit.value as Promise<T>;
	const value = call<T>(method, params);
	cache.set(key, { at: Date.now(), value });
	value.catch(() => cache.delete(key));
	if (cache.size > 2000) for (const [k, v] of cache) if (Date.now() - v.at > ttl) cache.delete(k);
	return value;
}

export const readerDid = async () => (await current()).did;

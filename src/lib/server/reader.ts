// The reader account: a member of the community whose view of it is shown to
// everyone. Colibri's AppView has no anonymous read path, so public pages are
// built from this account's reads, made through its PDS with an atproto-proxy
// header naming the AppView (the PDS mints the service auth).
import { error } from '@sveltejs/kit';
import { cached, json, query, type Read } from './xrpc.ts';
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

const PROXY = `${COLIBRI_APPVIEW}#colibri_appview`;

export const readerConfigured = () => !!(READER_IDENTIFIER && READER_APP_PASSWORD);

async function resolveDid(identifier: string): Promise<string> {
	if (identifier.startsWith('did:')) return identifier;
	const res = await fetch(
		`https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(identifier)}`
	);
	return (await json(res)).did;
}

export async function resolvePds(did: string): Promise<string> {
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
	const qs = query(params);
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

/** The shared, cached read every anonymous page is built from. */
export const read: Read = (method, params = {}, ttl = READ_CACHE_MS) =>
	cached(`reader:${method}${JSON.stringify(params)}`, ttl, () => call(method, params));

export const readerDid = async () => (await current()).did;

/** A short-lived token, signed by the reader's PDS, that lets the reader call `lxm` on the service `aud`. */
export async function serviceAuth(aud: string, lxm: string, retry = true): Promise<string> {
	const s = await current();
	const res = await fetch(`${s.pds}/xrpc/com.atproto.server.getServiceAuth?${query({ aud, lxm })}`, {
		headers: { authorization: `Bearer ${s.accessJwt}` }
	});
	if (res.status === 400 || res.status === 401) {
		const body = await res.clone().json().catch(() => ({}));
		if (body.error === 'ExpiredToken' && retry) {
			session = refresh(s);
			return serviceAuth(aud, lxm, false);
		}
	}
	return (await json(res)).token;
}

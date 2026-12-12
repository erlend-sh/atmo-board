// A signed-in member's own view of the community, and their writes. Reads and
// AppView calls go through their PDS with the atproto-proxy header, exactly as
// colibri.social's client does; space records are written to their PDS, or
// through Colibri's polyfill while their PDS doesn't host spaces yet.
import type { OAuthSession } from '@svelte-atproto/oauth/server';
import * as TID from '@atcute/tid';
import { COLIBRI_APPVIEW } from '$app/env/private';
import { cached, forgetReads, json, query, type Read } from './xrpc.ts';

const PROXY = `${COLIBRI_APPVIEW}#colibri_appview`;
const NS = 'social.colibri.beta';

export interface Member {
	did: string;
	read: Read;
	/** An uncached AppView query. */
	get<T>(method: string, params?: Record<string, unknown>): Promise<T>;
	procedure<T>(method: string, body: unknown, opts?: { appview?: boolean }): Promise<T>;
}

export function member(session: OAuthSession, did: string): Member {
	const call = async <T>(method: string, params: Record<string, unknown>): Promise<T> =>
		json(await session.handle(`/xrpc/${method}?${query(params)}`, { headers: { 'atproto-proxy': PROXY } }));
	return {
		did,
		get: (method, params = {}) => call(method, params),
		// Cached per member (1.5s unless the caller asks for longer), so the 2-second poll stays cheap.
		read: (method, params = {}, ttl = 1500) =>
			cached(`member:${did}:${method}${JSON.stringify(params)}`, ttl, () => call(method, params)),
		async procedure(method, body, { appview = true } = {}) {
			const headers: Record<string, string> = { 'content-type': 'application/json' };
			if (appview) headers['atproto-proxy'] = PROXY;
			const result = await json(await session.handle(`/xrpc/${method}`, { method: 'POST', headers, body: JSON.stringify(body) }));
			forgetReads();
			return result;
		}
	};
}

const MESSAGE = `${NS}.message`;

/** Where the member's space records live: with the AppView (polyfill) or on their PDS. */
function hosted(m: Member) {
	return cached(`host:${m.did}`, 60_000, async () => {
		const status = await m.get<{ mode: string }>(`${NS}.polyfill.getStatus`).catch(() => ({ mode: 'native' }));
		return status.mode === 'polyfill' || status.mode === 'migrating';
	});
}

/** Writes one record into a space (a channel or a thread) as the member. */
export async function createSpaceRecord(m: Member, space: string, collection: string, record: Record<string, unknown>) {
	const rkey = TID.now();
	const value = { $type: collection, ...record };
	if (await hosted(m)) {
		await m.procedure(`${NS}.polyfill.applyWrites`, {
			space,
			writes: [{ $type: `${NS}.polyfill.applyWrites#create`, collection, rkey, value }]
		});
	} else {
		await m.procedure(
			'com.atproto.space.createRecord',
			{ space, repo: m.did, collection, rkey, record: value },
			{ appview: false }
		);
	}
	return rkey;
}

export const MAX_MESSAGE = 2048;

/** Posts a message to a channel's chat or a thread, optionally as a reply. */
export function postMessage(m: Member, space: string, text: string, parent?: { uri: string }) {
	return createSpaceRecord(m, space, MESSAGE, {
		text,
		createdAt: new Date().toISOString(),
		...(parent ? { parentUri: parent.uri } : {})
	});
}

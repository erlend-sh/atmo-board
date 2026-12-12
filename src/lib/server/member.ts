// A signed-in member's own view of the community, and their writes. Reads and
// AppView calls go through their PDS with the atproto-proxy header, exactly as
// colibri.social's client does; space records are written to their PDS, or
// through Colibri's polyfill while their PDS doesn't host spaces yet.
import type { OAuthSession } from '@svelte-atproto/oauth/server';
import * as TID from '@atcute/tid';
import { COLIBRI_APPVIEW } from '$app/env/private';
import { cached, forgetReads, json, query, XrpcError, type Read } from './xrpc.ts';

const PROXY = `${COLIBRI_APPVIEW}#colibri_appview`;
const NS = 'social.colibri.beta';

export interface Member {
	did: string;
	read: Read;
	/** An uncached AppView query. */
	get<T>(method: string, params?: Record<string, unknown>): Promise<T>;
	procedure<T>(method: string, body: unknown, opts?: { appview?: boolean }): Promise<T>;
	/** An uncached query to the member's own PDS, not proxied to the AppView. */
	pds<T>(method: string, params?: Record<string, unknown>): Promise<T>;
}

export function member(session: OAuthSession, did: string): Member {
	const call = async <T>(method: string, params: Record<string, unknown>): Promise<T> =>
		json(await session.handle(`/xrpc/${method}?${query(params)}`, { headers: { 'atproto-proxy': PROXY } }));
	return {
		did,
		get: (method, params = {}) => call(method, params),
		pds: async (method, params = {}) => json(await session.handle(`/xrpc/${method}?${query(params)}`)),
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

type SpaceWrite =
	| { op: 'create' | 'put'; space: string; collection: string; rkey: string; record: Record<string, unknown> }
	| { op: 'delete'; space: string; collection: string; rkey: string };

const missing = (e: unknown, code: string) => e instanceof XrpcError && e.code === code;

/** The member's private preferences space, where their mutes live. Only they and the AppViews they grant can read it. */
const preferencesSpace = (did: string) => `at:space/${did}/${NS}.actor.preferences/self`;

/**
 * One write into a space as the member: through Colibri's polyfill while their PDS doesn't host spaces,
 * else on their PDS. A put creates the record if it isn't there; a delete of a missing record is a no-op.
 */
async function writeSpace(m: Member, w: SpaceWrite): Promise<void> {
	const { space, collection, rkey } = w;
	const value = w.op === 'delete' ? undefined : { $type: collection, ...w.record };
	if (await hosted(m)) {
		const apply = (kind: string) =>
			m.procedure(`${NS}.polyfill.applyWrites`, {
				space,
				writes: [{ $type: `${NS}.polyfill.applyWrites#${kind}`, collection, rkey, ...(value ? { value } : {}) }]
			});
		try {
			await apply(w.op === 'put' ? 'update' : w.op);
		} catch (e) {
			if (!missing(e, 'RecordNotFound')) throw e;
			if (w.op === 'put') await apply('create');
		}
		return;
	}
	const run = () =>
		w.op === 'delete'
			? m.procedure('com.atproto.space.deleteRecord', { space, repo: m.did, collection, rkey }, { appview: false })
			: m.procedure(`com.atproto.space.${w.op === 'put' ? 'putRecord' : 'createRecord'}`,
				{ space, repo: m.did, collection, rkey, record: value }, { appview: false });
	try {
		await run();
	} catch (e) {
		if (w.op === 'delete' && missing(e, 'RecordNotFound')) return;
		// The preferences space is created on first use, as Colibri's own client does.
		if (!(missing(e, 'SpaceNotFound') && space === preferencesSpace(m.did))) throw e;
		await m.procedure('com.atproto.space.createSpace', {
			spaceType: `${NS}.actor.preferences`, skey: 'self', policy: { $type: 'com.atproto.memberspace.policy' }
		}, { appview: false });
		await run();
	}
}

/** The member's own records of one collection in a space. */
async function listSpace(m: Member, space: string, collection: string) {
	const params = { space, collection, limit: 100 };
	try {
		type Page = { records: { uri: string; value: Record<string, unknown> }[] };
		const { records } = (await hosted(m))
			? await m.get<Page>(`${NS}.polyfill.listRecords`, params)
			: await m.pds<Page>('com.atproto.space.listRecords', { ...params, repo: m.did });
		return records.map((r) => ({ rkey: r.uri.slice(r.uri.lastIndexOf('/') + 1), value: r.value }));
	} catch (e) {
		if (missing(e, 'SpaceNotFound') || missing(e, 'RepoNotFound')) return [];
		throw e;
	}
}

/** Writes one record into a space (a channel or a thread) as the member. */
export async function createSpaceRecord(m: Member, space: string, collection: string, record: Record<string, unknown>) {
	const rkey = TID.now();
	await writeSpace(m, { op: 'create', space, collection, rkey, record });
	return rkey;
}

// ---- Notifications: Colibri's own options. A thread can be followed (every reply) or muted; a channel muted.

export type MuteSubject = { thread: string } | { channel: string };
interface Mute { subject: { $type: string; thread?: string; channel?: string; did?: string }; createdAt: string }

const MUTE = `${NS}.actor.mute`;
const subjectOf = (s: MuteSubject) =>
	'thread' in s ? { $type: `${NS}.actor.defs#mutedThread`, thread: s.thread } : { $type: `${NS}.actor.defs#mutedChannel`, channel: s.channel };
const sameSubject = (a: Mute['subject'] | undefined, b: MuteSubject) =>
	!!a && ('thread' in b ? a.thread === b.thread : a.channel === b.channel);

/** The member's mutes, as the AppView holds them. Pages read them cached for 30s; any write clears that. */
export async function getMutes(m: Member, fresh = false): Promise<Mute[]> {
	type Prefs = { preferences: { mutes?: Mute[] } };
	const { preferences } = fresh ? await m.get<Prefs>(`${NS}.actor.getPreferences`) : await m.read<Prefs>(`${NS}.actor.getPreferences`, {}, 30_000);
	return preferences.mutes ?? [];
}

/** Mutes or unmutes a thread or channel: the record in the member's preferences space, then the whole list to the AppView. */
export async function setMuted(m: Member, subject: MuteSubject, muted: boolean) {
	const mutes = await getMutes(m, true);
	const has = mutes.some((x) => sameSubject(x.subject, subject));
	if (muted === has) return;
	const space = preferencesSpace(m.did);
	let next: Mute[];
	if (muted) {
		const mute = { subject: subjectOf(subject), createdAt: new Date().toISOString() };
		await writeSpace(m, { op: 'create', space, collection: MUTE, rkey: TID.now(), record: mute });
		next = [...mutes, mute];
	} else {
		const records = await listSpace(m, space, MUTE);
		for (const r of records.filter((r) => sameSubject((r.value as unknown as Mute).subject, subject)))
			await writeSpace(m, { op: 'delete', space, collection: MUTE, rkey: r.rkey });
		next = mutes.filter((x) => !sameSubject(x.subject, subject));
	}
	await m.procedure(`${NS}.actor.putMutes`, { mutes: next });
}

/** Follows or unfollows a thread: the member's follow record in the thread's own space. */
export function setFollowing(m: Member, thread: string, follow: boolean) {
	const target = { space: thread, collection: `${NS}.thread.follow`, rkey: 'self' };
	return writeSpace(m, follow ? { op: 'put', ...target, record: { createdAt: new Date().toISOString() } } : { op: 'delete', ...target });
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

// The forum's reads. Anonymous visitors get the reader account's shared,
// cached view (reader.ts); signed-in members get their own (member.ts).
import { error, isHttpError } from '@sveltejs/kit';
import { COLIBRI_COMMUNITY, PUBLIC_CHANNELS } from '$app/env/private';
import { read as readerRead, readerConfigured } from './reader.ts';
import { member } from './member.ts';
import { XrpcError, type Read } from './xrpc.ts';
import { CHANNEL_TEXT, CHANNEL_THREAD, spaceKey, spaceUri } from '#lib/colibri/space.ts';
import type {
	CategoryView,
	ChannelView,
	CommunityView,
	MessageView,
	ProfileView,
	ThreadView
} from '#lib/colibri/types.ts';

const NS = 'social.colibri.beta';
const community = COLIBRI_COMMUNITY;

/** The channel keys guests may read, or null for every channel the reader can see ("*"). See PUBLIC_CHANNELS. */
const publicChannels: Set<string> | null = PUBLIC_CHANNELS.trim() === '*' ? null
	: new Set(PUBLIC_CHANNELS.trim() === 'off' ? [] : PUBLIC_CHANNELS.split(',').map((k) => k.trim()).filter(Boolean));
/** Whether a channel, given by its space URI, is listed as public. */
const listed = (channelSpace: string) => !publicChannels || publicChannels.has(spaceKey(channelSpace));

/** Turns "you can't see this" and "no such thing" into a 404, and the rest into a 502. */
function notFound(e: unknown): never {
	if (isHttpError(e)) throw e;
	if (e instanceof XrpcError) {
		if (e.status === 403 || e.status === 404 || /NotFound|Forbidden/.test(e.code)) error(404, 'Not found');
		error(502, `Colibri answered: ${e.message}`);
	}
	throw e;
}

export interface Section {
	key: string;
	name: string;
	channels: ChannelView[];
}

export interface MessagePage {
	messages: MessageView[];
	threads?: ThreadView[];
	cursor?: string;
	forwardCursor?: string;
}

/**
 * The forum as one viewer sees it. `publicOnly` guards anonymous pages twice
 * over, even if the reader account happens to be able to see more: anything
 * Colibri marks private never reaches them, and neither does any channel, or a
 * thread in a channel, that isn't listed in PUBLIC_CHANNELS.
 */
export function createForum(read: Read, publicOnly: boolean) {
	const hideChannel = (c: ChannelView) => publicOnly && (!!c.private || !listed(c.space));
	const hideThread = (t: ThreadView) => publicOnly && (!!t.private || !listed(t.channel));

	async function getCommunity() {
		const { community: view } = await read<{ community: CommunityView }>(`${NS}.community.getCommunity`, {
			community
		}, 60_000);
		return view;
	}

	/** The sidebar: readable text channels, grouped by category in the community's order. */
	async function getSections(): Promise<Section[]> {
		const [{ categories }, { channels }] = await Promise.all([
			read<{ categories: CategoryView[] }>(`${NS}.community.listCategories`, { community }, 30_000),
			read<{ channels: ChannelView[] }>(`${NS}.community.listChannels`, { community }, 30_000)
		]).catch((e) => {
			if (e instanceof XrpcError && /not a member/i.test(e.message))
				error(503, publicOnly
					? "This forum's reader account isn't a member of the community on Colibri yet."
					: "You aren't a member of this community on Colibri yet. Join it there to read here.");
			throw e;
		});
		const visible = (c: ChannelView) => c.type === CHANNEL_TEXT && c.viewer?.canRead !== false && !hideChannel(c);
		const placed = new Set(categories.flatMap((c) => c.channels.map((ch) => ch.space)));
		const loose = channels.filter((c) => visible(c) && !placed.has(c.space));
		const sections = categories
			.map((c) => ({ key: c.rkey, name: c.name, channels: c.channels.filter(visible) }))
			.filter((s) => s.channels.length);
		return loose.length ? [{ key: '', name: '', channels: loose }, ...sections] : sections;
	}

	async function getChannel(key: string) {
		try {
			const { channel } = await read<{ channel: ChannelView }>(`${NS}.channel.getChannel`, {
				channel: spaceUri(community, CHANNEL_TEXT, key)
			});
			if (hideChannel(channel)) error(404, 'Not found');
			return channel;
		} catch (e) {
			notFound(e);
		}
	}

	async function listThreads(opts: { channel?: string; cursor?: string; limit?: number } = {}) {
		try {
			const page = await read<{ threads: ThreadView[]; cursor?: string }>(`${NS}.thread.listThreads`, {
				community,
				channel: opts.channel ? spaceUri(community, CHANNEL_TEXT, opts.channel) : undefined,
				cursor: opts.cursor,
				limit: opts.limit ?? 50
			});
			return { ...page, threads: page.threads.filter((t) => !hideThread(t)) };
		} catch (e) {
			notFound(e);
		}
	}

	async function getThread(key: string) {
		try {
			const { thread } = await read<{ thread: ThreadView }>(`${NS}.thread.getThread`, {
				thread: spaceUri(community, CHANNEL_THREAD, key)
			});
			if (hideThread(thread)) error(404, 'Not found');
			return thread;
		} catch (e) {
			notFound(e);
		}
	}

	
	/**
	 * Messages in a channel or a thread. Colibri lists newest first; `oldestFirst`
	 * reads from the start, as a forum thread does.
	 */
	async function listMessages(
		space: string,
		opts: { cursor?: string; around?: string; oldestFirst?: boolean; limit?: number } = {}
	) {
		try {
			return await read<MessagePage>(`${NS}.channel.listMessages`, {
				channel: space,
				cursor: opts.cursor,
				around: opts.around,
				reverse: opts.oldestFirst || undefined,
				limit: opts.limit ?? 50
			});
		} catch (e) {
			notFound(e);
		}
	}

	async function getProfile(actor: string) {
		try {
			const { profile } = await read<{ profile: ProfileView }>(`${NS}.actor.getProfile`, { actor }, 60_000);
			return profile;
		} catch (e) {
			notFound(e);
		}
	}

	/** Profiles for a set of DIDs, for avatar stacks. Unknown or failing ones are left out. */
	async function getProfiles(dids: Iterable<string>, max = 80) {
		const unique = [...new Set(dids)].slice(0, max);
		const found = await Promise.all(unique.map((d) => getProfile(d).catch(() => undefined)));
		return Object.fromEntries(found.filter((p) => !!p).map((p) => [p.did, p])) as Record<string, ProfileView>;
	}

	/** The people to show on a thread row: who started it, then the most recent posters. */
	const facesOf = (t: ThreadView) => [...new Set([t.createdBy, t.lastMessage?.author, ...(t.participants ?? [])].filter((d) => !!d))].slice(0, 5) as string[];

	return { getCommunity, getSections, getChannel, listThreads, getThread, listMessages, getProfile, getProfiles, facesOf };
}

export type Forum = ReturnType<typeof createForum>;

const publicForum = createForum(readerRead, true);

/** The reader's forum, for things that shouldn't depend on the member's own read working. */
export const readerForum = () => (readerConfigured() ? publicForum : null);

/** The forum for this request: the member's own view when signed in. */
export function forumFor(locals: App.Locals): Forum | null {
	if (locals.session && locals.did) return createForum(member(locals.session, locals.did).read, false);
	return readerConfigured() ? publicForum : null;
}

/** Like forumFor, but a page that can't be read answers 503. */
export function forum(locals: App.Locals): Forum {
	const f = forumFor(locals);
	if (!f) error(503, 'This forum has no reader account configured yet.');
	return f;
}

/** The signed-in member, for writes; 401 otherwise. */
export function signedIn(locals: App.Locals) {
	if (!locals.session || !locals.did) error(401, 'Sign in to post.');
	return member(locals.session, locals.did);
}

export { community };

export { spaceKey };

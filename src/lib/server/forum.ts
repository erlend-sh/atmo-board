// The forum's reads, all through the reader account (see reader.ts).
import { error, isHttpError } from '@sveltejs/kit';
import { COLIBRI_COMMUNITY } from '$app/env/private';
import { read, XrpcError } from './reader';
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

// Guard: anything Colibri marks private never reaches an anonymous page, even
// if the reader account happens to be able to see it.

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

export async function getCommunity() {
	const { community: view } = await read<{ community: CommunityView }>(`${NS}.community.getCommunity`, {
		community
	}, 60_000);
	return view;
}

/** The sidebar: readable text channels, grouped by category in the community's order. */
export async function getSections(): Promise<Section[]> {
	const [{ categories }, { channels }] = await Promise.all([
		read<{ categories: CategoryView[] }>(`${NS}.community.listCategories`, { community }, 30_000),
		read<{ channels: ChannelView[] }>(`${NS}.community.listChannels`, { community }, 30_000)
	]).catch((e) => {
		// Colibri answers Forbidden until the reader account has joined the community.
		if (e instanceof XrpcError && /not a member/i.test(e.message))
			error(503, "This forum's reader account isn't a member of the community on Colibri yet.");
		throw e;
	});
	const visible = (c: ChannelView) => c.type === CHANNEL_TEXT && c.viewer?.canRead !== false && !c.private;
	const placed = new Set(categories.flatMap((c) => c.channels.map((ch) => ch.space)));
	const loose = channels.filter((c) => visible(c) && !placed.has(c.space));
	const sections = categories
		.map((c) => ({ key: c.rkey, name: c.name, channels: c.channels.filter(visible) }))
		.filter((s) => s.channels.length);
	return loose.length ? [{ key: '', name: '', channels: loose }, ...sections] : sections;
}

export async function getChannel(key: string) {
	try {
		const { channel } = await read<{ channel: ChannelView }>(`${NS}.channel.getChannel`, {
			channel: spaceUri(community, CHANNEL_TEXT, key)
		});
		if (channel.private) error(404, 'Not found');
		return channel;
	} catch (e) {
		notFound(e);
	}
}

export async function listThreads(opts: { channel?: string; cursor?: string; limit?: number } = {}) {
	try {
		const page = await read<{ threads: ThreadView[]; cursor?: string }>(`${NS}.thread.listThreads`, {
			community,
			channel: opts.channel ? spaceUri(community, CHANNEL_TEXT, opts.channel) : undefined,
			cursor: opts.cursor,
			limit: opts.limit ?? 50
		});
		return { ...page, threads: page.threads.filter((t) => !t.private) };
	} catch (e) {
		notFound(e);
	}
}

export async function getThread(key: string) {
	try {
		const { thread } = await read<{ thread: ThreadView }>(`${NS}.thread.getThread`, {
			thread: spaceUri(community, CHANNEL_THREAD, key)
		});
		if (thread.private) error(404, 'Not found');
		return thread;
	} catch (e) {
		notFound(e);
	}
}

export interface MessagePage {
	messages: MessageView[];
	threads?: ThreadView[];
	cursor?: string;
	forwardCursor?: string;
}

/**
 * Messages in a channel or a thread. Colibri lists newest first; `oldestFirst`
 * reads from the start, as a forum thread does.
 */
export async function listMessages(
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

export async function getProfile(actor: string) {
	try {
		const { profile } = await read<{ profile: ProfileView }>(`${NS}.actor.getProfile`, { actor }, 60_000);
		return profile;
	} catch (e) {
		notFound(e);
	}
}

export { spaceKey };

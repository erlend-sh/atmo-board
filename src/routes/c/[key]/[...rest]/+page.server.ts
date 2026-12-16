import { fail, redirect } from '@sveltejs/kit';
import { community, forum, signedIn } from '#lib/server/forum.ts';
import { getMutes, member, postMessage, setMuted } from '#lib/server/member.ts';
import { readText, writeFailed } from '#lib/server/actions.ts';
import { channelHref, threadHref } from '#lib/colibri/space.ts';
import { isMessage, type ThreadView } from '#lib/colibri/types.ts';
import type { Actions, PageServerLoad } from './$types';

// /c/{key}/{slug}       the channel's threads
// /c/{key}/{slug}/chat  the channel's own message stream
export const load: PageServerLoad = async ({ locals, params, url }) => {
	const f = forum(locals);
	const channel = await f.getChannel(params.key);
	const chat = params.rest.split('/')[1] === 'chat';
	const canonical = channelHref(channel, chat);
	if (url.pathname !== canonical) redirect(301, canonical + url.search);

	const cursor = url.searchParams.get('cursor') ?? undefined;
	// Whether a signed-in member has muted this channel, for the bell. A failure just leaves it at normal.
	const muted = locals.session && locals.did
		? getMutes(member(locals.session, locals.did)).then((ms) => ms.some((x) => x.subject.channel === channel.space), () => false)
		: Promise.resolve(false);
	if (chat) {
		const [page, isMuted] = await Promise.all([f.listMessages(channel.space, { cursor }), muted]);
		return { channel, chat, muted: isMuted, messages: page.messages.toReversed(), threads: [], cursor: page.cursor, people: {}, faces: {}, chatRow: null };
	}
	const [page, recent, isMuted] = await Promise.all([
		f.listThreads({ channel: params.key, cursor }),
		f.listMessages(channel.space, { limit: 30 }),
		muted
	]);
	const faces = Object.fromEntries(page.threads.map((t) => [t.space, f.facesOf(t)]));
	const people = await f.getProfiles(Object.values(faces).flat());
	// For the grey strip: who has spoken lately, newest first; how many this past week and this past hour.
	const latest = recent.messages.filter(isMessage);
	const speakers = [...new Map(latest.map((m) => [m.author.did, m.author])).values()];
	const weekAgo = Date.now() - 7 * 86_400_000;
	const chatRow = {
		participants: speakers.slice(0, 5),
		active: new Set(latest.filter((m) => Date.parse(m.createdAt) > weekAgo).map((m) => m.author.did)).size,
		hour: new Set(latest.filter((m) => Date.parse(m.createdAt) > Date.now() - 3_600_000).map((m) => m.author.did)).size,
		hourPeople: [...new Map(latest.filter((m) => Date.parse(m.createdAt) > Date.now() - 3_600_000).map((m) => [m.author.did, m.author])).values()].slice(0, 5),
		lastActivityAt: latest[0]?.createdAt
	};
	return { channel, chat, muted: isMuted, messages: [], threads: page.threads, cursor: page.cursor, people, faces, chatRow };
};

export const actions: Actions = {
	/** A message in the channel's chat. */
	send: async ({ locals, params, request }) => {
		const m = signedIn(locals);
		const channel = await forum(locals).getChannel(params.key);
		const input = readText(await request.formData());
		if ('error' in input) return input.error;
		try {
			await postMessage(m, channel.space, input.text, input.parent);
		} catch (e) {
			return writeFailed(e);
		}
		return { sent: true };
	},

	/** The bell: mute or unmute the channel. */
	notify: async ({ locals, params, request }) => {
		const m = signedIn(locals);
		const channel = await forum(locals).getChannel(params.key);
		const level = String((await request.formData()).get('level'));
		if (!['normal', 'muted'].includes(level)) return fail(400, { error: 'Unknown notification level.' });
		try {
			await setMuted(m, { channel: channel.space }, level === 'muted');
		} catch (e) {
			return writeFailed(e);
		}
		return { notify: level };
	},

	/** A new thread: Colibri creates its space, then the first post goes into it. */
	newThread: async ({ locals, params, request }) => {
		const m = signedIn(locals);
		const channel = await forum(locals).getChannel(params.key);
		const data = await request.formData();
		const name = String(data.get('title') ?? '').trim();
		const input = readText(data);
		if (!name || name.length > 128) return fail(400, { error: 'Give the thread a title of up to 128 characters.' });
		if ('error' in input) return input.error;
		let thread: ThreadView;
		try {
			({ thread } = await m.procedure<{ thread: ThreadView }>('social.colibri.beta.thread.create', {
				community,
				channel: channel.space,
				name
			}));
			await postMessage(m, thread.space, input.text);
		} catch (e) {
			return writeFailed(e);
		}
		redirect(303, threadHref(thread));
	}
};

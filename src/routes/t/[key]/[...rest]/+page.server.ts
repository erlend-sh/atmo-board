import { fail, redirect } from '@sveltejs/kit';
import { forum, signedIn, spaceKey } from '#lib/server/forum.ts';
import { postMessage, setFollowing, setMuted } from '#lib/server/member.ts';
import { readText, writeFailed } from '#lib/server/actions.ts';
import { threadHref } from '#lib/colibri/space.ts';
import type { Actions, PageServerLoad } from './$types';

// /t/{key}/{slug}            a thread, from its first post
// /t/{key}/{slug}/{message}  the same thread, opened around one message
export const load: PageServerLoad = async ({ locals, params, url }) => {
	const f = forum(locals);
	const thread = await f.getThread(params.key);
	const target = params.rest.split('/')[1] || undefined;
	const canonical = threadHref(thread, target);
	if (url.pathname !== canonical) redirect(301, canonical + url.search);

	const cursor = url.searchParams.get('cursor') ?? undefined;
	const [page, channel] = await Promise.all([
		target && !cursor
			? f.listMessages(thread.space, { around: target }).then((p) => ({ ...p, messages: p.messages.toReversed() }))
			: f.listMessages(thread.space, { cursor, oldestFirst: true }),
		f.getChannel(spaceKey(thread.channel)).catch(() => undefined)
	]);
	return { thread, channel, target, ...page };
};

export const actions: Actions = {
	reply: async ({ locals, params, request }) => {
		const m = signedIn(locals);
		const thread = await forum(locals).getThread(params.key);
		const input = readText(await request.formData());
		if ('error' in input) return input.error;
		try {
			await postMessage(m, thread.space, input.text, input.parent);
		} catch (e) {
			return writeFailed(e);
		}
		return { sent: true };
	},

	/** The bell: follow the thread, leave it at normal, or mute it. */
	notify: async ({ locals, params, request }) => {
		const m = signedIn(locals);
		const thread = await forum(locals).getThread(params.key);
		const level = String((await request.formData()).get('level'));
		if (!['following', 'normal', 'muted'].includes(level)) return fail(400, { error: 'Unknown notification level.' });
		try {
			await setFollowing(m, thread.space, level === 'following');
			await setMuted(m, { thread: thread.space }, level === 'muted');
		} catch (e) {
			return writeFailed(e);
		}
		return { notify: level };
	}
};

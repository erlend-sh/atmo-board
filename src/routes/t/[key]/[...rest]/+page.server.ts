import { redirect } from '@sveltejs/kit';
import { getChannel, getThread, listMessages, spaceKey } from '#lib/server/forum.ts';
import { threadHref } from '#lib/colibri/space.ts';
import type { PageServerLoad } from './$types';

// /t/{key}/{slug}            a thread, from its first post
// /t/{key}/{slug}/{message}  the same thread, opened around one message
export const load: PageServerLoad = async ({ params, url }) => {
	const thread = await getThread(params.key);
	const target = params.rest.split('/')[1] || undefined;
	const canonical = threadHref(thread, target);
	if (url.pathname !== canonical) redirect(301, canonical + url.search);

	const cursor = url.searchParams.get('cursor') ?? undefined;
	const [page, channel] = await Promise.all([
		target && !cursor
			? listMessages(thread.space, { around: target }).then((p) => ({ ...p, messages: p.messages.toReversed() }))
			: listMessages(thread.space, { cursor, oldestFirst: true }),
		getChannel(spaceKey(thread.channel)).catch(() => undefined)
	]);
	return { thread, channel, target, ...page };
};

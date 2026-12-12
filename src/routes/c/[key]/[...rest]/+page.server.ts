import { redirect } from '@sveltejs/kit';
import { getChannel, listMessages, listThreads } from '#lib/server/forum.ts';
import { channelHref } from '#lib/colibri/space.ts';
import type { PageServerLoad } from './$types';

// /c/{key}/{slug}       the channel's threads
// /c/{key}/{slug}/chat  the channel's own message stream
export const load: PageServerLoad = async ({ params, url }) => {
	const channel = await getChannel(params.key);
	const chat = params.rest.split('/')[1] === 'chat';
	const canonical = channelHref(channel, chat);
	if (url.pathname !== canonical) redirect(301, canonical + url.search);

	const cursor = url.searchParams.get('cursor') ?? undefined;
	if (chat) {
		const page = await listMessages(channel.space, { cursor });
		return { channel, chat, messages: page.messages.toReversed(), threads: [], cursor: page.cursor };
	}
	const page = await listThreads({ channel: params.key, cursor });
	return { channel, chat, messages: [], threads: page.threads, cursor: page.cursor };
};

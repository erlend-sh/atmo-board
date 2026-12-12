import { error } from '@sveltejs/kit';
import { readerForum } from '#lib/server/forum.ts';
import { groupConfigured, listArticles } from '#lib/server/group.ts';
import { XrpcError } from '#lib/server/xrpc.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!groupConfigured()) error(404, 'Not found');
	const articles = await listArticles().catch((e) => {
		if (e instanceof XrpcError) error(502, `The group host answered: ${e.message}`);
		throw e;
	});
	const people = (await readerForum()?.getProfiles(articles.map((a) => a.author))) ?? {};
	return { articles, people };
};

import { error } from '@sveltejs/kit';
import { getWiki, wikiConfigured } from '#lib/server/wiki.ts';
import { XrpcError } from '#lib/server/xrpc.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!wikiConfigured()) error(404, 'Not found');
	const wiki = await getWiki().catch((e) => {
		if (e instanceof XrpcError) error(502, `The wiki couldn't be read: ${e.message}`);
		throw e;
	});
	return { wiki: { ...wiki, pages: wiki.pages.map(({ content: _, ...p }) => p) } };
};

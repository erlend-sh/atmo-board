import { error } from '@sveltejs/kit';
import { getWikiPage, wikiConfigured } from '#lib/server/wiki.ts';
import { XrpcError } from '#lib/server/xrpc.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!wikiConfigured()) error(404, 'Not found');
	const found = await getWikiPage(params.slug).catch((e) => {
		if (e instanceof XrpcError) error(502, `The wiki couldn't be read: ${e.message}`);
		throw e;
	});
	if (!found) error(404, 'This page is not in the wiki');
	return found;
};

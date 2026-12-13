import { error } from '@sveltejs/kit';
import { getLinks, linksConfigured } from '#lib/server/links.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!linksConfigured()) error(404, 'Not found');
	const collection = await getLinks().catch((e) => error(502, `Semble answered: ${e instanceof Error ? e.message : e}`));
	return { collection };
};

import { readerConfigured } from '#lib/server/reader.ts';
import { getCommunity, getSections } from '#lib/server/forum.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async () => {
	if (!readerConfigured()) return { configured: false as const };
	const [community, sections] = await Promise.all([getCommunity(), getSections()]);
	return { configured: true as const, community, sections };
};

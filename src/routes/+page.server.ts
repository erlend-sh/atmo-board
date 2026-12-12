import { readerConfigured } from '#lib/server/reader.ts';
import { listThreads } from '#lib/server/forum.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	if (!readerConfigured()) return { threads: [], cursor: undefined };
	const page = await listThreads({ cursor: url.searchParams.get('cursor') ?? undefined });
	return { threads: page.threads, cursor: page.cursor };
};

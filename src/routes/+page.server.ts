import { forumFor } from '#lib/server/forum.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const forum = forumFor(locals);
	if (!forum) return { threads: [], cursor: undefined };
	const page = await forum.listThreads({ cursor: url.searchParams.get('cursor') ?? undefined });
	return { threads: page.threads, cursor: page.cursor };
};

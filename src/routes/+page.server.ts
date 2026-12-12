import { forumFor } from '#lib/server/forum.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const forum = forumFor(locals);
	if (!forum) return { threads: [], cursor: undefined, people: {}, faces: {} };
	const page = await forum.listThreads({ cursor: url.searchParams.get('cursor') ?? undefined });
	const faces = Object.fromEntries(page.threads.map((t) => [t.space, forum.facesOf(t)]));
	const people = await forum.getProfiles(Object.values(faces).flat());
	return { threads: page.threads, cursor: page.cursor, people, faces };
};

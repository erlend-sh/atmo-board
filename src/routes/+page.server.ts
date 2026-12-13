import { forumFor } from '#lib/server/forum.ts';
import { getWiki, wikiConfigured } from '#lib/server/wiki.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const forum = forumFor(locals);
	if (!forum) return { threads: [], cursor: undefined, people: {}, faces: {}, starters: [] };
	// "New here?" in the grey strip: the wiki's welcome pages, where it has them.
	const starters = wikiConfigured()
		? getWiki().then((w) => w.pages.filter((p) => /^(home|getting-started|welcome|code-of-conduct|faq)$/.test(p.slug)).map((p) => ({ slug: p.slug, title: p.title })), () => [])
		: Promise.resolve([]);
	const page = await forum.listThreads({ cursor: url.searchParams.get('cursor') ?? undefined });
	const faces = Object.fromEntries(page.threads.map((t) => [t.space, forum.facesOf(t)]));
	const people = await forum.getProfiles(Object.values(faces).flat());
	return { threads: page.threads, cursor: page.cursor, people, faces, starters: await starters };
};

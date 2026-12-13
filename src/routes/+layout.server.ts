import { forumFor, readerForum } from '#lib/server/forum.ts';
import { groupConfigured } from '#lib/server/group.ts';
import { wikiConfigured } from '#lib/server/wiki.ts';
import { linksConfigured } from '#lib/server/links.ts';
import { signInEnabled } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';
import type { ProfileView } from '#lib/colibri/types.ts';

export const load: LayoutServerLoad = async ({ locals }) => {
	const forum = forumFor(locals);
	if (!forum) return { configured: false as const, viewer: null, signInEnabled };
	const [community, sections, viewer] = await Promise.all([
		forum.getCommunity(),
		forum.getSections(),
		locals.did ? viewerProfile(locals.did, forum) : null
	]);
	return { configured: true as const, community, sections, viewer, signInEnabled, group: groupConfigured(), wiki: wikiConfigured(), links: linksConfigured() };
};

/** The signed-in member's profile. If it can't be read, they are still signed in:
 *  try the reader's view, then fall back to the bare DID. */
async function viewerProfile(did: string, forum: NonNullable<ReturnType<typeof forumFor>>) {
	const viaMember = await forum.getProfile(did).catch((e) => (console.warn('viewer profile (member read) failed', did, e?.message ?? e), null));
	if (viaMember) return viaMember;
	const viaReader = await readerForum()?.getProfile(did).catch(() => null);
	return viaReader ?? ({ did, handle: did, displayName: '', isBot: false } satisfies ProfileView);
}

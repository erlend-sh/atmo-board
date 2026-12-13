import { forumFor, readerForum } from '#lib/server/forum.ts';
import { groupConfigured } from '#lib/server/group.ts';
import { wikiConfigured } from '#lib/server/wiki.ts';
import { linksConfigured } from '#lib/server/links.ts';
import { signInEnabled } from '#lib/server/auth.ts';
import { MY_CHANNELS } from '$app/env/private';
import { FOLD, SIDE_ALL, parseFold } from '#lib/sidebar.ts';
import type { LayoutServerLoad } from './$types';
import type { ProfileView } from '#lib/colibri/types.ts';

const myChannels = MY_CHANNELS.split(',').map((k) => k.trim()).filter(Boolean).slice(0, 5);

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	const forum = forumFor(locals);
	if (!forum) return { configured: false as const, viewer: null, signInEnabled };
	const [community, sections, viewer] = await Promise.all([
		forum.getCommunity(),
		forum.getSections(),
		locals.did ? viewerProfile(locals.did, forum) : null
	]);
	// The sidebar: My channels, and whether every channel shows (see src/lib/sidebar.ts).
	const side = { mine: myChannels, all: cookies.get(SIDE_ALL) === '1', fold: parseFold(cookies.get(FOLD)) };
	return { configured: true as const, community, sections, side, viewer, signInEnabled, group: groupConfigured(), wiki: wikiConfigured(), links: linksConfigured() };
};

/** The signed-in member's profile. If it can't be read, they are still signed in:
 *  try the reader's view, then fall back to the bare DID. */
async function viewerProfile(did: string, forum: NonNullable<ReturnType<typeof forumFor>>) {
	const viaMember = await forum.getProfile(did).catch((e) => (console.warn('viewer profile (member read) failed', did, e?.message ?? e), null));
	if (viaMember) return viaMember;
	const viaReader = await readerForum()?.getProfile(did).catch(() => null);
	return viaReader ?? ({ did, handle: did, displayName: '', isBot: false } satisfies ProfileView);
}

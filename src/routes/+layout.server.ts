import { forumFor } from '#lib/server/forum.ts';
import { signInEnabled } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const forum = forumFor(locals);
	if (!forum) return { configured: false as const, viewer: null, signInEnabled };
	const [community, sections, viewer] = await Promise.all([
		forum.getCommunity(),
		forum.getSections(),
		locals.did ? forum.getProfile(locals.did).catch(() => null) : null
	]);
	return { configured: true as const, community, sections, viewer, signInEnabled };
};

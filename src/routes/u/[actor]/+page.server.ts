import { forum } from '#lib/server/forum.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => ({
	profile: await forum(locals).getProfile(params.actor)
});

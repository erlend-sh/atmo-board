import { getProfile } from '#lib/server/forum.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => ({ profile: await getProfile(params.actor) });

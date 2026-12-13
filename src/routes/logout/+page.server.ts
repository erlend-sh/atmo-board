// Signing out is a plain form posted here, so it works without JavaScript.
import { error, redirect } from '@sveltejs/kit';
import { atproto } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
	default: async () => {
		if (!atproto) redirect(303, '/');
		try {
			await atproto.api.logout();
		} catch {
			error(502, "Couldn't sign out. Try again.");
		}
		redirect(303, '/');
	}
};

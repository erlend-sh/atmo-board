// Signing in is a plain form, so it works without JavaScript: the action asks
// the sign-in library for the member's authorization URL and redirects there.
import { fail, isHttpError, isRedirect, redirect } from '@sveltejs/kit';
import { atproto } from '#lib/server/auth.ts';
import type { Actions } from './$types';

/** Only a local path: never send someone off-site after signing in. */
const localPath = (r: string | null | undefined) =>
	r && r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') ? r : '/';

export const actions: Actions = {
	default: async ({ request }) => {
		if (!atproto) return fail(503, { handle: '', failure: 'Signing in is turned off on this forum.' });
		const form = await request.formData();
		const handle = String(form.get('handle') ?? '').trim().replace(/^@/, '');
		const returnTo = localPath(String(form.get('returnTo') ?? ''));
		if (!handle.startsWith('did:') && (!handle.includes('.') || handle.length < 4))
			return fail(400, { handle, failure: 'Enter your full handle, such as you.bsky.social.' });
		let url: string;
		try {
			({ url } = await atproto.api.startLogin({ handle, returnTo }));
		} catch (e) {
			if (isRedirect(e)) throw e;
			if (!isHttpError(e)) console.warn('sign-in could not start', e instanceof Error ? e.message : e);
			return fail(400, { handle, failure: "Couldn't start signing in. Check the handle and try again." });
		}
		// Off-site on purpose: the member's own authorization server, which the sign-in library resolved.
		redirect(303, url, { external: true });
	}
};

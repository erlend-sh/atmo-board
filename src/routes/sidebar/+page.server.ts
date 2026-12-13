// The sidebar's "show all channels" switch is a plain form posted here, so it works without JavaScript.
// It flips a cookie the layout reads, then goes back to the page it came from.
import { redirect } from '@sveltejs/kit';
import { localPath, SIDE_ALL, FOLD } from '#lib/sidebar.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

const year = 60 * 60 * 24 * 365;

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const all = form.get('all') === '1';
		if (all) cookies.set(SIDE_ALL, '1', { path: '/', maxAge: year, httpOnly: false, sameSite: 'lax' });
		else cookies.delete(SIDE_ALL, { path: '/' });
		// My channels folds by itself while every channel shows, and opens again when they don't: forget any manual fold.
		const fold = (cookies.get(FOLD) ?? '').split(',').filter((k) => k && k.slice(1) !== 'my');
		if (fold.length) cookies.set(FOLD, fold.join(','), { path: '/', maxAge: year, httpOnly: false, sameSite: 'lax' });
		else cookies.delete(FOLD, { path: '/' });
		redirect(303, localPath(String(form.get('returnTo') ?? '')));
	}
};

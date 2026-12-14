import type { Handle } from '@sveltejs/kit/hooks';
import { isRedirect } from '@sveltejs/kit';
import { atproto } from '#lib/server/auth.ts';
import { startWarming } from '#lib/server/warm.ts';

/** Runs once when the server starts: fill the read cache before the first visitor arrives. */
export const init = () => {
	startWarming();
};

const readOnly: Handle = ({ event, resolve }) => {
	event.locals.session = null;
	event.locals.client = null;
	event.locals.did = null;
	return resolve(event);
};

/** The sign-in library turns a failed callback into a redirect with ?error=.
 *  Log it, so a sign-in that doesn't stick shows up in the server logs. */
const logSignIn: Handle = async ({ event, resolve }) => {
	if (event.url.pathname !== '/oauth/callback') return atproto!.handle({ event, resolve });
	let to = '';
	let status = 0;
	try {
		const response = await atproto!.handle({ event, resolve });
		to = response.headers.get('location') ?? '';
		status = response.status;
		return response;
	} catch (e) {
		if (isRedirect(e)) ({ location: to, status } = e);
		throw e;
	} finally {
		const failed = /[?&]error=/.test(to);
		console[failed ? 'warn' : 'info'](`sign-in callback ${failed ? 'failed' : 'ok'}: ${status} -> ${to.split('?')[0]}${failed ? ' ' + to.slice(to.indexOf('error=')) : ''}${event.url.searchParams.get('error') ? ' (server said ' + event.url.searchParams.get('error') + ')' : ''}`);
	}
};

export const handle: Handle = atproto ? logSignIn : readOnly;

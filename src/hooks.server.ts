import type { Handle } from '@sveltejs/kit/hooks';
import { atproto } from '#lib/server/auth.ts';

const readOnly: Handle = ({ event, resolve }) => {
	event.locals.session = null;
	event.locals.client = null;
	event.locals.did = null;
	return resolve(event);
};

export const handle: Handle = atproto?.handle ?? readOnly;

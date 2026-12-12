// Form handling shared by the pages that post.
import { fail, isHttpError } from '@sveltejs/kit';
import { XrpcError } from './xrpc.ts';
import { MAX_MESSAGE } from './member.ts';

export function readText(data: FormData) {
	const text = String(data.get('text') ?? '').trim();
	if (!text) return { error: fail(400, { error: 'Write something first.' }) };
	if (text.length > MAX_MESSAGE) return { error: fail(400, { error: `Keep it under ${MAX_MESSAGE} characters.` }) };
	const parent = String(data.get('parent') ?? '');
	return { text, parent: parent.startsWith('at://') ? { uri: parent } : undefined };
}

/** Turns a failed write into a message the composer can show. */
export function writeFailed(e: unknown) {
	if (isHttpError(e)) throw e;
	if (e instanceof XrpcError) {
		const why = e.status === 403 ? "You don't have permission to post here." : `Colibri answered: ${e.message}`;
		return fail(e.status >= 500 ? 502 : 400, { error: why });
	}
	console.error(e);
	return fail(500, { error: 'Something went wrong. Try again.' });
}

// Keeps the busiest public pages in the shared read cache, so a visitor never
// waits on a cold read from Colibri: once when the server starts, then every
// few minutes. It simply requests those pages from this server as a guest, so
// every read a page makes is warmed, whatever the page needs.
import { readerForum } from './forum.ts';
import { channelHref, threadHref } from '#lib/colibri/space.ts';

const EVERY_MS = 5 * 60_000;
const base = () => `http://127.0.0.1:${process.env.PORT || 3000}`;

async function warm() {
	const forum = readerForum();
	if (!forum) return;
	const started = Date.now();
	try {
		const [sections, latest] = await Promise.all([forum.getSections(), forum.listThreads({})]);
		const paths = [
			'/', '/docs', '/articles', '/links',
			...sections.flatMap((s) => s.channels).flatMap((c) => [channelHref(c), channelHref(c, true)]),
			// The threads on the front page are the ones most likely to be opened next.
			...latest.threads.slice(0, 10).map((t) => threadHref(t))
		];
		// A few at a time, so a warm round is never a burst on Colibri.
		for (let i = 0; i < paths.length; i += 4)
			await Promise.all(paths.slice(i, i + 4).map((p) => fetch(base() + p, { headers: { accept: 'text/html' } }).then((r) => r.arrayBuffer(), () => {})));
		console.info(`cache warmed: ${paths.length} pages in ${Date.now() - started} ms`);
	} catch (e) {
		console.warn('cache warm failed', e instanceof Error ? e.message : e);
	}
}

let timer: ReturnType<typeof setInterval> | undefined;

/** Starts warming the cache, once per server (not in development). */
export function startWarming() {
	if (timer || import.meta.env.DEV) return;
	// The server starts listening just after init; give it a moment.
	setTimeout(warm, 1000).unref?.();
	timer = setInterval(warm, EVERY_MS);
	timer.unref?.();
}

# Live updates

atmo-board shows a Colibri community as a fast, server-rendered forum. New posts should show up on an open page within a couple of seconds, without turning every reader into a long-lived connection to Colibri.

## Anonymous readers: poll a shared cache every 2 seconds

1. **The page is server-rendered.** A thread, a channel or a channel's chat arrives as finished HTML, so it loads fast and needs no JavaScript to read.
2. **A visible tab re-runs its loads every 2 seconds.** `src/lib/components/Poller.svelte` calls SvelteKit's `invalidateAll()` on an interval, plus once when the tab becomes visible again. Hidden tabs do nothing.
3. **The server answers from a short cache.** Every Colibri read goes through `read()` in `src/lib/server/reader.ts`, which keeps each answer for `READ_CACHE_MS` (2 seconds by default) and shares one in-flight request between everyone who asks at the same moment.

So the cost to Colibri doesn't grow with readers. A thread that 500 people have open costs one `listMessages` call every 2 seconds, the same as a thread one person has open. The sidebar and community header are cached for 30 and 60 seconds, since they rarely change.

What a reader pays is one small request to our own server every 2 seconds while the tab is in front. That is cheap for a self-hosted forum. If it ever isn't, the interval is one prop and the cache window is one env var.

## Signed-in members: Colibri's event socket

**Not built yet.** Members who sign in already hold an OAuth session with the `rpc:social.colibri.beta.sync.subscribeEvents` scope, which is what colibri.social's own client uses for realtime. Their tab could open that WebSocket and refresh the page when an event for the current channel or thread arrives, with the 2-second poll as the fallback. Until then, members get the same 2-second poll, answered from a short per-member cache (`src/lib/server/member.ts`) because their reads don't go through the shared reader cache.

## What we don't do

- No WebSocket from our server to anonymous readers. Polling a 2-second cache gets within a couple of seconds of a socket at a fraction of the moving parts, and a restart or a load balancer drops nothing.
- No presence or typing indicators on the public forum.

## Where it lives in the code

| Part | File |
|---|---|
| Shared read cache | `src/lib/server/reader.ts` (`read`, `READ_CACHE_MS`) |
| Members' cache | `src/lib/server/member.ts` (`read`, 1.5 seconds) |
| The poller | `src/lib/components/Poller.svelte`, mounted in `src/routes/+layout.svelte` |

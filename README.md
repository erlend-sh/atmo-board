# atmo-board

A web-first, anonymously readable forum for a [Colibri](https://colibri.social) community.

A community makes its space on colibri.social and self-hosts this app on its own domain, for example `forum.atmosphere.community`. Anyone can read the public channels and threads without an account; members sign in with their atproto account to post. Content stays in Colibri: the forum is another client for the same community, built for fast first loads the way [atmoBB](https://github.com/keithk/atmoBB) is.

The first community is mu.social (`did:plc:zsqhucgfr3vai5hzfatrto4m`).

The full design is in the spec, *atmo-board on Colibri: architecture and build spec*. The old HappyView prototype is on `main` before this rewrite. The clickable design mockup the interface is built from lives on its own branch, [`preview`](https://github.com/erlend-sh/atmo-board/tree/preview), with one commit per saved revision.

## How reading works

Colibri's AppView has no anonymous read path, so the server reads as a **reader account**: an ordinary member of the community. Each read goes to the reader's PDS with an `atproto-proxy` header naming Colibri's AppView, and the PDS adds the service auth. Answers are cached for 2 seconds and shared between everyone, so Colibri sees the same load whether one person or a thousand have a page open.

**What's public is what the reader can see, and what you list.** Give the reader a role (for example `public-reader`) and make exactly the channels you want public visible to it. Then list the same channels' keys in `PUBLIC_CHANNELS` (comma-separated; the key is the part after `/c/` in a channel's URL). A channel reaches guests only if both allow it, and its threads follow it. `*` trusts the reader's role alone, and `off` closes the forum to guests. As a further guard, anything Colibri marks private is never shown, even if the reader can see it. Use a dedicated account, never an admin's.

## How signing in and posting work

Members sign in with their atproto account (OAuth), asking for the same Colibri permission sets colibri.social's own client uses for accounts, communities and messaging. Signed in, every read is the member's own view, so they also see the member-only channels their roles allow, and they can post in a channel's chat, reply in a thread (optionally to one message) and start a thread.

A message is a `social.colibri.beta.message` record written into the channel's or thread's space: on the member's PDS with `com.atproto.space.createRecord`, or through Colibri's `polyfill.applyWrites` while their PDS doesn't host spaces yet (Colibri's `polyfill.getStatus` says which). A new thread is `thread.create` on the AppView, then its first message.

Sign-in needs `PUBLIC_URL`, `SESSION_SECRET` and `OAUTH_PRIVATE_KEY` in production. Without them the forum runs read-only. Sessions are kept as files under `DATA_DIR`, which should be a persistent volume.

Open pages refresh every 2 seconds while visible. See [docs/slow-realtime.md](docs/slow-realtime.md).

Why the forum is web-first and slow, next to Colibri's app-first and fast: [docs/web-first.md](docs/web-first.md).

## URLs

| Path | Page |
|---|---|
| `/` | Latest threads across the public channels |
| `/c/{channel}/{slug}` | A channel's threads |
| `/c/{channel}/{slug}/chat` | A channel's own messages |
| `/t/{thread}/{slug}` | A thread from the start |
| `/t/{thread}/{slug}/{message}` | A thread opened at one message |
| `/u/{handle}` | A profile |
| `/login` | Sign in with an atproto handle |

Keys are Colibri record keys. The slug is decoration: a wrong one redirects to the right one.

## Run it

Node 22 and pnpm 10.

```sh
pnpm install
cp .env.example .env   # fill in the reader account
pnpm dev
```

Without a reader account the site shows a setup notice. Setting up the reader:

1. Create an atproto account for it (on bsky.social or any PDS that supports spaces) and an app password.
2. Join the community with it (on colibri.social, or an admin invites it), and give it the role your public channels are visible to.
3. Set `READER_IDENTIFIER` (handle or DID) and `READER_APP_PASSWORD`.

`pnpm check` type-checks, `pnpm build` builds a Node server into `build/`, and `pnpm start` runs it. The `Dockerfile` builds the same thing as an image.

## Stack

SvelteKit 3 (Svelte 5, adapter-node), seeded from [atmo-kit](https://github.com/flo-bit/atmo-kit). The look comes from the Atmo Board design, in `src/lib/styles/design.css` and the components in `src/lib/components/`. Colibri reads are in `src/lib/server/` and the view types in `src/lib/colibri/`.

## Status

Live at https://atmo-board-production.up.railway.app, reading mu socials through readerbot.mu.social.

- **Read-only forum:** done and tested against the real community.
- **Sign in and post:** sign-in, the member's own view, chat messages, replies and new threads. Tested on the live site.
- **The Atmo Board design:** sidebar shell (My channels, from `MY_CHANNELS`, with every channel behind a switch and foldable categories), thread lists with avatar stacks, the chat row, the thread page's timeline rail, a phone drawer and dark mode.
- **Next:** reactions, starting a thread from a chat message, Colibri's event socket for members, and the community's own domain.

## Docs

- [docs/architecture.md](docs/architecture.md): how atmo-board builds on Colibri and the atmosphere, and the tech stack
- [docs/atmospheric-group.md](docs/atmospheric-group.md): coupling the Colibri Space with its Atmosphere Group: one member list, group content here, and a Discussion tab in atmo.garden
- [docs/all-threads.md](docs/all-threads.md): chat and threads as one model
- [docs/url-design.md](docs/url-design.md): keys, slugs and routes
- [docs/slow-realtime.md](docs/slow-realtime.md): live updates by polling a shared cache
- [docs/research-notes.md](docs/research-notes.md): Discord and Discourse, compared for an atproto design

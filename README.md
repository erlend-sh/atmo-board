# atmo-board

A web-first, anonymously readable forum for a [Colibri](https://colibri.social) community.

A community makes its space on colibri.social and self-hosts this app on its own domain, for example `forum.atmosphere.community`. Anyone can read the public channels and threads without an account; members sign in with their atproto account to post. Content stays in Colibri: the forum is another client for the same community, built for fast first loads the way [atmoBB](https://github.com/keithk/atmoBB) is.

The first community is mu socials (`did:plc:zsqhucgfr3vai5hzfatrto4m`), live at https://atmo-board-production.up.railway.app.

The full design is in the spec, [*atmo-board on Colibri: architecture and build spec*](https://claude.ai/artifact/UAb6Gvx8u66CTBqMbr72qC).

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

## Why it's built this way

- The forum is web-first and slow, next to Colibri's app-first and fast: anyone can read it without an account or an app, and it's built for answers that come hours later. See [docs/web-first.md](docs/web-first.md).
- It holds no content of its own. Colibri stores the community, members' repos store their messages, and the forum reads both, publicly through one reader account. See [docs/architecture.md](docs/architecture.md).
- A channel's chat and its threads are one discussion, not two systems side by side, because that's how Colibri models them. See [docs/all-threads.md](docs/all-threads.md).
- URLs put a lasting key first and a readable slug after it, so links survive renames and stay short. See [docs/url-design.md](docs/url-design.md).
- Open pages update within a couple of seconds by polling a shared cache, instead of holding a live connection for every reader. See [docs/slow-realtime.md](docs/slow-realtime.md).
- mu socials is both a Colibri Space and an Atmosphere Group, so the forum treats them as one community: one member list, the group's content shown here, and a Discussion tab in atmo.garden. See [docs/atmospheric-group.md](docs/atmospheric-group.md).
- The design draws on how Discord and Discourse work, compared for an atproto forum. See [docs/research-notes.md](docs/research-notes.md).

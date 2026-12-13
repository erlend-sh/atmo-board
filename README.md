# atmo-board

A web-first, anonymously readable forum for a [Colibri](https://colibri.social) community.

A community makes its space on colibri.social and self-hosts this app on its own domain, for example `forum.atmosphere.community`. Anyone can read the public channels and threads without an account; members sign in with their atproto account to post. Content stays in Colibri: the forum is another client for the same community, built for fast first loads the way [atmoBB](https://github.com/keithk/atmoBB) is.

The first community is mu socials (`did:plc:zsqhucgfr3vai5hzfatrto4m`), live at https://atmo-board-production.up.railway.app.

The full design is in the spec, *atmo-board on Colibri: architecture and build spec*. The old HappyView prototype is on `main` before this rewrite. The clickable design mockup the interface is built from lives on its own branch, [`preview`](https://github.com/erlend-sh/atmo-board/tree/preview), with one commit per saved revision.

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

## Docs

- [docs/architecture.md](docs/architecture.md): how atmo-board builds on Colibri and the atmosphere (reading, signing in and posting, URLs), and the tech stack
- [docs/web-first.md](docs/web-first.md): why the forum is web-first and slow, next to Colibri's app-first and fast
- [docs/atmospheric-group.md](docs/atmospheric-group.md): coupling the Colibri Space with its Atmosphere Group: one member list, group content here, and a Discussion tab in atmo.garden
- [docs/all-threads.md](docs/all-threads.md): chat and threads as one model
- [docs/url-design.md](docs/url-design.md): keys, slugs and routes
- [docs/slow-realtime.md](docs/slow-realtime.md): live updates by polling a shared cache
- [docs/research-notes.md](docs/research-notes.md): Discord and Discourse, compared for an atproto design

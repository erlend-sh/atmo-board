# colifori

A web-first, anonymously readable alternative client for [Colibri](https://colibri.social/docs/developers/) communities, which each community hosts on its own domain. The first community is mu socials (`did:plc:zsqhucgfr3vai5hzfatrto4m`), live at https://atmo-board-production.up.railway.app. The full design is in the spec, [*colifori on Colibri: architecture and build spec*](https://claude.ai/artifact/UAb6Gvx8u66CTBqMbr72qC).

## Features

- **The community lives on Colibri.** It creates its space on colibri.social as usual, and its members can keep using the colibri.social app.
- **The forum is a second front door.** The community self-hosts colifori on its own domain, for example forum.atmosphere.community, or team.mu.social for the [mu socials community](https://colibri.social/app/c/did:plc:zsqhucgfr3vai5hzfatrto4m/).
- **Anyone can read without an account.** Pages are server-rendered and fast on first load, as [atmoBB](https://github.com/keithk/atmoBB)'s are, so search engines and logged-out visitors see the forum.
- **Members sign in with their own atproto account** to post and reply, and reactions come next.
- **It is presented as a forum.** It uses the same channels, threads and messages that Colibri shows as chat, with titled threads, a thread list per channel, and the Colifori design.

## Architecture

The community's data stays on Colibri, and colifori is a server-rendered frontend on the community's own domain that reads through Colibri's AppView. colifori stores no forum content of its own.

```mermaid
%%{init: {"themeVariables": {"fontSize": "12px"}, "flowchart": {"nodeSpacing": 20, "rankSpacing": 40}}}%%
flowchart LR
  visitor["Anyone<br/>no account"] --> server
  member["Signed-in member<br/>atproto OAuth"] --> server
  subgraph host["Self-hosted, e.g. Railway"]
    server["colifori<br/>SvelteKit, 2 s cache"] --> reader["Reader account<br/>sees public channels"]
  end
  subgraph colibri["colibri.social"]
    appview["Colibri AppView"] --- spaces[("Spaces<br/>per channel and thread")]
  end
  reader -->|public reads, via its PDS| appview
  server -->|member reads and writes| appview
```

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

SvelteKit 3 (Svelte 5, adapter-node), seeded from [atmo-kit](https://github.com/flo-bit/atmo-kit). The look comes from the Colifori design, in `src/lib/styles/design.css` and the components in `src/lib/components/`. Colibri reads are in `src/lib/server/` and the view types in `src/lib/colibri/`.

## Why it's built this way

- The forum is web-first and slow, next to Colibri's app-first and fast: anyone can read it without an account or an app, and it's built for answers that come hours later. See [docs/web-first.md](docs/web-first.md).
- It holds no content of its own. Colibri stores the community, members' repos store their messages, and the forum reads both, publicly through one reader account. See [docs/architecture.md](docs/architecture.md).
- A channel's chat and its threads are one discussion, not two systems side by side, because that's how Colibri models them. See [docs/all-threads.md](docs/all-threads.md).
- URLs put a lasting key first and a readable slug after it, so links survive renames and stay short. See [docs/url-design.md](docs/url-design.md).
- What each part of the screen does and why it is there, with a highlighted screenshot of each: [docs/ui.md](docs/ui.md).
- Open pages update within a couple of seconds by polling a shared cache, instead of holding a live connection for every reader. See [docs/slow-realtime.md](docs/slow-realtime.md).
- mu socials is both a Colibri Space and an Atmosphere Group, so the forum treats them as one community: one member list, the group's content shown here, and a Discussion tab in atmo.garden. See [docs/atmospheric-group.md](docs/atmospheric-group.md). The alternative, Colibri running a Space on an Atmosphere Group so there's only one member list, is in [docs/atmospheric-group2.md](docs/atmospheric-group2.md). What Atmosphere Groups would need to add for that is in [docs/atmosphere-groups-next.md](docs/atmosphere-groups-next.md).
- Colibri was built for chat, so some forum features have nowhere to live yet (long posts, pins, tags, search). They're listed in one place, each with what would fix it. See [docs/colibri-forum.md](docs/colibri-forum.md).
- A Discourse forum could move in through Colibri's bridge API, without touching anyone's PDS; the walkthrough lists what to solve first. See [docs/discourse-import.md](docs/discourse-import.md).
- The design draws on how Discord and Discourse work, compared for an atproto forum. See [docs/research-notes.md](docs/research-notes.md).

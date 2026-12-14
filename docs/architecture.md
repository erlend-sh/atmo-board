# Architecture

atmo-board is a self-hosted web client for one [Colibri](https://colibri.social) community. It holds no content of its own. Colibri is the source of truth for channels, threads and messages. The atmosphere (atproto) provides identity, sign-in and the repos where members' messages live. atmo-board adds two things: pages that anyone can read without an account, and a forum-shaped UI for a community whose home app is a chat client.

This page explains how those layers fit together and which tools each one uses. For why the app is web-first and slow while Colibri is app-first and fast, see [web-first.md](web-first.md).

## The layers

```mermaid
flowchart LR
  browser["Browser<br/>(guest or member)"] -->|HTML, then __data.json every 2 s| app
  subgraph app["atmo-board (SvelteKit on Node, one per community)"]
    cache["2-second shared read cache"]
    reader["Reader client<br/>(app password)"]
    oauth["Member sessions<br/>(atproto OAuth)"]
  end
  reader -->|XRPC + atproto-proxy| rpds["Reader's PDS"]
  oauth -->|XRPC + atproto-proxy, DPoP| mpds["Member's PDS"]
  rpds -->|service auth| appview["Colibri AppView<br/>did:web:api.colibri.social"]
  mpds -->|service auth| appview
  mpds -.->|space records| spaces[("Colibri Spaces")]
  appview --- spaces
```

| Layer | What it owns | How atmo-board uses it |
|---|---|---|
| **atproto identity** | DIDs, handles, PDSes, OAuth | Members sign in with their own atproto account, and the reader account is an ordinary atproto account. |
| **Colibri Spaces** | The community's structure (profile, configuration, members, moderation) and one space per channel and thread | Read through Colibri's AppView. Members' messages are written into these spaces. |
| **Colibri AppView** | Indexing, permissions, the `social.colibri.beta.*` XRPC methods | Every read and every structural write (such as creating a thread) is a call to it, proxied through a PDS. |
| **atmo-board** | Nothing persistent except sign-in sessions | Renders pages server-side, caches reads, keeps sessions. |

## Building on Colibri

### What Colibri gives us

A Colibri community is a **Space** owned by the community's DID. Its configuration, member list and moderation state are spaces too. They are written by Colibri's AppView on the community's behalf. Each text channel and each thread is its own space:

```
at:space/{community}/social.colibri.beta.channel.text/{key}
at:space/{community}/social.colibri.beta.channel.thread/{key}
```

Messages are `social.colibri.beta.message` records written into a channel's or thread's space by their author. Roles and channel permissions live in the community's configuration, and the AppView enforces them. See [atmospheric-group.md](atmospheric-group.md) for how a Space compares with an Atmosphere Group, and how the two could be coupled.

### How forum concepts map to Colibri

atmo-board uses Colibri's lexicons as they are (`social.colibri.beta.*`) and adds nothing to the community's data. It never runs an AppView or an indexer of its own.

| Forum concept | Colibri record or view | Notes |
|---|---|---|
| Community | `community`, `communityView` | Name, description, picture, member count |
| Section in the sidebar | `category` | Groups channels, in `categoryOrder` |
| Channel | `channel`, `channel.text` space | Name up to 32 characters, description up to 256 |
| A channel's chat | Messages in the channel's own space | Shown as the channel's chat |
| Named thread | `thread`, its own space, `threadView` | Title (`name`) up to 128 characters, `locked`, `closedAt`, `lastActivityAt`, `messageCount`, `participants` |
| Post | `message`, `messageView` | Text up to 2,048 characters, facets, attachments, `parent` for replies |
| Reaction | `reaction` | Emoji on a message (not shown yet) |
| Member, staff | `member`, `role`, `memberView` | Roles carry permissions; staff are roles with moderation permissions |
| Moderation | `moderation`, `label` | Ban, kick, and `hidden` / `moved` labels |

A thread's opening post is its first message, or the `anchor` message it was started from. Colibri has no long posts (over 2,048 characters), pinned threads, trust levels, edit history, whispers or per-channel See / Reply / Create levels; its roles and `permissionOverrides` can express the last. Each could come later as a Colibri feature request, or as an `atmo-board` record in its own namespace.

### The methods we call

All of them are under `social.colibri.beta`, and all of them go to `did:web:api.colibri.social#colibri_appview` through a PDS, with an `atproto-proxy` header. The PDS mints the service-auth token, the same way colibri.social's own client works.

| Purpose | Methods |
|---|---|
| Community and sidebar | `community.getCommunity`, `community.listCategories`, `community.listChannels`, `channel.getChannel` |
| Threads | `thread.listThreads`, `thread.getThread`, `thread.create` |
| Messages | `channel.listMessages`, for channels and threads alike (with `reverse` and `around` for paging and permalinks) |
| People | `actor.getProfile` |
| Writing messages | `com.atproto.space.createRecord` on the member's PDS, or Colibri's `polyfill.applyWrites` while that PDS doesn't host spaces yet. `polyfill.getStatus` says which. |
| Notifications (the bell) | `actor.getPreferences` and `actor.putMutes`, plus `thread.follow` and `actor.mute` records, written the same way as messages |

The view types we rely on are in `src/lib/colibri/types.ts`. Space addressing and URL building are in `src/lib/colibri/space.ts`.

### Reading without an account: the reader

Colibri's AppView has no anonymous read path, so public pages are read as a **reader account**: a dedicated member of the community (for mu socials, `readerbot.mu.social`). The server logs in with an app password and makes every public read as that account (`src/lib/server/reader.ts`).

- **What's public is what the reader can see.** Give the reader a role (for example `public-reader`) that can see exactly the public channels. Use a dedicated account, never an admin's. Each read goes to the reader's PDS with an `atproto-proxy` header naming Colibri's AppView, and the PDS adds the service auth.
- **Two more guards.** A channel shows to guests only if it is also listed in `PUBLIC_CHANNELS` (channel keys, comma-separated; `*` allows every channel the reader can see, `off` hides everything). Threads follow their channel. And anything Colibri marks private is hidden from guests even if the reader can see it. A guest asking for an unlisted channel or one of its threads gets a 404.
- **One cache for everyone.** Reader answers are cached for `READ_CACHE_MS` (2 seconds) and shared by every visitor. Colibri sees the same load whether one person or a thousand have a page open.

The Colibri team has approved public mirrors of this kind.

### Members: their own view, their own writes

A signed-in member's reads go through their own PDS (`src/lib/server/member.ts`), so they see the member-only channels their roles allow. `forumFor(locals)` in `src/lib/server/forum.ts` picks the member's client or the reader's for each request, so the pages don't need to know which one they got.

Members sign in with their atproto account (OAuth), asking for the same Colibri permission sets colibri.social's own client uses for accounts, communities and messaging. Signed in, they can post in a channel's chat, reply in a thread (optionally to one message) and start a thread. Signing in and out are plain forms, so they work without JavaScript.

Writes always use the member's session. A message is a `social.colibri.beta.message` record written by its author into the channel's or thread's space: on the member's PDS with `com.atproto.space.createRecord`, or through Colibri's `polyfill.applyWrites` while their PDS doesn't host spaces yet (Colibri's `polyfill.getStatus` says which). A new thread is `thread.create` on the AppView, then its first message.

Sign-in needs `PUBLIC_URL`, `SESSION_SECRET` and `OAUTH_PRIVATE_KEY` in production. Without them the forum runs read-only. Sessions are kept as files under `DATA_DIR`, which should be a persistent volume.

The bell in a channel's, chat's or thread's top bar uses Colibri's own notification options, so a choice made here holds in the Colibri app too:

- **Threads** offer Following, Normal and Muted. Following writes a `thread.follow` record (key `self`) into the thread's space; Normal deletes it.
- **Channels** offer Normal and Muted. There is no per-channel "every message" level in Colibri.
- **Muting** writes an `actor.mute` record into the member's private preferences space (`at:space/{did}/social.colibri.beta.actor.preferences/self`, created on first use), then sends the whole mute list to the AppView with `actor.putMutes`. Unmuting deletes the record and sends the list again. Colibri's client does the same.
- A thread's state comes from `thread.getThread` (`viewer.following`, `viewer.muted`); a channel's from the mutes in `actor.getPreferences`.

### URLs

| Path | Page |
|---|---|
| `/` | Latest threads across the public channels |
| `/c/{channel}/{slug}` | A channel's threads |
| `/c/{channel}/{slug}/chat` | A channel's own messages |
| `/t/{thread}/{slug}` | A thread from the start |
| `/t/{thread}/{slug}/{message}` | A thread opened at one message |
| `/u/{handle}` | A profile |
| `/login` | Sign in with an atproto handle |
| `/logout` | Sign out (a form posts here) |
| `/sidebar` | The sidebar's "show all channels" switch (a form posts here) |
| `/articles` | Articles shared with the paired Atmosphere Group |
| `/links` | The Semble collection |
| `/docs`, `/docs/{page}` | The lichen.wiki wiki and one page of it |

Keys are Colibri record keys. The slug is decoration: a wrong one redirects to the right one. See [url-design.md](url-design.md).

### Headers and the index

A channel's header is its icon and name. A thread's header stacks its title over its channel's name, and a chat's stacks *chat* over the channel's name. On wide screens both start their text at the left edge of the posts' avatars, 20px left of a channel's name, and hovering either shows an icon after the title that copies the page's link. Page descriptions live in the strip's About, not the header. The index has two tabs: Latest (a hover menu of sorts: Latest, and Unread for a signed-in member) and Categories, every category and its channels in the space's order (`/?view=categories`).

### Context in the grey strip

On wide screens (1100px and up), the grey strip right of the card holds search, a thread's or chat's timeline, and a little context about the page in view (`src/lib/components/Side.svelte`, helpers in `src/lib/context.ts`). It is optional: nothing there is the only way to reach anything, and it hides on narrower screens. It uses data each page already loads, plus the wiki's page list on the index.

| Page | Context |
|---|---|
| Index | About the community (description, members, channels), and "New here?" links to the wiki's welcome pages |
| Channel | Its description, threads new and active this week, and, under Recent chats, whether its chat is active now. To do: the three most recent topics in the chat, picked out by a local model or vector search. A channel with five threads or fewer also shows who has been in its chat as the first row of its thread list, to help seed threads |
| Thread | The timeline (one segment per run of posts that read as one, so a person's successive posts share a segment unless a long gap or a reply splits them; about 3/5 down the screen at most, and short for short threads; dates and position show on hover from five posts), then the five people who posted most recently in grey, with post counts on hover, and how many more |
| Chat | The same as a thread, for the last week of messages |
| Docs | Recently edited pages, and the wiki on lichen.wiki |
| A doc | Its headings as an outline, and when it was last edited |
| Articles | Writers, with article counts, and where they're published |
| Links | About the collection with a link to add to it on Semble, who saved links, and the sites most linked to |

### Near-realtime without a socket

Open pages call `invalidateAll()` every 2 seconds while the tab is visible (`src/lib/components/Poller.svelte`). The server answers from the shared cache, so this costs Colibri at most one call per page per cache window. Colibri's event stream for members is noted but not built. See [slow-realtime.md](slow-realtime.md).

## Building on the atmosphere

- **Identity.** Members are atproto accounts, known by DID and shown by handle. `/u/{handle}` resolves the handle through Colibri's `actor.getProfile`. The sign-in library resolves a handle to its PDS and authorization server with `@atcute/identity-resolver`.
- **Sign-in.** Sign-in uses atproto OAuth as a confidential client, through `@svelte-atproto/oauth` (`src/lib/server/auth.ts`, `src/hooks.server.ts`). Signing in and out are plain forms with server actions (`src/routes/login`, `src/routes/logout`), so they work without JavaScript, and the member's tokens stay on the server. We ask for the same Colibri permission sets colibri.social's own client asks for (`permissionAccount`, `permissionCommunity`, `permissionMessaging`), minus voice, push and emoji. The client metadata and JWKS are served by the app itself.
- **Data stays in repos.** Members' messages are records in their own repos and spaces. atmo-board never copies them into a database of its own. Removing atmo-board leaves the community exactly as it was.
- **Sessions.** OAuth sessions and in-flight authorization state are stored as small JSON files under `DATA_DIR` (`src/lib/server/file-store.ts`). In production that is a persistent volume, so sign-ins survive redeploys.
- **Atmosphere Group, optional.** The forum can be paired with an Atmosphere Group (`org.atgrp`), set by `ATGRP_GROUP` (defaults to mu socials, `off` turns it off). A group is its own account on a group host, and each of its tabs is a space that members write records into from their own repos. The host indexes those records and lets any authenticated account list the spaces the group marks public, through `org.atgrp.internal.listSpaceRecords`. The reader account asks its PDS for a service-auth token for the group host and lists them (`src/lib/server/group.ts`). The first use is **Articles** (`/articles`): `garden.atmo.articleLink` records in the `garden.atmo.articles` space, each pointing at a `site.standard.document` that is read from its author's repo. Members-only spaces, such as events, need the reader to be a member of the group, or the tab to be public.
- **Links, optional.** The Links page (`/links`) shows a Semble collection, set by `SEMBLE_COLLECTION` (the collection's at:// URI; `off` hides it). Semble keeps each saved link as a `network.cosmik.card` in the saver's repo, tied to a collection by a `network.cosmik.collectionLink` in the same repo. An open collection takes links from anyone, so they are spread over many repos. Semble's public API (`network.cosmik.collection.getByAtUri` on api.semble.so) gathers them with each page's title, description and picture, and needs no account (`src/lib/server/links.ts`, cached for five minutes). Margin (margin.at) reads Semble's cards and collections too, so the same links show up there. For now the collection belongs to one person; once Atmosphere Groups hold links, it should become a space of the group.
- **Docs from a wiki, optional.** `/docs` indexes a [lichen.wiki](https://lichen.wiki) wiki, set by `LICHEN_WIKI` (the `at://` URI of its `wiki.lichen.wiki` record; defaults to mu socials' wiki, `off` hides it). Its pages are public `wiki.lichen.note` records in their authors' repos, with their latest text in `wiki.lichen.noteSnapshot`, read straight from the repos with no account (`src/lib/server/wiki.ts`). Pages open in the forum at `/docs/<slug>`, read-only: the markdown is rendered on the server with raw HTML escaped and links checked (`src/lib/server/markdown.ts`), and an Edit button opens the page on lichen.wiki, where it is edited.

## Tech stack

| Part | Choice | Notes |
|---|---|---|
| Framework | SvelteKit 3, Svelte 5 (runes), `adapter-node` | Server-rendered pages for fast first loads and link previews. Form actions handle posting. |
| Starter | [atmo-kit](https://github.com/flo-bit/atmo-kit) | The project was seeded from it: its SvelteKit and Tailwind setup and its `@atmo-dev/kit` dependency. The UI itself follows the Atmo Board design (see below), and no kit components are in use yet. |
| atproto | `@atcute` packages (`client`, `identity-resolver`, `lexicons`, `tid`) | Small, typed atproto building blocks. The app's own XRPC calls are plain `fetch` with an `atproto-proxy` header (`src/lib/server/xrpc.ts`), and `@atcute/tid` gives new messages sortable record keys. |
| Sign-in | `@svelte-atproto/oauth` (on `@atcute/oauth-node-client`) | Two small pnpm patches live in `patches/`. One raises the token-response size cap, because Colibri's expanded permission sets exceed 8 KB. The other logs why an OAuth callback failed. |
| Styling | Tailwind 4 plus `src/lib/styles/design.css` | The design tokens, prose and list styles are ported from the Atmo Board design. Components live in `src/lib/components/`. |
| Config | `src/env.ts` via SvelteKit's `defineEnvVars` | Variables include `COLIBRI_COMMUNITY`, `COLIBRI_APPVIEW`, `READER_*`, `PUBLIC_CHANNELS`, `MY_CHANNELS`, `READ_CACHE_MS`, `PUBLIC_URL`, `SESSION_SECRET`, `OAUTH_PRIVATE_KEY` and `DATA_DIR`. |
| Runtime | Node 22, pnpm 10, Docker | A two-stage `Dockerfile`. |
| Hosting | Railway | Railway deploys `main` on merge. A volume is mounted at `/data`. |

### Where things are

```
src/
  env.ts                 environment variables
  hooks.server.ts        sign-in handle, callback logging
  lib/
    colibri/             Colibri view types, space addresses, URLs
    server/
      reader.ts          the reader account's client and cache
      member.ts          a signed-in member's client and writes
      forum.ts           the pages' read API (sections, threads, messages, profiles)
      xrpc.ts            fetch helpers, errors, the shared cache
      auth.ts            OAuth setup and requested scopes
      file-store.ts      on-disk store for sessions and OAuth state
    components/          TopBar, ThreadList, Message, Composer, Avatar, Icon, Poller
    styles/design.css    the Atmo Board design tokens
  routes/
    +page                Latest (all public threads)
    c/[key]/[...rest]    a channel: its threads (with a chat row while it is young), or its chat
    t/[key]/[...rest]    a thread, with the timeline rail
    u/[actor]            a profile
    login                sign in with a handle
    logout               sign out (a form posts here)
    sidebar              the sidebar's show-all switch (a form posts here)
    articles, links, docs  the Atmosphere Group's articles, a Semble collection, a lichen.wiki wiki
```

## Design choices, briefly

- **One deployment per community.** The community is fixed by configuration, so a Colibri key alone rebuilds a full space address, and URLs stay short. See [url-design.md](url-design.md).
- **No database.** Everything shown is read from Colibri through the cache. The only things on disk are sign-in sessions.
- **Same permissions as Colibri.** atmo-board never decides who can see or post. The AppView does, using the reader's role for guests and the member's roles for members.
- **Forum on top of chat.** Colibri threads become forum topics, a channel's own messages become its chat, shown as a row above its threads while the channel has five threads or fewer, and Latest gathers threads across channels. See [all-threads.md](all-threads.md).
- **Colibri Space first, Atmosphere Group alongside.** Colibri Spaces are the source of truth today. The paired Atmosphere Group adds public content such as articles, and the aim is a tighter coupling with one shared member list. See [atmospheric-group.md](atmospheric-group.md).

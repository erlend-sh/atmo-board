# Web-first and slow

Colibri and atmo-board show the same community and the same messages, but they are built for different moments. Colibri is **app-first and fast**: a chat client for members who are in the room right now. atmo-board is **web-first and slow**: a forum on the open web for anyone, read whenever they get to it. This page explains why we draw the line there, and what it means for how the app is built.

## Why web-first and slow

### Two kinds of conversation

A community talks in two tempos.

- **Fast:** chat. It's present-tense, short, and carried by whoever is around. It works best in an app that is always open, with live updates, typing and unread counts. Colibri does this well, and we don't try to compete with it.
- **Slow:** threads. A question that deserves a considered answer, a proposal, a decision, a write-up. People reply hours or days later, from other time zones, after thinking about it. What's said should still make sense to someone who finds it a month later.

atmo-board is for the slow tempo. It still shows a channel's chat, but as one row above its threads, and it helps chat grow into threads rather than the other way round.

### Who it's for

Most of the people a community wants to reach aren't in its chat yet:

- **Newcomers** deciding whether to join, who should be able to read before they sign up.
- **Searchers** who arrive from a search engine or a shared link with one question.
- **Occasional members** who check in weekly and want to catch up, not scroll a backlog.
- **Members on the go**, on a slow phone, a borrowed computer or a bad connection.

All of them reach a community through a link in a browser. None of them should need an account, an app or a fast device to read.

### Why "slow" is a feature

Slowness lowers the cost of taking part. Nothing reorders while you read, nothing marks you as present, and there's no pressure to answer in the next minute. Threads collect the community's knowledge in one place where it stays findable, instead of scrolling away in chat. Being slow also keeps the app simple and cheap to host, which matters for something every community runs on its own domain.

### Why on top of Colibri, not instead of it

The community keeps one home. Members' messages live in their own repos and Colibri's spaces, and both apps read and write the same records with the same permissions. Someone can start in a forum thread and carry on in the Colibri app, or the other way round. atmo-board is the community's public, slow face; Colibri is its fast room. Neither has to be good at the other's job.

## What that looks like technically

### Pages are documents

- **Server-rendered HTML.** Every page arrives finished from the server (SvelteKit with `adapter-node`), so it loads fast and is readable with JavaScript off. JavaScript only adds things on top.
- **Forms that work without JavaScript.** Signing in and out, the sidebar's "show all channels" switch, posting a reply, a chat message or a new thread are all HTML forms backed by SvelteKit form actions. With JavaScript on, the same forms submit in place. Sidebar categories fold with plain `<details>` elements, and the sidebar's state lives in cookies, so the server draws it right on the first paint.
- **Lasting, readable URLs.** Channels, threads and single messages have short URLs built from Colibri record keys plus a readable slug, and a wrong slug redirects to the right one. See [url-design.md](url-design.md).
- **Made to be shared and found.** Every page has its own title, and a thread page also sets a description, an `og:title` and a canonical link, so search engines and link previews show the right thing.

### Reading needs no account

- **The reader account.** Colibri has no anonymous read path, so the server reads public channels as one dedicated member of the community. A channel is public only if that account's role can see it and it is listed in `PUBLIC_CHANNELS`.
- **One shared cache.** Every public read goes through a short cache shared by all visitors. Colibri sees the same load whether one person or a thousand have a page open.
- **Members get their own view.** Signing in (atproto OAuth) switches reads to the member's own session, so member-only channels appear. Writes always use the member's own session.

See [architecture.md](architecture.md) for the details of both.

### Live enough, without sockets

- **A short poll instead of a live connection.** An open, visible tab asks our server for fresh data every 2 seconds, and the server answers from the shared cache. New posts appear within a few seconds, and hidden tabs do nothing.
- **No presence or typing.** The public forum doesn't show who's online or typing. That belongs in the fast app.
- **Sockets later, for members only.** Colibri's event stream could make signed-in members' pages update sooner, with the poll as the fallback. See [slow-realtime.md](slow-realtime.md).

### Little to run

- **No database.** Content stays in members' repos and in Colibri. The server keeps only sign-in sessions on disk, so removing atmo-board leaves the community exactly as it was.
- **One small server per community.** It's a single Node process on the community's own domain, configured with environment variables.
- **Other slow content, read on the server.** Articles, docs and links come from other atmosphere apps (an Atmosphere Group, lichen.wiki, Semble). They are fetched and rendered on the server and cached for minutes rather than seconds, because they change slowly.

### What we leave to Colibri

Voice, push notifications, typing indicators, presence, emoji management and anything that needs an always-open connection stay in the Colibri app. When something needs to feel instant, it belongs there. When it needs to be readable, linkable and lasting, it belongs here.

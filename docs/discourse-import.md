# Importing a Discourse forum

This is a preparedness exercise, not a plan we've committed to. It walks through what importing a Discourse forum into atmo-board would take, using [discourse.atmosphere.community](https://discourse.atmosphere.community) as the example. It also lists the problems we'd hit, so we can deal with them before anyone runs an import. Gaps that Colibri itself would need to close go into [colibri-forum.md](colibri-forum.md).

## The short version

An import is feasible without touching anyone's PDS. Colibri has a **bridge** API for writing other services' content into a community. The community's own repo holds each record, and the record is attributed to the person who wrote it on the other service. An importer is a bridge whose other service is Discourse.

The hard parts aren't in the transfer. They're in what Colibri's message model can't hold yet:

- **Long posts.** About one post in six is over Colibri's 2,048-character limit.
- **Identity.** Imported authors are bridged names, not their atproto accounts, even though every author on this forum has one.
- **Old links.** Every old Discourse URL has to keep working.

## The example forum

Figures are from the forum's public JSON API on 14 December 2026.

| | Count |
|---|---|
| Topics | 963 |
| Posts | 6,897 |
| Users | 778 |
| Likes | 9,041 |
| Categories | 13 top-level, 16 subcategories, one level deep |
| Tags | 31 in use; 75 of the latest 180 topics are tagged |

From a sample of the latest 400 posts:

- **Long posts.** 66 posts (16.5%) are over 2,048 characters, 17 are over 4,096, and the longest is 21,804.
- **Formatting.** 58 posts quote another post, 15 have images, 16 have code, 22 have a bare link that Discourse shows as an embedded preview (a onebox), and 2 have tables.
- **Mentions.** 104 posts mention someone.
- **Threading.** 163 posts reply to a specific earlier post.
- **Edits and reactions.** 33 posts have been edited, and 223 have emoji reactions.
- **Topics.** Titles are at most 97 characters, and no topic is over 76 posts.

**Everyone already has an atproto account.** The forum signs people in with atproto through OIDC, and usernames are handles (`bmann.ca`, `erlend.sh`, `bnewbold.net`). So every Discourse author maps to a DID, which is unusual and worth using.

## How the import would work

Colibri's bridge lexicons (`social.colibri.beta.bridge.*`) were built for chat bridges such as Discord. They fit a one-off Discourse import almost exactly:

1. **Register the importer as a bridge.** An admin installs the importer's DID with `bridge.install`, or pairs it with `bridge.createPairing`. The importer needs its own atproto identity, which signs its service auth. The community's `bridge.registration` record lists it, so every member can see that it's connected.
2. **Link each channel to a Discourse category.** Each `link` pairs a Colibri channel with a remote room, which for us is a Discourse category ID. An admin requests a history import on the link (`backfill`, optionally with a `since` date).
3. **Create the threads.** For each topic, `bridge.createThread` takes the title, the original author as a `remoteAuthor`, the original `createdAt`, and `remoteThread` set to the Discourse topic ID.
4. **Import the posts.** `bridge.importMessages` writes up to 25 messages per call, oldest first. Each message keeps its original `createdAt` and its Discourse post ID as `remoteMessage`. Imported messages send no notifications. A post that replies to an earlier post sets `parentUri` to the earlier post's message.
5. **Upload the files.** `bridge.uploadBlob` puts images and avatars in the community's repo, so attachments and each `remoteAuthor`'s avatar can reference them.
6. **Add the likes.** `bridge.addReaction` adds them, attributed to whoever liked the post.
7. **Report progress.** `bridge.reportBackfill` lets admins follow the import in Colibri.

The community writes every record, and each one carries a `bridged` attribution: the platform, the author's Discourse ID and name, and their avatar. Nobody's PDS is involved, and it doesn't matter whether their PDS supports spaces.

The whole forum is about 7,000 messages, so roughly 280 `importMessages` calls, plus one call per thread and one per like. The calls are rate limited. The importer should be resumable, keyed on `remoteMessage`, and should expect to run for hours rather than minutes.

### Where the data comes from

There are two possible sources.

- **The admin backup.** This is a Postgres dump plus the uploads, and it's complete: raw Markdown, edit history, private categories, whispers, user emails and all uploads. It needs an admin of the forum, and it holds personal data we shouldn't keep after the import.
- **The public JSON API.** Discourse serves `/t/{id}.json` with `include_raw`, `/posts/{id}.json` and `/raw/{topic}` to anonymous visitors. That's enough for public categories, and it's what the figures above came from. It misses private categories, deleted and hidden posts, and edit history. It is also rate limited.

For a public forum, the API is the better start. It needs no admin access, takes in only what is already public, and can run again incrementally. The backup is for private categories, if they come along at all.

## Mapping Discourse to Colibri

| Discourse | Colibri | Notes |
|---|---|---|
| Top-level category | `category` | Names fit Colibri's 32-character limit; the longest here is 32 ("Atmosphere Community Cooperative") |
| Subcategory | `channel` in that category | Colibri is one level deep too, so the shape matches |
| Topics posted directly in a parent category | A channel named after the parent, first in its category | Lexicon Community has 67 topics of its own beside 5 subcategories |
| Topic | `thread`, opened from scratch (no `anchor`) | Titles fit in 128 characters |
| Post | `message` in the thread's space | See the problems below for posts over 2,048 characters |
| Reply to a specific post | `parentUri` | Works once the parent's record key is known, which the import results return |
| Like | `reaction` with ❤️, attributed to the liker | |
| Emoji reaction | `reaction` | Discourse's reaction plugin names map to Unicode emoji; custom ones don't |
| Pinned topic | Nothing | 3 of the latest 180 topics are pinned |
| Closed or archived topic | `thread.closedAt`, `thread.locked` | |
| Tag | Nothing | See the problems below |
| Private category | `visibleToRoles` on the category or channel | Only from the admin backup |
| Whisper, edit history, deleted post | Nothing | Left out |
| User | `remoteAuthor` (ID, name, avatar) | Not the person's atproto account; see the problems below |
| Trust level, badge | Nothing | Left out |

### Formatting

Discourse posts are Markdown with BBCode extras. Colibri messages are plain text with byte-range facets, so the importer converts each post's raw Markdown to text plus facets.

| Discourse | Colibri facet | Loss |
|---|---|---|
| Bold, italic, strikethrough, inline code | `bold`, `italic`, `strikethrough`, `code` | None |
| Fenced code | `codeblock` with `lang` | None |
| Headings, lists | `heading`, `list` | None |
| Block quote | `quote` | None |
| `[quote="user, post:3, topic:12"]` | `quote`, followed by a `link` to the quoted message | The quote no longer opens the original in place |
| `[details]` | `spoiler` | Close enough |
| Link, onebox | `link`; Colibri fetches its own previews | None |
| `@handle` | `mention` with the handle's DID | None, since every username here is a handle |
| Image in the text | An `attachment` on the message | The image moves from its place in the text to the end |
| Table | `codeblock` | Shown as plain text |
| Poll | Nothing | None here |
| Raw HTML | Stripped to text | Rare (8 in 400) |

## Problems to solve before an import

### 1. Long posts

One post in six won't fit in a message. The options are, in order of preference:

1. **Colibri raises the limit**, or adds a long-text field for messages in threads. This is the real fix, and it's already on our list for native forum posts.
2. **Split into consecutive messages** from the same author at the same time, each marked "(continued)". This needs no changes anywhere, but a long post reads as several, and replying to one part is odd.
3. **Upload the full text as a Markdown attachment** and post the first ~1,900 characters with a "read the rest" link. This keeps one message per post, but the full text isn't searchable or styled.

For a first run, option 2 is the safe fallback, and it can be undone if the limit is raised later.

### 2. Identity

Every imported post is attributed to a bridged author: a name and avatar the community wrote, not the person's DID. On this forum every author *has* a DID, so the import would show `bmann.ca`'s posts as a bridged "bmann.ca" that isn't linked to the real account. When that person later posts in Colibri, their old and new posts are two different people as far as Colibri can tell.

There are two ways to fix it:

- **On the Colibri side**, a bridged author could carry an atproto DID that the person can confirm (a claim). That's a feature request in [colibri-forum.md](colibri-forum.md).
- **On our side**, atmo-board could show a bridged author whose remote ID is a handle as that handle's profile. That fixes display only, it can be done without asking anyone, and Colibri's own client won't do the same.

Writing each post into its author's own repo would make the posts truly theirs. That needs each author's consent and a session, so it's a later, opt-in "claim my posts" step, not part of an import.

### 3. Old links

Discourse URLs are `/t/{slug}/{topic-id}` and `/t/{slug}/{topic-id}/{post-number}`, and the forum has years of them in other places. After an import they must keep working.

- atmo-board needs a redirect from each topic ID and post number to the new thread key and message key.
- The importer gets each new record key back from `importMessages`, so it can write a mapping file as it goes. atmo-board can serve redirects from that file.
- Colibri stores `remoteMessage` on each record, so the mapping could be rebuilt from Colibri if a lookup by remote ID existed. That would be another request.

This is the one place atmo-board would hold data of its own: a static file of old URL to new URL. It's not forum content, so it doesn't break the rule that the forum stores no content.

### 4. Tags

Tags group topics across categories, and 40% of recent topics have one. Colibri has nothing like them. Until it does, the importer can keep them as a line of text at the end of the first message (`Tags: lexicon, pds`), so they aren't lost and can be turned into real tags later.

### 5. Pinned topics and category descriptions

Pins are few and can be set again by hand, once something can hold them. Category descriptions longer than Colibri's 256-character channel description get cut. The full text can go in a first, pinned-by-convention thread called "About this channel".

### 6. Dates and activity

`createdAt` keeps each post's date. A thread's `lastActivityAt` comes from its newest message, so imported threads sort by their real last activity, not by import time. We should check this on a test import, because a thread list sorted by import time would bury the forum's history.

### 7. Volume and time

At 25 messages per call and an unknown rate limit, the import takes hours. It should run as a background job, resumable on `remoteMessage`, one category at a time, and the importer should report progress with `reportBackfill`.

### 8. Live afterwards

If Discourse stays open during the move, new posts keep arriving. The same bridge can relay them live with `postMessage` and `createThread`, which is exactly what bridges are for, until Discourse is switched to read-only.

## A dry run we could do now

Here's a dry run that needs nothing from Colibri:

1. Read one public category through the JSON API.
2. Convert each post to text and facets, and log every loss: post length, tables, images and quotes.
3. Write the result to a file instead of calling Colibri.

That turns the samples above into exact counts for the whole forum, and it tests the Markdown conversion. The next step is a real import of one small category, such as Discourse Forum Meta, into a test community.

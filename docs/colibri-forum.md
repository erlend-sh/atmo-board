# Colibri as a forum backend

atmo-board shows a [Colibri](https://colibri.social) community as a web forum. Colibri was built as a chat app, and most of it fits a forum well: titled threads in their own spaces, a channel's chat beside its threads, roles, moderation, and a bridge API. This doc collects what doesn't fit yet, in one place. Before this, these notes were spread over the build spec and the other docs. Each limit says what we do about it today and what would fix it.

Checked against `@colibri-social/lexicons` 2.52.0 on 14 December 2026. The lexicons are `beta`, so they may change.

## Reading

- **No anonymous read path.** Every channel and thread query needs service auth from a member. atmo-board reads public pages as one reader account, whose role decides what guests can see, and `PUBLIC_CHANNELS` is a second lock ([web-first.md](web-first.md), [architecture.md](architecture.md)). *Would fix it:* a public read mode for spaces a community marks public.
- **No search.** Colibri has no message or thread search, so the forum's search box is a placeholder. *Would fix it:* a search method on the AppView. An index of our own would break the rule that atmo-board stores no content.
- **One thread order.** `thread.listThreads` sorts by latest activity and filters by `all`, `unread` or `following`. Discourse's Top, New, and Hot lists, and sorting by replies or views, have nothing to come from. *Would fix it:* sort options on `listThreads`.
- **No view counts.** Colibri doesn't count reads, so threads show replies and participants but not views.
- **No post numbers.** Messages have no position in their thread, so a link to a post uses the message's record key (`/t/{key}/{slug}/{message}`), not `/7` ([url-design.md](url-design.md)).

## Posts

- **2,048 characters per message.** This is the biggest gap for a forum. Long-form posts, guides and proposals don't fit, and about one Discourse post in six is longer ([discourse-import.md](discourse-import.md)). Today the composer shows the limit. *Would fix it:* a higher limit for messages in threads, or a separate long-text field.
- **No inline images.** Images are attachments at the end of a message (up to 10), not placed in the text. Fine for chat, but awkward for a guide with screenshots between paragraphs.
- **No tables.** Rich text covers bold, italic, code, code blocks, headings, lists, quotes, spoilers, mentions and links, but not tables.
- **No edit history.** A message has `updatedAt` but no earlier versions, so an edited post can't show what changed.
- **No whispers or staff-only replies.** A thread's visibility is set for the whole thread (`visibleToRoles`, `visibleToMembers`), not per message.
- **No quote-with-source.** A `quote` facet styles text as a quote, but doesn't say which message it came from. `forward` carries a source, but it is a whole forwarded message, not a quote inside a reply.

## Threads and channels

- **No pinned threads.** Nothing in a channel or thread record marks a thread as pinned or as a channel's "about" thread.
- **No tags.** Threads belong to exactly one channel and nothing else. Discourse's tags, which group topics across categories, have no counterpart.
- **No accepted answer.** A thread can't mark one reply as the solution, which help and Q&A categories rely on.
- **Short names and descriptions.** Channel and category names are at most 32 characters, channel descriptions at most 256, and thread titles at most 128. These are fine for most forums, but a category's full description doesn't fit.
- **One level of nesting.** Categories hold channels, and channels hold threads. Discourse's subcategories map onto channels, so this fits, but a category can't also hold threads of its own.

## Members and permissions

- **No trust levels.** Discourse's automatic promotion, based on how long and how well someone has taken part, has no counterpart. Colibri's roles are given by hand.
- **No per-channel See / Reply / Create levels.** Colibri expresses these with roles and `permissionOverrides`, which can do the same thing, but it's more work to set up.
- **No group link.** A Colibri Space has no field naming its Atmosphere Group, so atmo-board's `ATGRP_GROUP` setting is the Colibri side of that link ([atmospheric-group.md](atmospheric-group.md)).

## Bridged and imported content

The bridge API (`social.colibri.beta.bridge.*`) is what makes a Discourse import possible. The community writes each record and attributes it to a person on another service ([discourse-import.md](discourse-import.md)). The import plan found these gaps:

- **A bridged author can't be linked to their atproto account.** A `remoteAuthor` is an opaque ID, a name and an avatar. When the other service is itself signed in with atproto, as on discourse.atmosphere.community, the person's imported posts and their own Colibri posts look like two different people. *Would fix it:* an optional DID on a bridged author that the person can confirm, so clients can show one person, and later move the posts into their own repo.
- **No lookup by remote ID.** Each bridged record stores its `remoteMessage`, but there's no method to find a record by it. Redirects from old Discourse URLs therefore need a mapping file kept by the importer. *Would fix it:* a lookup method on the bridge API.
- **The 2,048-character limit applies to imports too.** An importer has to split long posts or move their full text into an attachment.

## Live updates

- **Members can subscribe, guests can't.** `sync.subscribeEvents` needs a member's session. atmo-board polls a shared cache every 2 seconds for everyone, and has not yet wired up the socket for members ([slow-realtime.md](slow-realtime.md)).

## What's on our side, not Colibri's

Some forum features are ours to build and need nothing new from Colibri:

- Reactions, since Colibri already has `reaction` records.
- Unread markers, from `channel.listUnreadStatus` and `putReadCursors`.
- Moving messages and threads, with `thread.moveMessages` and `thread.repoint`.
- Showing a bridged author whose remote ID is an atproto handle as that handle's profile.

## How to use this list

When a limit gets in the way, the order of preference is:

1. Ask Colibri, since they've been receptive and the lexicons are still beta.
2. Work around it in the UI without storing content, as the reader account and the composer's character count do.
3. Only as a last resort, add an `atmo-board` record in its own namespace.

When something here is fixed, delete its entry instead of marking it done.

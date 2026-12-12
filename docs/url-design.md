# URL design

atmo-board follows Discourse's URL design, with one change: the identity of a page is a key that comes first, and the slug after it is only decoration.

This combines items 2 and 6 of `atmo-board-requirements.md` in the project notes. Discourse's own scheme is kept as a reference at the end.

## Why not atmoBB's URLs

[atmoBB's URLs are brittle](https://atmobb.app/t/atmobb-discussion/url-structure/did:plc:6cbrxnrfmwpb7rhjkihqezzh/3mvj3z46huj2c#post-3mxbfplkkuh2v). A thread URL there looks like

```
/t/atmobb-discussion/url-structure/did:plc:6cbrxnrfmwpb7rhjkihqezzh/3mvj3z46huj2c
```

It spells out the board, the slug, the author's DID and the record key. That makes links long and hard to read, and every part is something that can change or that a reader doesn't need. Discourse's URLs (`/t/{slug}/{id}`, `/c/{slug}/{id}`) are short and readable, and they keep working after a rename because the ID, not the slug, identifies the page.

## Keys

The key is the last part of the Colibri space's address. A channel lives at `at:space/{community}/social.colibri.beta.channel.text/{key}` and a thread at `at:space/{community}/social.colibri.beta.channel.thread/{key}`, so the key is a short TID such as `3n4fo3fvtne2f`. A message's key is its record key.

- **Stable.** Colibri assigns the key when the channel or thread is created, and renames don't change it.
- **No lookups.** The community is fixed per site, so the key alone rebuilds the full space address.
- **The same keys as Colibri,** so a link can be mapped to and from colibri.social's own URLs.

An earlier prototype hashed at-uris into 10-character keys and numbered posts. Colibri's own keys make both unnecessary.

## Routes

**Decided (Erlend, 2026-10-23): key first, slug after.** That is the reverse of Discourse, so chat links read `…/general/chat`.

| URL | Page |
|---|---|
| `/` | Latest threads across the channels the viewer can read |
| `/c/{key}/{slug}` | A channel's threads, with its chat row at the top |
| `/c/{key}/{slug}/chat` | The channel's own messages. `#{message}` jumps to one |
| `/t/{key}/{slug}` | A thread from the start |
| `/t/{key}/{slug}/{message}` | A thread opened around one message, which is highlighted |
| `/u/{handle or DID}` | A member's profile |
| `/login` | Sign in with an atproto handle |

How they behave:

- **The slug is decorative.** A missing, wrong or stale slug gets a 301 to the canonical URL, so links keep working after a rename.
- **Older pages** use `?cursor=`, Colibri's own pagination cursor.

**Not built yet:** short message permalinks (Discourse's `/p/{id}`) that survive a message being moved, and `/t/{key}/{slug}/last`.

## Reference: Discourse's URL scheme

The scheme atmo-board started from.

| Resource | URL | Notes |
|---|---|---|
| Topic | `/t/{slug}/{id}` | `id` is the identity, and the slug is decorative. A wrong or stale slug redirects with a 301 to the canonical one, and `/t/{id}` works on its own. |
| Post in topic | `/t/{slug}/{id}/{post_number}` | `post_number` is the 1-based position in the topic. The page opens scrolled to that post. |
| Last post | `/t/{slug}/{id}/last` | |
| Short post link | `/p/{post_id}` | Redirects to the topic and post number, so it survives a post being moved. |
| Category | `/c/{parent-slug}/{slug}/{id}` | Slugs are decorative here too, and the ID alone resolves. |
| Category filters | `/c/{slug}/{id}/l/{latest\|new\|unread\|top}` | `/c/.../none` means "no subcategory". |
| Global lists | `/latest`, `/new`, `/unread`, `/top?period=weekly`, `/categories` | |
| Tag | `/tag/{tag}`, `/tags/c/{cat-slug}/{id}/{tag}` | |
| User | `/u/{username}`, `/u/{username}/activity`, `/u/{username}/summary` | |
| Group | `/g/{name}` | |
| Search | `/search?q=` | |
| JSON | Add `.json` to any of the above | The same URL serves the API. |

Discourse's principles, and how atmo-board follows each one:

- **Each URL has one stable key.** In Discourse it's a number handed out by the server. In atmo-board it's the Colibri space's record key, which Colibri assigns once and never changes.
- **The human-readable parts are decorative and get redirected.** The same in atmo-board, except that the key comes before the slug.
- **A post is addressed by its position in the thread.** Not adopted. Colibri messages have no position number, so a message is addressed by its own record key: `/t/{key}/{slug}/{message}`.
- **Every resource has a short permalink.** Not yet. A message link is its thread URL plus its key, or the chat URL with `#{key}`.
- **The web URL and the API URL are the same.** Not adopted. The API is Colibri's XRPC (`social.colibri.beta.*`), served by Colibri's AppView, and atmo-board only serves web pages.

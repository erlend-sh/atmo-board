# Colibri Spaces, and Atmospheric Groups later

atmo-board is a client for a **Colibri Space**. We want Atmospheric Groups (the opensocial.group proposal) in the long run. Colibri doesn't use them yet: it brings its own group scaffolding, Colibri Spaces, so that is what atmo-board builds on today. Linking a Colibri Space to an Atmospheric Group should be possible later, purely optional and additive, without changing anything below. That design is not settled, and this page only sketches it.

Sources: Colibri's developer docs (*Architecture: Colibri Spaces*, *ATproto Spaces*, *Hosting*), read 2026-12-12 from `colibri-social/colibri.social`, and the `social.colibri.beta.*` lexicons in the same repository.

## How a Colibri Space works

A Colibri Space (called a **community** in the lexicons, `social.colibri.beta.community.*`) is an atproto identity with its own DID. It owns a set of gated atproto spaces. Our first one is mu socials, `did:plc:zsqhucgfr3vai5hzfatrto4m`, managed by `did:web:api.colibri.social`.

| atproto space | Holds | Who can read |
|---|---|---|
| `community.profile` (`self`) | The community record: name, description, picture, banner, `managingApp` | Anyone |
| `community.configuration` (`self`) | Settings, categories, bridges, labels | Members |
| `community.members` (`self`) | Member and role records | Members |
| `community.moderation` (`self`) | The moderation log | Holders of `moderation.viewLog` |
| `channel.text` (one per channel) | The channel record, messages, reactions, labels | Per channel |
| `channel.thread` (one per thread) | The thread record, follows, messages, reactions, labels | Per thread |
| `channel.voice` (one per channel) | The channel record and its chat | Per channel |

**Who writes what.** Colibri's AppView holds the Space's credentials and writes the Space's structure on its behalf: the community, its settings, categories, roles, members, channels, threads and the moderation log. Members write their own messages, reactions, labels and thread follows into their own repositories, inside the channel's or thread's space. A member whose PDS can't host spaces yet gets them hosted by the AppView (the spaces polyfill).

**Membership.** Joining is an AppView procedure, `community.join`, not a record the member writes. The AppView writes a `member` record keyed by the member's DID, with their roles. New members get every role marked `default`.

**Permissions.** Roles carry permissions and per-channel overrides. Categories, channels and threads can be limited with `visibleToRoles` and `visibleToMembers`, and the AppView decides who may read each channel's space.

## What atmo-board does with it

- **Reading.** No channel space is publicly readable, so the server reads as a **reader account**: an ordinary member (readerbot.mu.social for mu socials) whose roles decide what is public. As a second guard, anonymous pages never show anything Colibri marks `private`. Signed-in members read with their own session and see what their roles allow.
- **Writing.** Members sign in with atproto OAuth and write `social.colibri.beta.message` records to their own PDS (or through the polyfill), exactly as colibri.social does. Threads are created with the AppView's `thread.create`.
- **Nothing of ours is stored.** atmo-board has no records, lexicons or database of its own. Everything is in Colibri, so any Colibri client shows the same community.

The README and `src/lib/server/` have the details.

## A possible public read path

Colibri's member-list policy (`com.atproto.memberspace.policy`) has a `publicRead` flag. Colibri's channels use the managed-space policy instead, where the AppView decides. If Colibri ever lets a channel be marked publicly readable, atmo-board could read it without a reader account. Until then, the reader account is the way.

## Linking to an Atmospheric Group later

An Atmospheric Group is also a DID with a set of permissioned spaces, run by a group host, with roles, two-sided membership (`membership` plus `acceptance`) and per-space access. That is close to a Colibri Space in shape, which is why a link should be possible without either side giving anything up.

The link has to be **optional and additive**: a Colibri Space with no group works exactly as it does now, and nothing in atmo-board's read or write path depends on one. Some directions worth exploring, none decided:

1. **The same DID as both.** A Space's DID could also publish the group's public records (profile, rules, declaration) next to its Colibri `community` record, so group-aware apps can discover it. Colibri would ignore records it doesn't know.
2. **A pointer between two DIDs.** A group could name the Colibri Space as one of its modality spaces, or the Space could name its group. Each keeps its own members and roles, and apps follow the link.
3. **Membership bridged one way.** A small service could watch a group's memberships and mirror them into the Colibri Space through `community.join` and role assignment, so joining the group also lets you into its Colibri channels.

Questions to answer before choosing:

- Which side is the source of truth for members and roles, if both exist?
- Can Colibri's roles and per-channel overrides be expressed as group roles and space access, or only roughly? Group roles are flat with no denies; Colibri has overrides.
- Would Colibri adopt the group lexicons itself? A link that Colibri understands is better than one only atmo-board reads.
- Both specs are drafts (atproto permissioned spaces, opensocial.group and Colibri's `beta` lexicons), so any link should be easy to drop.

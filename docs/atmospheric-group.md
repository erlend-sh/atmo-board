# Colibri Spaces and Atmosphere Groups

mu socials exists twice today:

- as a **Colibri Space**, where its channels and threads live (`did:plc:zsqhucgfr3vai5hzfatrto4m`, managed by `did:web:api.colibri.social`)
- as an **Atmosphere Group** on atmo.garden, where its posts, events and articles live (`did:plc:f7wkcbuhvjld7tb4w2zbdr2y`, `mu-socials.atmo.garden`, hosted by `gh1.host.atmo.garden`)

We want to couple these two constructs, the Colibri Space and the Atmosphere Group, so that one group gets things neither gives it alone. The coupling rests on one shared member list. On top of it, it enables cases like the ones under [Cases](#cases):

- **One member list.** Joining either one joins the other, and the two are kept in sync. Everything else depends on this.
- **Group content in Colibri.** The group's articles, events and posts show up in Colibri's interface, or for a start in colifori's. Members see what only members may see.
- **Colibri in the group.** atmo.garden gets a **Discussion** tab built on Colibri's lexicons, next to Posts, Events and Articles.

Nothing here is built yet, except the public Articles page (the first row of the plan at the end). The aim is to map the solution space. [atmospheric-group2.md](atmospheric-group2.md) explores the alternative: Colibri supports Atmosphere Groups as a container type, so there is only one member list to begin with.

Sources, read 2026-12-12:

- Atmosphere Groups: [atmospheregroups.org](https://atmospheregroups.org/) and its [spec](https://atmospheregroups.org/spec/), and the reference group host's API docs (`bluesky-social/group-host`, `docs/reference/api.md`).
- Colibri's developer docs (*Colibri Spaces*, *ATproto Spaces*, *Hosting*, *Federation*) in `colibri-social/colibri.social`.
- Probes of the live mu socials group with colifori's reader account.

## Why this can be tight, not just a link

The two systems differ in vocabulary, but underneath they use the same protocol pieces:

| | Colibri Space | Atmosphere Group |
|---|---|---|
| The group is | an atproto account with its own DID | an atproto account with its own DID |
| Content lives in | atproto permissioned spaces (`com.atproto.space`) under that DID | atproto permissioned spaces under that DID |
| Members write | records in their own repos, inside the group's spaces | records in their own repos, inside the group's spaces |
| Who may read a space | `com.atproto.managedspace.policy`: the PDS asks the Colibri AppView (`managedspace.checkAccess`) | `org.atgrp.policy` (published as `com.atproto.space.policy`): per-role read and write, `publicRead`, `unlisted`. The host also accepts atproto's `memberspace` and `managedspace` policies |
| Roster | `social.colibri.beta.member` records, written by the AppView | `org.atgrp.membership` written by the group, plus `org.atgrp.confirmation` written by the member |
| Roles | roles with permissions and per-channel overrides (denies possible) | flat roles, the union of grants, no denies |
| Who writes the structure | the Colibri AppView, holding the Space's credentials or an OAuth sign-in as it | the group host, and apps signed in *as the group* through the host's own OAuth |

Two facts make a real coupling possible. Neither was true of the older Atmospheric Groups proposal this page used to describe:

1. **Colibri can run a Space on an account it doesn't own.** `community.authorizeHost` (OAuth) or `community.adopt` (password) turns an existing account on another PDS into a Space, as long as that PDS implements the `com.atproto.space` policy methods. The AppView then creates the Space's spaces there with managed-space policies naming itself.
2. **The group host is such a PDS, and lets apps sign in as the group.** It is each group's OAuth server. Its `createSpace` takes a `com.atproto.managedspace.policy` whose managing app is a `did#service`. It can also take in an existing account (`importAccount`, `importAccountSpace`) and turn it into a group, with its spaces.

So one DID could be both a Colibri Space and an Atmosphere Group. Colibri's channels would be managed spaces answered by the Colibri AppView. The group's tabs would be `org.atgrp.policy` spaces answered by the group host. And the profile, roster and roles would live side by side in one account.

## The identity question: one DID or two

Everything else depends on this choice.

### A. Two DIDs, linked (where we are)

The Space and the group stay separate accounts. Each one names the other, and apps follow the link.

- **Cheapest.** It needs no change on either side.
- **Membership is separate.** Joining one doesn't join the other.
- **The link must be readable by anyone.** That means a record in each account's public repo. The group side is easy: the group's admins can write records to its repo, the way atmo.garden writes `garden.atmo.tabs`. The Colibri side is harder: the Space's repo is written by the Colibri AppView, and it has no field for a group. Until Colibri adds one, colifori's configuration (`ATGRP_GROUP`) is the Colibri-side half of the link.

### B. One DID: the group adopted as a Colibri Space

A group admin runs Colibri's `authorizeHost` with intent `adopt` against `mu-socials.atmo.garden`. They approve Colibri on the group host's sign-in page, and Colibri creates its four spaces (profile, configuration, members, moderation) in the group's account.

- **Tightest for new groups.** The group's own DID and handle are the Space, so discovery is solved both ways.
- **Colibri needs a role in the group.** An app signed in as a group gets only what the approving member's roles allow. It needs `space.create` and write access in the spaces it makes. A dedicated `colibri` role would hold exactly that.
- **The existing Colibri Space doesn't come along.** Messages live in members' repos under the *old* Space DID's spaces, so channel history stays where it is. This choice suits a fresh start.
- **Unverified.** It is untested whether the group host's managed-space support covers everything Colibri's adoption does (delegation tokens, `checkAccess` callbacks, writer-set notices). It is the first thing to try with a throwaway group.

### C. One DID: the Colibri Space moved onto the group host

The other direction. Colibri's `community.handOverHost` hands the Space's account to an admin. The group host's `importAccount` / `importAccountSpace` takes it in as a group, along with its spaces. Then Colibri's `authorizeHost` with intent `reconnect` restores the AppView's access.

- **Keeps Colibri's history.** The DID never changes, so every message stays in place.
- **The atmo.garden group would be the one starting over.** Articles are links in members' repos, so they can be re-shared to the new group.
- **The most moving parts.** It needs a Space whose account lives on Colibri's PDS (`handOverHost` fails otherwise). The managed-space policies must survive the import intact. The AppView must accept a host it didn't create.

### Recommendation

Stay on **A** while we build the features below. They don't depend on the choice, and the shared member list (next section) can be kept in sync across two DIDs.

Prove **B** on a throwaway group. If it works, it is the cleanest end state for new groups. **C** is worth it only if mu socials' Colibri history matters more than starting fresh, and only with Colibri's maintainers involved.

## Membership: one list, kept in sync

This is the core requirement. **The Space and the group share one member list. Joining either one joins the other, and leaving or being removed from one does the same on the other.** Everything else on this page is easier once it holds. Members-only events, for example, are then simply visible to the forum's members.

### What each side lets an outsider do

| | Colibri Space | Atmosphere Group |
|---|---|---|
| A person joins | `community.join`, called by the person (with an invitation code or not). With join approval on, it files an application | `org.atgrp.requestJoin`, called by the person. With `joinPolicy: open` they are admitted at once. Otherwise an admin admits them |
| An admin admits someone | `community.approveApplication` (only someone who applied). There is no "add member" | the group writes `org.atgrp.membership`. An app signed in as the group can do it with the members permission set (`authManageMembers`) |
| The member confirms | nothing more | `org.atgrp.confirmation` in their own repo. It controls whether they show in the roster, not access |
| A person leaves | `community.leave` | `org.atgrp.leaveGroup` |
| An admin removes someone | `community.kick`, `community.ban` | delete the `membership`; `mod.*` for bans |
| Roster readable by | members (`listMembers`) | whoever the `members` space policy lets read. A read credential can register to be told of every change (`authorizeSpaceSync` with `notify`) |
| Roles | `setMemberRoles` | roles listed in the `membership` |

The asymmetry matters. An app with admin rights can put someone *into the group* without them, but it can only put someone *into a Colibri Space* by approving an application they filed. So a server alone can sync Colibri → group, but not group → Colibri.

### Ways to keep them in sync

1. **Join both, in the person's own session.** Any client where the person is signed in with both permissions joins both at once. That covers colifori, colibri.social and atmo.garden. colifori's "Join" calls `community.join` and `requestJoin`. When a signed-in person turns out to be a member of only one, colifori offers to complete the other (or does it, if we decide joining one is consent to both). Leaving works the same way. This needs no change on either side, but it only covers joins that happen through a client that knows about the pairing. Someone who joins on atmo.garden alone stays half-joined until they next use a client that does.
2. **A sync bridge.** A small service that watches both rosters and fixes any difference:
   - **Colibri → group:** it is signed in as the group with the members permission set, and writes the `membership` (the person's own `confirmation` can follow when they next sign in anywhere).
   - **group → Colibri:** blocked by the asymmetry above. Either Colibri adds an admin-side admit (an "add member" for a bridge or admin, perhaps alongside the existing `bridge.*` methods, which already let Discord-style bridges ask about members), or the person is admitted the next time option 1 sees them.
   - **Removals and bans:** the bridge holds a Colibri moderator role and the group's members permission set, and mirrors kicks, bans and removals both ways.
   - **Join policy:** both sides need the same one. If the group requires approval, the bridge approves the Colibri application once the group admits the person, and the reverse.
3. **One roster, read by both (the tightest).** Instead of copying, Colibri's AppView consults the group's roster when it answers `managedspace.checkAccess`, so a `membership` in the group *is* membership in the Space. No sync, and nothing can drift. It needs Colibri to support a "roster from an Atmosphere Group" mode, and it fits best with one DID (B or C), where the roster is in the same account.

### Roles

The member list must be identical. Roles can be mapped coarsely. Group roles are flat grants with no denies, while Colibri has per-channel overrides. So a few group roles (`member`, `moderator`, `admin`) map onto Colibri roles, and finer channel access stays a Colibri matter. The sync carries the mapped roles; Colibri-only roles are left alone.

### Recommendation

- **Now:** option 1 in colifori, so anyone joining here joins both. Align both join policies (mu socials' group is `open`).
- **Next:** the bridge for Colibri → group and for removals. Ask Colibri for an admin-side admit, which closes the last gap.
- **End state:** option 3, ideally with one DID. It is the only version where "the same member list" is literally true rather than kept true.

## Cases

Each case starts with the affordance we want, then how we intend to get there.

### Side 1: group content in colifori (and Colibri)

**The affordance:** anyone reading the forum sees the group's articles, events and posts next to its channels and threads. Visitors see what the group makes public. A signed-in member also sees what only members may see, exactly as the group allows.

#### What exists

- **Articles (built).** colifori's `/articles` lists the group's `garden.atmo.articles` space. Those are `garden.atmo.articleLink` records pointing at `site.standard.document` records, read from each author's repo. The space is `publicRead`, so the reader account can list it (`src/lib/server/group.ts`).
- **Posts.** The `garden.atmo.posts` space is public too, and empty today.
- **Links (built, outside the group for now).** colifori's `/links` shows a Semble collection (`network.cosmik.collection`), which Margin and other bookmarkers can read too. Until the group can hold links itself, the collection is one member's, set by `SEMBLE_COLLECTION`.
- **Events.** The events tab is members-only. Its space type isn't one we have guessed (`community.lexicon.calendar.event(s)`, `garden.atmo.event(s)` and others answer "not one of this group's spaces"). It will show up in the group's space index (`org.atgrp.space` records in `members`) to anyone who can read that.

#### Public versus members-only, done right

The reader account's view is what **every anonymous visitor** sees. If readerbot joined the group, its reads of members-only spaces would leak them onto public pages. So:

- **Anonymous pages show only spaces whose policy is `publicRead`.** colifori should check the published `com.atproto.space.policy` before it shows a space, as it already refuses Colibri channels marked `private`.
- **Members see members-only spaces with their own access.** A signed-in member's session reads the group as them. Events then appear for exactly the people the group lets read them, and for no one else.

For this, colifori's OAuth sign-in needs one more permission: calling the group host as the member. That is an `rpc:` scope for the host's read methods, alongside the Colibri permission sets it already asks for.

#### Reading by the spec, not the host's shortcut

`/articles` uses `org.atgrp.internal.listSpaceRecords`, the reference host's own index. It is fast, but it isn't part of the spec and works only with that host. The portable path is the spec's:

1. Ask the space's authority for a read credential with `com.atproto.space.authorizeSpaceSync`. A public space gives one to anyone. A members-only space gives one to a member with a delegation token.
2. List the space's writers (`listWriters`), and read each writer's records with `com.atproto.space.listRecords`.

`@atproto/lex-space`'s `SpaceReader` does this. colifori should move to it once a second group host exists, or once the internal method changes.

#### Rendering

atmo.garden is built with atmo-kit, so the group's content types have ready components (`@atmo-dev/kit/events`: `EventCard` and friends, and `events-data` loaders). colifori can use them for Events without designing a card of its own.

#### In Colibri itself

Colibri's interface would show the same content only if Colibri reads the link. With A, that means a group field on the Space. With B or C, the group's spaces are in the same account. That is Colibri's call. colifori is where we prove the shape first.

### Side 2: a Discussion tab in atmo.garden

**The affordance:** on the group's atmo.garden page, a Discussion tab next to Posts, Events and Articles shows the group's Colibri threads, so members can read and join discussions without leaving the group's page.

atmo.garden lists a group's tabs in `garden.atmo.tabs` (`["posts", "events", "articles"]` for mu socials) and renders each from its space. A Discussion tab would add `"discussion"`, and needs to know which Colibri Space, and possibly which channel, to show.

Ways to build it, from cheapest to tightest:

1. **Link out.** The tab opens the forum (colifori) for the linked Space. It takes almost no work, but it isn't really part of the group page.
2. **Read through the Colibri AppView, as the viewer.** atmo.garden asks for Colibri's permission sets at sign-in and calls `social.colibri.beta.thread.listThreads` / `getThread` through the viewer's PDS with an `atproto-proxy` header, exactly as colifori does. Anonymous visitors would need a reader account, as colifori has. This is the realistic first version. It is a shared atmo-kit component ("Colibri discussion": thread list and thread view) that both atmo.garden and colifori could use.
3. **Discussion spaces owned by the group.** With one DID (B or C), Colibri's channels *are* spaces of the group. The tab is then just another of the group's spaces, with Colibri's AppView as its managing app, and the group host can list it in the space index like any tab.

In every version, the lexicons are Colibri's (`social.colibri.beta.thread`, `.message`, `.channel`). Nothing new is invented for discussion. The open question is only who serves the reads.

## The link record

Whatever the identity choice, apps need to find one side from the other:

- **Group → Space.** A record in the group's public repo naming the Colibri Space DID, and the AppView it is managed by. It could be a new entry in `garden.atmo.tabs` (a `discussion` tab with a `colibri` target) or a record of its own. atmo.garden owns the `garden.atmo.*` namespace, so this is a proposal to them, not something we can write unilaterally.
- **Space → group.** A field on `social.colibri.beta.community` or a record in the Space's public repo, which is a proposal to Colibri. Until then, `ATGRP_GROUP` in colifori's configuration.

## Plan, walking back from the end state

| Step | Needs | Who |
|---|---|---|
| Public Articles page in colifori | nothing new | done |
| Join and leave both at once from colifori (membership option 1) | an `rpc:` scope for the group host; matching join policies | colifori |
| Sync bridge: Colibri → group, removals both ways | a bridge account that is a Colibri moderator, and signed in as the group | us |
| Admin-side admit in Colibri, so group → Colibri syncs too | a Colibri change | Colibri |
| Show a space anonymously only if its policy is `publicRead` | read `com.atproto.space.policy` | colifori |
| Events (and Posts) for signed-in members, with their own access | an `rpc:` scope for the group host; the events space type; atmo-kit `EventCard` | colifori |
| Move group reads to `authorizeSpaceSync` / `SpaceReader` | `@atproto/lex-space` | colifori |
| Discussion tab, version 2 (Colibri via AppView) | a shared atmo-kit component; the Group → Space link | atmo.garden, us |
| Link records both ways | agreement with atmo.garden and Colibri on fields | all three |
| Try identity option B on a throwaway group | a test group; Colibri's `authorizeHost` against the group host | us, then Colibri |
| One roster (membership option 3) | Colibri's `checkAccess` reading the group's roster | Colibri |

## Open questions

- What is the events tab's space type? Is it meant to stay members-only?
- Does Colibri's `authorizeHost` / `adopt` work against the group host today? It needs managed-space policies, delegation tokens and `checkAccess` callbacks from a host Colibri didn't create.
- Would Colibri add an admin-side admit for bridges, or a mode where `checkAccess` reads an Atmosphere Group's roster?
- Is joining one side consent to joining the other, or should the person confirm both?
- Would Colibri accept a group field on its community record?
- Would atmo.garden accept a `discussion` tab that points at a Colibri Space?
- Which side owns moderation of the Discussion tab? Colibri has its own moderation log, and groups have `org.atgrp.labeler`, rules and `mod.*` methods.
- All of these are drafts: atproto permissioned spaces, the Atmosphere Groups spec, Colibri's `beta` lexicons and `org.atgrp.internal.*`. Any coupling should be easy to undo.

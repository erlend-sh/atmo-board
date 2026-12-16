# Atmosphere Groups as a Colibri container

[atmospheric-group.md](atmospheric-group.md) couples a Colibri Space and an Atmosphere Group that exist side by side, and spends most of its effort keeping their two member lists in sync. This doc explores the other path. **Colibri itself would support Atmosphere Groups as a second container type for a Space.** A Space built on an Atmosphere Group has one account, one member list and one set of roles. Colibri's channels and the group's other apps all read from them, so there is nothing to sync.

This is a proposal to make upstream to Colibri, so it describes what Colibri would build. Nothing here exists yet.

Sources, read 2026-12-15: the [Atmosphere Groups spec](https://atmospheregroups.org/spec/), and `@colibri-social/lexicons` 2.52.0 (`community.create`, `adopt`, `authorizeHost`, `handOverHost`, `migrate`, `host`).

## The idea in one picture

| | Colibri container (today) | Atmosphere container |
|---|---|---|
| The Space's account lives on | Colibri's PDS | a group host, such as `gh1.host.atmo.garden` |
| Created by | `community.create` | the group host's sign-up flow (`prompt=create`), started by Colibri |
| Member list | `social.colibri.beta.member`, written by the AppView | `org.atgrp.membership` + `confirmation`, in the group's members space |
| Roles | Colibri roles | `org.atgrp` roles, with Colibri's own permissions attached by role ID |
| Joining | `community.join` | `org.atgrp.requestJoin` |
| Channels | managed spaces, access answered by Colibri | the same, but Colibri answers from the group's roster |
| Other apps (events, articles, posts) | separate group, separate roster | spaces in the same account, same roster |

## Why Colibri is most of the way there

Colibri already separates *where a Space's account lives* from *what the AppView does with it*:

- **`community.adopt` and `authorizeHost` with `adopt`** turn an account on any PDS into a Space, as long as that PDS implements the `com.atproto.space` policy methods. A group host is such a PDS: the spec calls it "a PDS for group accounts", and it accepts atproto's baseline managed-space policies beside its own `org.atgrp.policy`.
- **`authorizeHost` is already OAuth.** The admin signs in *as the community account* on its own server and allows Colibri to act for it. On a group host, that is exactly the group's two-sided OAuth flow: the host checks the admin's group roles before it lets Colibri in.
- **The `host` record** names the managing AppView in the account's public repo, so any client can find Colibri from the group's DID.
- **`community.migrate`** already moves communities non-destructively between storage models. It recreates structure in new spaces stamped `migratedFrom`, and serves the old messages read-only beside the new ones. That's the precedent for the migrations below.

What Colibri *doesn't* have is a way to take its member list and roles from someone else. That's the core of this proposal.

## Creating a Space

In the create dialog, a small **Advanced** toggle opens a **Container** choice:

- **Colibri (default).** This is today's `community.create`: an account on Colibri's PDS.
- **Atmosphere Group.** The creator then picks between two options:
  - **New group on a host.** Colibri starts the group host's OAuth flow with `prompt=create`. The host signs the creator in through their own PDS, creates the group account (DID, handle, meta and members spaces, and `admin` and `member` roles), and returns a group session to Colibri. Colibri then creates its own spaces and starter channels in that account, as `adopt` does today. Which hosts are on offer is a Colibri setting, since each host decides which apps may create groups.
  - **An existing group.** The creator enters the group's handle, and Colibri runs `authorizeHost` with intent `adopt` against it. The creator must hold a group role that allows Colibri's permissions. This covers mu socials' group on atmo.garden.

The rest of the app looks the same either way. A small "Atmosphere Group" badge in the Space's settings, with a link to the group's other apps, is enough.

## What changes inside Colibri for an Atmosphere Space

### Members and joining

- **The roster is the group's.** Colibri reads `org.atgrp.membership` records in the members space instead of writing `social.colibri.beta.member`. A person is a member when the group says so. Their `confirmation` only controls whether they show in rosters, as the spec intends.
- **Joining is the group's.** Colibri's Join button calls `org.atgrp.requestJoin`. With the group's `joinPolicy: open`, the person is in at once. Otherwise they wait for an admin, who admits them from Colibri or from any other group app.
- **Leaving and removal** map to `leaveGroup` and to deleting the membership. Colibri hears about roster changes by registering for notices on the members space (`authorizeSpaceSync` with `notify`), and removes people from its channels' writer sets in turn.
- **Bans** become group moderation: an ejection plus an account label, which every group app respects.

### Roles and permissions

Group roles are flat: each role grants read and write per space, with no denies. Colibri's roles carry many more permissions (manage channels, pin, timeout and so on), and its channel overrides can deny.

- **Role identity comes from the group.** Each group role ID (`admin`, `member`, `moderator`) is a Colibri role. Assigning roles happens in the group membership, from any app.
- **Colibri's permissions sit on top.** For each group role ID, Colibri keeps its own permission record in its configuration space. A group role Colibri has never seen gets no Colibri permissions until an admin grants some.
- **Channel access stays Colibri's.** Channels keep their managed-space policy, so Colibri still answers `checkAccess`. It now answers from the group's roles, so `visibleToRoles`, `permissionOverrides` and denies all keep working. Making channels `org.atgrp.policy` spaces instead would let the group host enforce them without Colibri. But it would drop denies and per-channel overrides, so it is a later option, not the start.

### Who Colibri acts as

Colibri writes as the group through a **shared application session**, which an admin authorizes. The spec narrows that session whenever the authorizing admin's roles narrow. If that admin leaves or is demoted, Colibri loses access, and the Space shows the reconnect prompt that `authorizeHost` with `reconnect` exists for.

The more robust convention is a dedicated `colibri` role that holds exactly the permissions Colibri needs (`space.create`, write in its own spaces, and member management). Proposing that convention to Atmosphere Groups would help every app that runs a modality for a group.

## Migrating existing Spaces

These migrations must be non-destructive. Members' messages live in their own repos, inside spaces under the Space's DID, so **any move that keeps the DID keeps every message.**

### Colibri container → Atmosphere container

1. **Move the account.** `community.handOverHost` hands the Space's account to an admin, who migrates it to a group host with the standard account migration, including its space repos and policies. The group host must accept an account that wasn't a group before. Its `importAccount` and `importAccountSpace` exist for that.
2. **Make it a group.** The host creates the meta and members spaces and the default roles.
3. **Reconnect Colibri.** `authorizeHost` with intent `reconnect` points the AppView at the account's new home.
4. **Move the roster.** For every Colibri member, the group writes an `org.atgrp.membership` with their mapped roles. Each member's `confirmation` follows the next time they sign in to any group app. Colibri keeps its old member records read-only until the move is checked, as `migrate` keeps legacy messages.

The Space's DID, handle, channels and history stay the same, and members don't need to do anything. Colibri's own repo-to-spaces `migrate` is the model to follow here: resumable, with progress events, and safe to call twice.

### Atmosphere container → Colibri container

1. **Copy the roster and roles.** Colibri copies the group's roster and roles into its own `member` and role records.
2. **Stop reading from the group.**

The account can stay on the group host, since Colibri already runs Spaces on outside PDSes, and the group's other apps keep working with their own roster. This is the cheap way back. It's non-destructive, but from then on the two rosters drift, which puts the Space back on path 1 ([atmospheric-group.md](atmospheric-group.md)).

Moving the account itself back to Colibri's PDS would mean losing the group's spaces. Colibri's PDS doesn't implement `org.atgrp.policy`, and the spec allows group migration only to hosts that do. So that direction should only be offered once the group's spaces have been exported or dropped on purpose.

### Two existing accounts (mu socials today)

mu socials has a Colibri Space and a separate group, with two DIDs. No migration merges two DIDs. One of them becomes the Space:

- **Keep the Colibri DID** (migration above). Channel history stays. The atmo.garden group starts again in the Space's account, and its articles can be re-shared, since they are links to records in members' repos.
- **Keep the group DID** ("an existing group" in the create flow). The group stays as it is, and Colibri starts fresh in it. The old Space's history stays readable where it is, or Colibri could copy it in as read-only legacy messages, the way `migrate` does.

## Compared with path 1

| | Path 1: sync two containers | Path 2: Colibri on an Atmosphere container |
|---|---|---|
| Member lists | two, kept in sync | one |
| Drift | possible, repaired by a bridge | impossible |
| Group content in Colibri | needs a link between two accounts | spaces in the same account |
| Who builds it | us (bridge, client logic), plus one Colibri ask (admin-side admit) | mostly Colibri (roster source, role mapping, create flow, migration) |
| Works today | partly | no |
| Fits other Colibri communities | only paired ones | any community that picks the container |

Path 2 is the better end state, but it's Colibri's to build. Path 1 is ours to build now. They don't conflict: the sync bridge from path 1 becomes unnecessary the day a Space switches containers.

## What to ask for, and what to test first

**Test first (no one needs to build anything).** Adopt a throwaway atmo.garden group into Colibri with `authorizeHost`. This tells us whether the group host's managed-space support covers what Colibri needs: delegation tokens, `checkAccess` callbacks and writer-set notices. It's the same unverified step as option B in [atmospheric-group.md](atmospheric-group.md), and everything here depends on it.

**Asks to Colibri, in order:**

1. A "roster from an Atmosphere Group" mode, so the member list and role IDs come from the group, and Join calls `requestJoin`.
2. Colibri permission records keyed by group role ID.
3. The Advanced → Container choice in the create dialog, with "existing group" first, since `authorizeHost` already does most of it.
4. A container migration, modelled on `community.migrate`.

**Asks to Atmosphere Groups:**

- A `colibri`-style app role convention, so a modality app's access doesn't hang on one admin's session.
- A clear statement that group hosts accept baseline managed-space policies for app-run spaces. The spec implies it but doesn't say it.

For what Atmosphere Groups would need to add before Colibri could move onto it entirely, see [atmosphere-groups-next.md](atmosphere-groups-next.md).

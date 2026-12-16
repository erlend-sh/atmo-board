# What Atmosphere Groups could add next

Colibri runs its communities (Spaces) on its own design. For Colibri to move fully onto [Atmosphere Groups](https://atmospheregroups.org/spec), a group needs to do what a Colibri Space does today. This doc lists the gaps, compared against Colibri's [communities architecture](https://colibri.social/docs/developers/architecture/communities/).

The spec has no version number. It's marked beta, and the site shows it at commit `6bb0f3a` of 1 December 2026. "Next version" here means the next revision after that.

## What already lines up

Both designs make a community a DID with gated spaces. Both have a public profile space, a members-only space for the roster and roles, roles that grant read and write per space, join requests and invites, labels for moderation, and migration to another host. Colibri's channel and thread spaces map onto Atmosphere Groups' modality spaces.

## Recommendations

1. **Deny rules and per-space overrides.** Colibri lets a category or channel take a permission away from a role, such as "Members can't post in #announcements". Atmosphere Groups only adds permissions together. A small "deny" or override on a space policy would cover this.

2. **Bans that stick.** Colibri keeps a ban list, and banned people can't rejoin. Atmosphere Groups has ejection, but the spec doesn't say whether an ejected member can ask to join again. A ban, separate from ejection, would close that.

3. **A moderation log the group can keep.** Colibri's log of bans, unbans and kicks is a record in the group, readable by moderators, and it moves with the group. Atmosphere Groups keeps moderation history private on the host, and it's lost on migration. A record-based log, or a defined export, would fix both.

4. **Default roles, fully specified.** Colibri gives every new member its default roles automatically. Atmosphere Groups suggests a member role "marked default" but doesn't say how. A `default` flag on the role record, applied on join, would do it.

5. **Order and grouping of spaces.** Colibri sorts channels into categories in a set order. Atmosphere Groups' space index has no order or grouping. An optional order and group label on index entries would let every app show the same layout.

6. **Visibility inside a space.** A Colibri thread can be limited to some roles or some members. In Atmosphere Groups that means making a new space with its own policy each time. A lighter way to scope a space to a few roles or people, or a note that small spaces are the intended answer, would help.

7. **Member nicknames.** Colibri stores a per-group nickname on the member record. A nickname field on the membership record would match it.

8. **Richer profile.** Colibri's profile has a banner and custom emoji, and settings like the owner badge and name colours. A banner on the `about` record is the basic need. The rest can stay app-specific.

9. **Trusted labelers.** A Colibri Space can honour labels from its own members who are labelers. Atmosphere Groups labels come only from the group account. A way to name other labelers the group trusts would match it.

10. **Bridges.** Colibri lets a bridge post as the group on behalf of someone on another network, with that person's name and avatar attached. Atmosphere Groups has no word on this. A convention for bridged authorship, and a permission to grant it, would cover imports and bridges.

11. **App access that doesn't depend on one admin.** Colibri's AppView runs the Space itself. In Atmosphere Groups, an app's access hangs on the session of the admin who authorized it, and shrinks if that admin loses their role. A role for apps would keep the app working when people change.

12. **App-run spaces, stated plainly.** Colibri needs the group host to accept policies for spaces an app manages. The spec implies this but doesn't say it. One sentence would settle it.

## What can stay out

Per-user settings (mutes, read markers, notification levels, drafts) live in each person's own space in Colibri. They're about the person, not the group, so they can stay app-level and don't need to be in Atmosphere Groups.

## Where this fits

[atmospheric-group2.md](atmospheric-group2.md) covers how Colibri could run a Space on an Atmosphere Group today. This doc is what Atmosphere Groups would need for that to become the only way.

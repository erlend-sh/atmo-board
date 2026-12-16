# UI design

What each part of colifori's screen is, what it does, and why it's there. It walks the screen in reading order, one column at a time, each from the top.

Each element has a short "Rules" line where there's a deliberate constraint. Those are the parts most likely to get undone by accident, so a change that breaks one should change the rule here too.

Screenshots are of mu socials on a wide screen, as a guest. Narrow screens are covered at the end.

## Three columns

![The three columns: navigation menu, content body, context menu](ui/00-columns.png)

The core interface is divided into three columns:

1. **Left sidebar: the navigation menu.** Where you are, and where else you can go.
2. **Mid-section: the content body.** What you're reading or writing.
3. **Right sidebar: the context menu.** Information about what's in the content body.

## Everywhere

- **Reading needs nothing.** Every page is server-rendered HTML that a guest can read with JavaScript off. Signing in only adds the ability to post, react and change notifications.
- **Real links.** Anything that takes you somewhere is a link with a stable URL (see [url-design.md](url-design.md)), so it can be opened in a new tab, shared or bookmarked.
- **Forms that work without JavaScript.** Actions like the channel switch and Sign out are plain forms. JavaScript only makes them smoother.

## 1. Left sidebar: navigation menu

### Space header

![The space header, top left](ui/01-space-header.png)

The digital space's logo, name and the site's address. Clicking it goes to the Index.

It exists so you always know which space you're in, and on which site, since the same Colibri space can be read through more than one.

*Rules:* No buttons or icons beside the name, so it gets the full width. In the [Preview](https://claude.ai/artifact/BkLDnsnEhRdJo5e8zmKPGk) it also opens a menu of your other spaces. That's clickable without any visible cue, for now.

### Pages

![Index, Articles, Links and Docs at the top of the sidebar](ui/02-pages.png)

Index (all threads), then Articles, Links and Docs. These are the space's other modalities, each shown only when the space has one set up.

They sit above the channels because they cut across all of them.

*Rules:* A page appears only when it has content to show. No empty placeholders.

### Channel list

![The channel list, with My channels and the show-all switch](ui/03-channel-list.png)

Signed in, you see My channels first: the ones you've joined. A switch, or the "show all" link under the list, reveals the rest. Guests see every public channel, grouped into the space's sections, each of which folds.

It's Discord's channel list on a Discourse-style forum, because Colibri spaces are organised by channel and people already know that layout.

*Rules:* No unread counts beside channels. Folded sections and the switch are remembered between visits.

### Profile box

![The profile box at the bottom of the sidebar](ui/04-profile-box.png)

Signed in, it shows your avatar and handle with a Sign out button. Otherwise it's a Sign in button, or "Reading as a guest" where sign-in is off.

*Rules:* It stays pinned to the bottom, level with the Privacy link in the right sidebar.

## 2. Mid-section: content body

### Top bar

![The top bar of a channel](ui/05-top-bar.png)

The top of the content body: the page's title, with its icon. On a thread or a chat, the channel's name sits under the title as a link back. A short description can follow. On the right are the page's own actions, such as the notification bell when you're signed in.

The title lives in this bar, so the content below it starts right away.

*Rules:* Thread and chat titles show a copy-link icon on hover. Descriptions are cut short; the full text is in the right sidebar's About.

### Index

![The Index: Latest and Categories](ui/06-index.png)

Every thread in the space, newest activity first, each with its channel. Signed in, there's also Unread. Categories switches to a list of all channels with their descriptions.

It's the front page because most visitors want "what's new", not a particular channel.

### Thread list

![A channel's thread list](ui/07-thread-list.png)

A channel's threads: the title, the faces of the people in it, and how long since the last post. A channel with five threads or fewer shows its chat as the first row, to help get threads started.

*Rules:* No columns of numbers (replies, views). The faces say who's talking, which matters more than how much.

### Thread

![A thread's posts](ui/08-thread.png)

The posts in order. Messages from one person within a few minutes read as one post, as in Colibri and Discord. Replies quote what they reply to. A thread started from a chat message links back to it.

New posts arrive by polling every couple of seconds while the tab is visible. See [slow-realtime.md](slow-realtime.md).

### Chat

![A channel's chat](ui/10-chat.png)

A channel's chat, shown like a thread, with the message box at the bottom when you're signed in. It has its own URL, `/c/<channel>/chat`.

Chat and threads share a channel because that's how Colibri structures it. Showing the chat as a page beside the threads lets the forum carry both.

## 3. Right sidebar: context menu

The context menu adds to the content body. It's never the only way to reach anything.

*Rules:* Everything in it is dim until hovered. Text turns crisp, and avatars and images come up from faint. The search box follows the same rule.

### Search

![The search box, top of the right sidebar](ui/11-search.png)

A placeholder for now; it doesn't search yet. It sits at the top of the right sidebar on a wide screen and moves into the top bar on a narrow one.

### Context

![The context sections in the right sidebar](ui/12-context.png)

Short sections about the page you're on, under small uppercase headings. A channel shows About (just "About", not "About #channel"), This week, and Chat. Chat is a button to the chat, with a compact row of the people active there in the last hour. A thread or chat lists the five people who posted most recently, then "N more". Their post counts show only while the list is hovered. The Index shows the space's About and "New here?" links.

It's here so the content body can stay about the content.

*Rules:* At most a few lines per section. No green "online" dots.

### Timeline

![The timeline beside a thread: hovering shows the first and last post times and the post number, and clicking segments moves the marker and scrolls to each post](ui/09-rail.webp)

On a thread or a chat, a vertical map of the posts. It tells you how long the discussion is, where you are in it, and how the talk is spread between people, before you've scrolled. On a chat it covers the last week of messages.

- **One segment per run.** A run is one person's posts in a row: same author, under five minutes apart, and not a reply. It's the same grouping the content body uses to merge posts. A run's height follows its combined length, one step per 100 characters, from 1 to 6 steps (12px each, 3px apart).
- **Short threads stay short.** The track doesn't stretch to fill its space. Segments can grow to at most 1.5 times their natural size, so a two-post thread gets two short segments, not two long ones.
- **Long threads squeeze.** The track reaches at most about 3/5 of the way down the screen, and less if that's what it takes to fit the people list below it. Past that, segments shrink to fit, down to 2px.
- **Very long threads wrap.** Past 40 segments the track splits into even columns side by side (41 segments make two columns of 21 and 20), up to four columns, so no thread makes it taller. The times and post number move over to stay clear of the last column.
- **Where you are.** Every segment with a post fully on screen is lit. A post taller than the screen stays lit while it covers the middle of the view. The post you last hovered or clicked in the content body gets a faint background, and its segment is wider and darker. Clicking a segment jumps to its post.
- **On hover.** The first post's time shows just right of where the track begins, and the last post's time just right of where it ends. Between them, beside the marked segment, sits the post number, with "posts" under it ("6 / 17 posts"), in threads and chat alike. The number never covers either time: at the ends it rests just below the first time or just above the last. While the content body scrolls, the times and number show dimmed, and fade once scrolling stops.
- **Lined up.** The track sits on the same vertical line as the search icon above it and the avatars below it.

*Rules:* The times and post number only show on threads and chats with 5 or more posts; below that they're redundant. The right sidebar never needs scrolling, however long the thread. On threads and chats, the right sidebar holds only the timeline and the people list: no About or other sections.

### Privacy

![The Privacy link at the bottom of the right sidebar](ui/13-privacy.png)

A link to the four-sentence privacy page, at the foot of the right sidebar.

## Narrow screens

Below 1100px wide, the right sidebar becomes a margin. The search box moves into the top bar, and the left sidebar becomes a drawer behind a menu button, with the Privacy link at its foot.

## Keeping this current

A PR that changes one of these elements also edits its paragraph here. The timeline image is an animated WebP, which GitHub plays inline at a fraction of a GIF's size. To retake the screenshots, run the app locally and highlight each element the same way: a soft apricot outline (#e3a066) around it, and the rest of the page dimmed with a warm shade.

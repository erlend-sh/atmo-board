# Chat and threads in one model

atmo-board shows a channel's chat and its threads as one discussion, not two systems side by side. Discourse Chat, which runs chat beside the forum with its own model, is the anti-pattern. Colibri already works this way, so atmo-board follows Colibri's model as it is.

## Colibri's model

- **A channel is a space.** A `social.colibri.beta.channel.text` space holds the channel record (at key `self`) and the channel's own messages. Those messages are the channel's chat.
- **A thread is a space too.** A `social.colibri.beta.channel.thread` space holds the thread record and the thread's messages. The record names the channel the thread belongs to and is written only by the community. A thread is one level deep: it belongs to a channel, never to another thread.
- **One message record for both.** Chat messages and thread replies are the same `social.colibri.beta.message` record, written by their author into the channel's or thread's space. A reply points at another message with `parentUri`. Reactions are `social.colibri.beta.reaction` records, in the same place.
- **A thread can start from a chat message.** `thread.create` takes an optional `anchor`, a message in the channel. The anchor is referenced, not copied, so it stays where it was written. atmo-board shows it at the top of the thread, marked as where the thread started.
- **Who can read a thread** follows its channel, unless the thread record lists `visibleToRoles` or `visibleToMembers`.

## How atmo-board presents it

| Page | What it shows |
|---|---|
| `/c/{key}/{slug}` | The channel's threads, with its chat as the first row: a speech bubble with who spoke lately |
| `/c/{key}/{slug}/chat` | The channel's own messages, oldest at the top, with a composer at the bottom |
| `/t/{key}/{slug}` | A thread from its start: the anchor message, then every reply in order |
| `/` | Latest threads across every channel the viewer can read |

Chat rows show no unread count. In a thread or a chat, Reply answers one message (`parentUri`), and the reply shows a quote of what it answers.

## Moving things

Moderators move messages and threads with Colibri's own procedures. atmo-board doesn't offer either yet.

- **`thread.moveMessages`** moves messages into another thread or channel. Messages live in their authors' repos and can't be rewritten, so the move is a `moved` label in the source space, and the destination serves each message under its own key. This also covers splitting chat messages out into a new thread.
- **`thread.repoint`** moves a thread to another channel, and can point it at a different anchor message. Who may read the thread then follows the new channel.

## Not built yet

- Starting a thread from a chat message (the `anchor`). Today a new thread starts with a title and a first post.
- Reactions, edits and deletes.
- Moving messages and threads, for moderators.

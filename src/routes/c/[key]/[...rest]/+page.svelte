<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { joins } from '#lib/grouping.ts';
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import Side from '#lib/components/Side.svelte';
	import People from '#lib/components/People.svelte';
	import { WEEK, plural, tally, within } from '#lib/context.ts';
	import { age, fullDate } from '#lib/time.ts';
	import { tick } from 'svelte';
	import ThreadList from '#lib/components/ThreadList.svelte';
	import NotifyBell, { CHANNEL_LEVELS } from '#lib/components/NotifyBell.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { channelHref } from '#lib/colibri/space.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { displayName } from '#lib/names.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const ch = $derived(data.channel);
	const canPost = $derived(!!data.viewer && ch.viewer?.canPost !== false);
	let parent = $state<{ uri: string; name: string } | null>(null);
	let composing = $state(false);
	const chatHref = $derived(channelHref(ch, true));
	// Chat mirrors a thread: the same layout, grouping and rail. The rail maps
	// the last week of messages on this page, counted back from the newest.
	const shown = $derived(data.messages.filter(isMessage));
	const week = $derived.by(() => {
		const newest = shown.at(-1) ? Date.parse(shown.at(-1)!.createdAt) : 0;
		return shown.filter((m) => newest - Date.parse(m.createdAt) <= WEEK);
	});
	const railPosts = $derived(week.map((m, i) => ({ id: m.rkey, len: m.text.length, joined: joins(m, week[i - 1]) })));
	const ago = (iso?: string) => { if (!iso) return ''; const a = age(iso); return /^\d/.test(a) ? `${a} ago` : a; };
	let lit = $state<number[]>([]);
	let focused = $state<number | null>(null);
	const picked = $derived(focused !== null && focused < railPosts.length ? focused : (lit[0] ?? 0));
	const railIndex = $derived(new Map(week.map((m, i) => [m.rkey, i])));
	// Context in the grey strip. Chat: who spoke this week. Channel: about, this week, chat.
	const newThreads = $derived(data.threads.filter((t) => within(t.createdAt, WEEK)).length);
	// A young channel (five threads or fewer) puts its chat on top of the list, as before, to help seed threads.
	const young = $derived(!data.cursor && data.threads.length <= 5);
	const activeThreads = $derived(data.threads.filter((t) => within(t.lastActivityAt, WEEK)).length);
	let box: HTMLTextAreaElement | undefined = $state();
	const focusBox = async () => { await tick(); box?.scrollIntoView({ block: 'center' }); box?.focus(); };
	let chatEnd: HTMLElement | undefined = $state();
	let first = true;
	$effect(() => {
		data.messages.length;
		if (data.chat && chatEnd && !data.cursor) {
			// Follow new messages only when already near the bottom, or on first load.
			const near = window.innerHeight + window.scrollY > document.body.scrollHeight - 200;
			if (first || near) chatEnd.scrollIntoView({ block: 'end' });
			first = false;
		}
	});
</script>

<svelte:head>
	<title>#{ch.name}{data.chat ? '/chat' : ''}</title>
	<meta name="description" content={ch.description || `#${ch.name}: threads and chat in the ${data.community?.name ?? ''} community.`} />
</svelte:head>

{#if data.chat}
	<TopBar title="chat" italic flush copy={{ icon: 'chat', what: 'chat' }} under={{ icon: ch.private ? 'lock' : undefined, label: ch.name, href: channelHref(ch) }}>
		{#snippet actions()}
			{#if data.viewer}<NotifyBell levels={CHANNEL_LEVELS} level={data.muted ? 'muted' : 'normal'} />{/if}
		{/snippet}
	</TopBar>
	<div class="page wide chat-page">
		<div class="grid">
			<div class="content">
				{#if data.cursor}<a class="more" href="?cursor={encodeURIComponent(data.cursor)}">Earlier messages</a>{/if}
				<!-- Successive messages by one person read as one post: no divider, avatar or name inside the run. -->
				<section class="chat" aria-label="Messages">
					{#each data.messages as m, i (m.rkey)}
						{#if isMessage(m)}
							{@const r = railIndex.get(m.rkey)}
							<div class="item" class:joined={joins(m, data.messages[i - 1])} class:run={joins(data.messages[i + 1], m)} class:focus={r !== undefined && r === picked}
								role="presentation" onmouseenter={() => { if (r !== undefined) focused = r; }} onclick={() => { if (r !== undefined) focused = r; }}>
								<Message message={m} href="{chatHref}#{m.rkey}" compact={joins(m, data.messages[i - 1])}
									onreply={canPost ? () => { parent = { uri: m.uri, name: displayName(m.author) }; focusBox(); } : undefined} />
							</div>
						{/if}
					{:else}
						<p class="empty">No messages yet. Say hello.</p>
					{/each}
					<div bind:this={chatEnd}></div>
				</section>
				{#if canPost}
					<div class="dock"><Composer inline action="?/send" placeholder="Message {ch.name}/chat" submit="Send" bind:parent bind:textarea={box} error={form?.error} /></div>
				{:else if !data.viewer && data.signInEnabled}
					<p class="hint"><a href="/login?returnTo={encodeURIComponent(chatHref)}">Sign in</a> with your atproto account to join the conversation.</p>
				{/if}
			</div>
			<Side>
				<Rail posts={railPosts} total={railPosts.length} bind:focused bind:lit
					from={week[0] ? { label: shown.length > week.length || data.cursor ? '1 week ago' : ago(week[0].createdAt), title: fullDate(week[0].createdAt) } : undefined}
					to={week.at(-1) ? { label: ago(week.at(-1)!.createdAt), title: fullDate(week.at(-1)!.createdAt) } : undefined} />
				<div class="ctx"><People title="In chat this week" people={tally(week)} /></div>
			</Side>
		</div>
	</div>
{:else}
	<TopBar icon={ch.private ? 'lock' : 'hash'} title={ch.name}>
		{#snippet actions()}
			{#if data.viewer}<NotifyBell levels={CHANNEL_LEVELS} level={data.muted ? 'muted' : 'normal'} />{/if}
			{#if canPost}
				<button class="btn primary small" onclick={() => (composing = !composing)}>{composing ? 'Cancel' : 'New thread'}</button>
			{:else if !data.viewer && data.signInEnabled}
				<a class="btn small" href="/login?returnTo={encodeURIComponent(channelHref(ch))}">Sign in to post</a>
			{/if}
		{/snippet}
	</TopBar>
	<div class="board">
		{#if composing}
			<div class="new-thread"><Composer action="?/newThread" title submit="Create thread" placeholder="What's this thread about?" error={form?.error} /></div>
		{/if}
		<ThreadList threads={data.threads} people={data.people} faces={(t) => data.faces[t.space] ?? []} unread={!!data.viewer}
			chat={young && data.chatRow ? { href: chatHref, ...data.chatRow } : undefined} />
		{#if data.cursor}<a class="more" href="?cursor={encodeURIComponent(data.cursor)}">Older threads</a>{/if}
	</div>
	<Side>
		<div class="ctx">
			{#if ch.description}<section><h2>About</h2><p>{ch.description}</p></section>{/if}
			<section><h2>This week</h2><p>{plural(newThreads, 'new thread')} · {plural(activeThreads, 'active thread')}</p></section>
			{#if data.chatRow?.lastActivityAt}
				<!-- TODO: list the three most recent topics in the chat below this line, as a local model or vector search picks them out. -->
				<section><h2><a class="ctx-btn" href={chatHref}>Chat <Icon name="chat" size={12} /></a></h2>
					{#if data.chatRow.hour}<p class="now"><span class="live"></span><a class="now-faces" href={chatHref} aria-label="Open the chat">{#each data.chatRow.hourPeople as p (p.did)}<span title={displayName(p)}><Avatar author={p} size={18} /></span>{/each}</a>{plural(data.chatRow.hour, 'person', 'people')} in the last hour</p>
					{:else}<p><a href={chatHref}>Last message {ago(data.chatRow.lastActivityAt)}</a></p>{/if}
				</section>
			{/if}
		</div>
	</Side>
{/if}

<style>
	.new-thread { padding: 0 0 16px; }
	.chat { padding-bottom: 8px; }
	.wide { max-width: 1200px; padding-top: 4px; }
	/* The page fills the card's height so the message box sits at the bottom, level with the profile box. */
	.chat-page { flex: 1; display: flex; flex-direction: column; padding-bottom: 0; }
	.grid { flex: 1; display: flex; flex-direction: column; }
	.content { flex: 1; display: flex; flex-direction: column; }
	/* No dividers in chat; spacing alone separates people. */
	.item { position: relative; isolation: isolate; padding: 6px 0; }
	.item.run { padding-bottom: 0; }
	.item.joined { padding-top: 0; }
	.item::before { content: ""; position: absolute; inset: 0 -10px; z-index: -1; border-radius: 8px; background: transparent; transition: background-color .15s; }
	.item.focus::before { background: color-mix(in srgb, var(--muted) 2.5%, transparent); }
	.more { display: block; padding: 10px 0; color: var(--accent); font-size: 14px; }
	.dock { position: sticky; bottom: 0; margin-top: auto; padding: 12px 0 8px; background: linear-gradient(transparent, var(--bg) 26%); }
	.hint { color: var(--muted); font-size: 14px; padding: 12px 0; }
	/* Wide screens: messages reach 18px left of the header's text, so it runs through the middle of the avatars,
	   and the box reaches right to the messages' times. */
	@media (min-width: 821px) {
		.chat-page .content { margin-left: -18px; }
		.dock { margin-right: -20px; }
	}
	.hint a { color: var(--accent); }
</style>

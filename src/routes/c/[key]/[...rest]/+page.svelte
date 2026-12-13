<script lang="ts">
	import { joins } from '#lib/grouping.ts';
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { DAY, WEEK, linksIn, plural, within } from '#lib/context.ts';
	import { age, fullDate } from '#lib/time.ts';
	import { tick } from 'svelte';
	import ThreadList from '#lib/components/ThreadList.svelte';
	import NotifyBell, { CHANNEL_LEVELS } from '#lib/components/NotifyBell.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { channelHref } from '#lib/colibri/space.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { displayName } from '#lib/names.ts';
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
	const railPosts = $derived(week.map((m) => ({ id: m.rkey, len: m.text.length })));
	const ago = (iso?: string) => { if (!iso) return ''; const a = age(iso); return /^\d/.test(a) ? `${a} ago` : a; };
	let lit = $state<number[]>([]);
	let focused = $state<number | null>(null);
	const picked = $derived(focused !== null && focused < railPosts.length ? focused : (lit[0] ?? 0));
	const railIndex = $derived(new Map(week.map((m, i) => [m.rkey, i])));
	// Context in the grey strip. Chat: who spoke today, links this week. Channel: about, this week, chat.
	const today = $derived([...new Map(shown.filter((m) => within(m.createdAt, DAY)).toReversed().map((m) => [m.author.did, m.author])).values()]);
	const chatLinks = $derived(linksIn(shown.filter((m) => within(m.createdAt, WEEK)).map((m) => m.text).toReversed()));
	const newThreads = $derived(data.threads.filter((t) => within(t.createdAt, WEEK)).length);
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

<svelte:head><title>#{ch.name}{data.chat ? '/chat' : ''}</title></svelte:head>

{#if data.chat}
	<TopBar icon="chat" title="{ch.name}/chat" href={channelHref(ch)}>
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
				<div class="ctx">
					{#if today.length}
						<section><h4>Spoken today</h4><div class="faces">{#each today.slice(0, 12) as a (a.did)}<a href="/u/{a.handle}" title={displayName(a)}><Avatar author={a} size={22} /></a>{/each}{#if today.length > 12}<span>+{today.length - 12}</span>{/if}</div></section>
					{/if}
					{#if chatLinks.length}
						<section><h4>Links this week</h4><ul>{#each chatLinks as [url, label] (url)}<li><a class="grow" href={url} rel="nofollow ugc noopener" target="_blank" title={url}>{label}</a></li>{/each}</ul></section>
					{/if}
					{#if ch.description}<section><h4>About {ch.name}</h4><p>{ch.description}</p></section>{/if}
				</div>
			</Side>
		</div>
	</div>
{:else}
	<TopBar icon={ch.private ? 'lock' : 'hash'} title={ch.name} description={ch.description}>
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
			chat={data.chatRow ? { href: chatHref, ...data.chatRow } : undefined} />
		{#if data.cursor}<a class="more" href="?cursor={encodeURIComponent(data.cursor)}">Older threads</a>{/if}
	</div>
	<Side>
		<div class="ctx">
			<section><h4>About {ch.name}</h4>
				{#if ch.description}<p>{ch.description}</p>{/if}
				<p>{data.cursor ? `${data.threads.length}+ threads` : plural(data.threads.length, 'thread')}</p>
			</section>
			<section><h4>This week</h4><p>{plural(newThreads, 'new thread')} · {plural(activeThreads, 'active thread')}</p></section>
			{#if data.chatRow?.lastActivityAt}
				<section><h4>Chat</h4>
					{#if data.chatRow.hour}<p><span class="live"></span><a href={chatHref}>Active now</a> · {plural(data.chatRow.hour, 'person', 'people')} in the last hour</p>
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
	.hint a { color: var(--accent); }
</style>

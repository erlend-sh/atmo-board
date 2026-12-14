<script lang="ts">
	import { page } from '$app/state';
	import { joins } from '#lib/grouping.ts';
	import { tick } from 'svelte';
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import Side from '#lib/components/Side.svelte';
	import People from '#lib/components/People.svelte';
	import { tally } from '#lib/context.ts';
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import NotifyBell, { THREAD_LEVELS } from '#lib/components/NotifyBell.svelte';
	import { channelHref, threadHref } from '#lib/colibri/space.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { displayName } from '#lib/names.ts';
	import { age, fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const t = $derived(data.thread);
	const canPost = $derived(!!data.viewer && !t.locked && data.channel?.viewer?.canPost !== false);
	const anchor = $derived(t.anchorMessage && isMessage(t.anchorMessage) ? t.anchorMessage : undefined);
	const description = $derived((anchor ?? data.messages.find(isMessage))?.text.slice(0, 200));
	let parent = $state<{ uri: string; name: string } | null>(null);
	// The reply box stays at the bottom of the screen, like chat's. Floating over the posts only its reply button
	// shows, until you hover it. At the end of the thread, or while you write, it opens to its full height.
	let active = $state(false);
	let focused_ = $state(false);
	let atEnd = $state(false);
	const open = $derived(atEnd || active || focused_);
	let box: HTMLTextAreaElement | undefined = $state();
	const startReply = async () => { active = true; await tick(); box?.focus(); };
	const checkEnd = () => { atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6; };
	$effect(() => { data.messages.length; tick().then(checkEnd); });
	const ago = (iso?: string) => { if (!iso) return ''; const a = age(iso); return /^\d/.test(a) ? `${a} ago` : a; };
	// The rail's posts: the anchor (when shown) and every message on this page.
	const railPosts = $derived([
		...(anchor && !data.cursor && !data.target ? [{ id: anchor.rkey, len: anchor.text.length }] : []),
		...data.messages.map((m, i) => ({ id: m.rkey, len: isMessage(m) ? m.text.length : 0, joined: joins(m, data.messages[i - 1]) }))
	]);
	const total = $derived(Math.max(t.messageCount, railPosts.length));
	let lit = $state<number[]>([]);
	// The post you last hovered or clicked: subtly marked in the thread and on
	// the rail, and the number the rail shows. Before that, the first one on screen.
	let focused = $state<number | null>(null);
	const picked = $derived(focused !== null && focused < railPosts.length ? focused : (lit[0] ?? 0));
	const offset = $derived(railPosts.length - data.messages.length);
	// Context in the grey strip: who's here.
	const shownPosts = $derived([...(anchor && !data.cursor && !data.target ? [anchor] : []), ...data.messages.filter(isMessage)]);
	const people = $derived(tally(shownPosts));

	$effect(() => {
		const target = data.target;
		if (target) tick().then(() => document.getElementById(target)?.scrollIntoView({ block: 'center' }));
	});
</script>

<svelte:head>
	<title>{t.name}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:title" content={t.name} />
	<link rel="canonical" href={new URL(threadHref(t), page.url.origin).href} />
</svelte:head>

<svelte:window onscroll={checkEnd} onresize={checkEnd} />

<TopBar title={t.name} flush copy={{ icon: 'thread', what: 'thread' }} under={data.channel ? { icon: data.channel.private ? 'lock' : undefined, label: data.channel.name, href: channelHref(data.channel) } : undefined}>
	{#snippet actions()}
		{#if data.viewer}<NotifyBell levels={THREAD_LEVELS} level={t.viewer?.muted ? 'muted' : t.viewer?.following ? 'following' : 'normal'} />{/if}
	{/snippet}
</TopBar>
<div class="page wide thread-page">
	<div class="grid">
		<div class="content">
			{#if t.locked || t.closedAt}
				<p class="flags">
					{#if t.locked}<span class="pill"><Icon name="lock" size={12} /> locked</span>{/if}
					{#if t.closedAt}<span class="pill">✓ closed</span>{/if}
				</p>
			{/if}

			{#if data.target}<a class="more" href={threadHref(t)}>From the start</a>{/if}
			<section class="posts" aria-label="Posts">
				{#if anchor && !data.cursor && !data.target}
					<div class="item anchor" class:focus={picked === 0} role="presentation" onmouseenter={() => (focused = 0)} onclick={() => (focused = 0)}>
						<p class="origin">Started from a message in {#if data.channel}<a href="{channelHref(data.channel, true)}#{anchor.rkey}">{data.channel.name}/chat</a>{:else}the channel{/if}</p>
						<Message message={anchor} href={data.channel ? `${channelHref(data.channel, true)}#${anchor.rkey}` : '#'} />
					</div>
				{/if}
				{#each data.messages as m, i (m.rkey)}
					<!-- Successive posts by one person read as one post: no divider, avatar or name inside the run. -->
					<div class="item" class:joined={joins(m, data.messages[i - 1])} class:run={joins(data.messages[i + 1], m)} class:focus={picked === i + offset} role="presentation" onmouseenter={() => (focused = i + offset)} onclick={() => (focused = i + offset)}>
						{#if isMessage(m)}
							<Message message={m} href={threadHref(t, m.rkey)} target={m.rkey === data.target} compact={joins(m, data.messages[i - 1])}
								onreply={canPost ? () => { parent = { uri: m.uri, name: displayName(m.author) }; startReply(); } : undefined} />
						{:else}
							<p class="gone">Deleted message</p>
						{/if}
					</div>
				{:else}
					{#if !anchor}<p class="empty">No posts yet.</p>{/if}
				{/each}
			</section>
			{#if data.cursor}<a class="more" href="{threadHref(t)}?cursor={encodeURIComponent(data.cursor)}">Later posts</a>{/if}

			{#if canPost && !data.cursor}
				<div class="dock" class:open role="presentation" onfocusin={() => (focused_ = true)} onfocusout={() => (focused_ = false)}>
					<Composer action="?/reply" placeholder="Reply to this thread" replyButton bind:parent bind:textarea={box} error={form?.error}
						onactive={() => (active = true)} onposted={() => (active = false)} />
				</div>
			{:else if t.locked}
				<p class="closed"><Icon name="lock" /> This thread is locked.</p>
			{:else if !data.viewer && data.signInEnabled}
				<p class="closed"><a href="/login?returnTo={encodeURIComponent(threadHref(t))}">Sign in</a> with your atproto account to reply.</p>
			{/if}
		</div>

		<Side>
			<Rail posts={railPosts} {total} bind:focused bind:lit
				from={{ label: ago(t.createdAt), href: threadHref(t), title: fullDate(t.createdAt) }}
				to={{ label: ago(t.lastActivityAt), title: fullDate(t.lastActivityAt) }} />
			<div class="ctx"><People title="In this thread" {people} /></div>
		</Side>
	</div>
</div>

<style>
	.wide { max-width: 1200px; padding-top: 4px; }
	/* As in chat, the page fills the card's height, so the reply box can sit at the bottom of a short thread. */
	.thread-page { flex: 1; display: flex; flex-direction: column; padding-bottom: 0; }
	.grid { flex: 1; display: flex; flex-direction: column; }
	.content { flex: 1; display: flex; flex-direction: column; }
	.flags { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 12px; }
	.pill { font-size: 11px; font-weight: 500; letter-spacing: .03em; padding: 2px 7px; border-radius: 999px; background: var(--surface-2);
		color: var(--muted); display: inline-flex; gap: 4px; align-items: center; }
	.item { border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent); padding: 6px 0; }
	.item.run { border-bottom: 0; padding-bottom: 0; }
	.item.joined { padding-top: 0; }
	.origin { margin: 6px 0 0 54px; font-size: 12.5px; color: var(--muted); }
	.origin a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
	.gone { color: var(--muted); font-style: italic; padding: 8px 0 8px 54px; margin: 0; font-size: 14px; }
	.more { display: block; padding: 10px 0; color: var(--accent); font-size: 14px; }
	/* The dock always takes the open height, so reaching the end doesn't change the page's length; its empty top
	   lets clicks through to the posts. Open, the box is three times the profile box's height. */
	.dock { --tall: 168px; --short: 53px; position: sticky; bottom: 0; margin-top: auto; padding: 12px 0 8px; height: calc(var(--tall) + 20px);
		display: flex; flex-direction: column; justify-content: flex-end; pointer-events: none; }
	.dock :global(.composer) { pointer-events: auto; position: relative; display: flex; flex-direction: column; height: var(--short); overflow: hidden;
		transition: height .18s ease, background-color .12s, border-color .12s; }
	.dock :global(.field) { flex: 1; min-height: 0; display: flex; flex-direction: column; }
	.dock :global(textarea) { flex: 1; min-height: 0; max-height: none; field-sizing: fixed; }
	.dock.open :global(.composer) { height: var(--tall); }
	/* Floating: just the reply button, bottom right; hovering brings back the box and its placeholder. */
	.dock:not(.open) :global(.row) { position: absolute; right: 8px; bottom: 8px; }
	.dock:not(.open) :global(.row .grow) { display: none; }
	.dock:not(.open) :global(.composer:not(:hover)) { background: transparent; border-color: transparent; }
	.dock:not(.open) :global(.composer:not(:hover) textarea::placeholder) { color: transparent; }
	.closed { color: var(--muted); padding: 16px 0; display: flex; gap: 8px; align-items: center; }
	.closed a { color: var(--accent); }
	.item { position: relative; isolation: isolate; }
	.item::before { content: ""; position: absolute; inset: 0 -10px; z-index: -1; border-radius: 8px; background: transparent; transition: background-color .15s; }
	.item.focus::before { background: color-mix(in srgb, var(--muted) 2.5%, transparent); }
	/* Wide screens: posts reach 18px left of the header's text, so it runs through the middle of the avatars, and the
	   reply box reaches right so its button lines up with the header's bell. */
	@media (min-width: 821px) {
		.content { margin-left: -18px; }
		.dock { margin-right: -29px; }
	}
</style>

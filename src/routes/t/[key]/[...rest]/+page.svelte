<script lang="ts">
	import { joins } from '#lib/grouping.ts';
	import { tick } from 'svelte';
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { linksIn, tally } from '#lib/context.ts';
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
	// The reply box sits at the end of the thread until a reply starts: typing,
	// Reply, or replying to a post makes it sticky.
	let docked = $state(false);
	let box: HTMLTextAreaElement | undefined = $state();
	const startReply = async () => { docked = true; await tick(); box?.focus(); };
	const ago = (iso?: string) => { if (!iso) return ''; const a = age(iso); return /^\d/.test(a) ? `${a} ago` : a; };
	// The rail's posts: the anchor (when shown) and every message on this page.
	const railPosts = $derived([
		...(anchor && !data.cursor && !data.target ? [{ id: anchor.rkey, len: anchor.text.length }] : []),
		...data.messages.map((m) => ({ id: m.rkey, len: isMessage(m) ? m.text.length : 0 }))
	]);
	const total = $derived(Math.max(t.messageCount, railPosts.length));
	let lit = $state<number[]>([]);
	// The post you last hovered or clicked: subtly marked in the thread and on
	// the rail, and the number the rail shows. Before that, the first one on screen.
	let focused = $state<number | null>(null);
	const picked = $derived(focused !== null && focused < railPosts.length ? focused : (lit[0] ?? 0));
	const offset = $derived(railPosts.length - data.messages.length);
	// Context in the grey strip: who's here, and what they linked to.
	const shownPosts = $derived([...(anchor && !data.cursor && !data.target ? [anchor] : []), ...data.messages.filter(isMessage)]);
	const people = $derived(tally(shownPosts));
	const links = $derived(linksIn(shownPosts.map((m) => m.text).toReversed()));

	$effect(() => {
		const target = data.target;
		if (target) tick().then(() => document.getElementById(target)?.scrollIntoView({ block: 'center' }));
	});
</script>

<svelte:head>
	<title>{t.name}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:title" content={t.name} />
	<link rel="canonical" href={threadHref(t)} />
</svelte:head>

<TopBar title={t.name} under={data.channel ? { icon: data.channel.private ? 'lock' : 'hash', label: data.channel.name, href: channelHref(data.channel) } : undefined}>
	{#snippet actions()}
		{#if data.viewer}<NotifyBell levels={THREAD_LEVELS} level={t.viewer?.muted ? 'muted' : t.viewer?.following ? 'following' : 'normal'} />{/if}
		{#if canPost && !data.cursor}<button class="btn square" onclick={startReply} aria-label="Reply" title="Reply"><Icon name="replyArrow" /></button>{/if}
	{/snippet}
</TopBar>
<div class="page wide">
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
				<div class="dock" class:docked>
					<Composer action="?/reply" placeholder="Reply to this thread" bind:parent bind:textarea={box} error={form?.error}
						onactive={() => (docked = true)} onposted={() => (docked = false)} />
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
			<div class="ctx">
				{#if people.length}
					<section><h4>In this thread</h4>
						<ul>{#each people.slice(0, 6) as p (p.author.did)}<li><Avatar author={p.author} size={20} /><a class="grow" href="/u/{p.author.handle}">{displayName(p.author)}</a><span class="n">{p.n}</span></li>{/each}</ul>
						{#if people.length > 6}<p>and {people.length - 6} more</p>{/if}
					</section>
				{/if}
				{#if links.length}
					<section><h4>Links</h4><ul>{#each links as [url, label] (url)}<li><a class="grow" href={url} rel="nofollow ugc noopener" target="_blank" title={url}>{label}</a></li>{/each}</ul></section>
				{/if}
				{#if anchor && data.channel}
					<section><h4>Started from</h4><p><a href="{channelHref(data.channel, true)}#{anchor.rkey}">a message in {data.channel.name}/chat</a></p></section>
				{/if}
			</div>
		</Side>
	</div>
</div>

<style>
	.wide { max-width: 1200px; padding-top: 4px; }
	.flags { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 12px; }
	.pill { font-size: 11px; font-weight: 500; letter-spacing: .03em; padding: 2px 7px; border-radius: 999px; background: var(--surface-2);
		color: var(--muted); display: inline-flex; gap: 4px; align-items: center; }
	.item { border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent); padding: 6px 0; }
	.item.run { border-bottom: 0; padding-bottom: 0; }
	.item.joined { padding-top: 0; }
	.origin { margin: 6px 0 0 54px; font-size: 12.5px; color: var(--muted); }
	.origin a { color: var(--accent); }
	.gone { color: var(--muted); font-style: italic; padding: 8px 0 8px 54px; margin: 0; font-size: 14px; }
	.more { display: block; padding: 10px 0; color: var(--accent); font-size: 14px; }
	.dock { padding: 12px 0 18px; }
	.dock.docked { position: sticky; bottom: 0; background: linear-gradient(transparent, var(--bg) 26%); }
	.closed { color: var(--muted); padding: 16px 0; display: flex; gap: 8px; align-items: center; }
	.closed a { color: var(--accent); }
	.item { position: relative; isolation: isolate; }
	.item::before { content: ""; position: absolute; inset: 0 -10px; z-index: -1; border-radius: 8px; background: transparent; transition: background-color .15s; }
	.item.focus::before { background: color-mix(in srgb, var(--muted) 2.5%, transparent); }
</style>

<script lang="ts">
	import { tick } from 'svelte';
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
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
	// The rail: how much of the thread this page shows.
	const shown = $derived(data.messages.length + (anchor ? 1 : 0));
	const total = $derived(Math.max(t.messageCount, shown));
	const knobH = $derived(Math.max(30, Math.round((shown / Math.max(1, total)) * 220)));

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

{#if data.channel}
	<TopBar icon={data.channel.private ? 'lock' : 'hash'} title={data.channel.name} href={channelHref(data.channel)} />
{:else}
	<TopBar icon="hash" title={t.name} />
{/if}
<div class="page wide">
	<div class="grid">
		<div class="content">
			<div class="head">
				<h1>{t.name}</h1>
				{#if t.locked || t.closedAt}
					<p class="flags">
						{#if t.locked}<span class="pill"><Icon name="lock" size={12} /> locked</span>{/if}
						{#if t.closedAt}<span class="pill">✓ closed</span>{/if}
					</p>
				{/if}
			</div>

			{#if data.target}<a class="more" href={threadHref(t)}>From the start</a>{/if}
			<section class="posts" aria-label="Posts">
				{#if anchor && !data.cursor && !data.target}
					<div class="item anchor">
						<p class="origin">Started from a message in {#if data.channel}<a href="{channelHref(data.channel, true)}#{anchor.rkey}">{data.channel.name}/chat</a>{:else}the channel{/if}</p>
						<Message message={anchor} href={data.channel ? `${channelHref(data.channel, true)}#${anchor.rkey}` : '#'} />
					</div>
				{/if}
				{#each data.messages as m (m.rkey)}
					<div class="item">
						{#if isMessage(m)}
							<Message message={m} href={threadHref(t, m.rkey)} target={m.rkey === data.target}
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

		<aside class="rail" aria-label="Timeline">
			<a href={threadHref(t)} title={fullDate(t.createdAt)}>{ago(t.createdAt)}</a>
			<div class="track">
				<span class="knob" style:height="{knobH}px" style:top="{220 - knobH}px"></span>
				<span class="pos" style:top="{220 - knobH / 2 - 10}px">{total} {total === 1 ? 'post' : 'posts'}</span>
			</div>
			<span title={fullDate(t.lastActivityAt)}>{ago(t.lastActivityAt)}</span>
			{#if canPost}
				<div class="rail-actions"><button class="btn small reply" onclick={startReply}><Icon name="replyArrow" />Reply</button></div>
			{/if}
		</aside>
	</div>
</div>

<style>
	.wide { max-width: 1200px; }
	.grid { display: grid; grid-template-columns: minmax(0, 1fr) 128px; gap: 48px; }
	.head { margin-bottom: 16px; }
	h1 { font-size: 26px; font-weight: 600; letter-spacing: -.01em; text-wrap: balance; overflow-wrap: anywhere; }
	.flags { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0 0; }
	.pill { font-size: 11px; font-weight: 500; letter-spacing: .03em; padding: 2px 7px; border-radius: 999px; background: var(--surface-2);
		color: var(--muted); display: inline-flex; gap: 4px; align-items: center; }
	.posts { border-top: 1px solid var(--border); }
	.item { border-bottom: 1px solid var(--border); padding: 6px 0; }
	.origin { margin: 6px 0 0 54px; font-size: 12.5px; color: var(--muted); }
	.origin a { color: var(--accent); }
	.gone { color: var(--muted); font-style: italic; padding: 8px 0 8px 54px; margin: 0; font-size: 14px; }
	.more { display: block; padding: 10px 0; color: var(--accent); font-size: 14px; }
	.dock { padding: 12px 0 18px; }
	.dock.docked { position: sticky; bottom: 0; background: linear-gradient(transparent, var(--bg) 26%); }
	.closed { color: var(--muted); padding: 16px 0; display: flex; gap: 8px; align-items: center; }
	.closed a { color: var(--accent); }
	/* The rail, far right: first and last dates, how much is shown, and Reply. */
	.rail { position: sticky; top: 76px; align-self: start; padding-top: 6px; font-size: 13px; color: var(--muted); }
	.rail > a, .rail > span { display: block; }
	.rail > a:hover { color: var(--text); }
	.track { position: relative; height: 220px; border-left: 2px solid var(--border); margin: 10px 0 10px 6px; }
	.knob { position: absolute; left: -5px; width: 8px; border-radius: 4px; background: var(--accent); }
	.pos { position: absolute; left: 14px; color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.rail-actions { display: inline-grid; gap: 6px; margin-top: 18px; }
	.rail-actions :global(.btn) { justify-content: flex-start; gap: 6px; height: 28px; padding: 0 10px; width: 100%; }
	.rail-actions .reply { background: var(--accent-soft); border-color: transparent; color: var(--accent-text); }
	.rail-actions .reply:hover { background: color-mix(in srgb, var(--accent) 18%, transparent); }
	@media (max-width: 1100px) {
		.grid { grid-template-columns: minmax(0, 1fr); }
		.rail { display: none; }
	}
</style>

<script lang="ts">
	import { joins } from '#lib/grouping.ts';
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
	// The rail: one segment per post on this page, sized by a crude guess at
	// the post's length, so the bar reads as a map of the thread.
	// Each unit of length is UNIT px; a long thread is squeezed to fit MAX_TRACK.
	const UNIT = 12, GAP = 3, MAX_TRACK = 260;
	const railPosts = $derived([
		...(anchor && !data.cursor && !data.target ? [{ id: anchor.rkey, len: anchor.text.length }] : []),
		...data.messages.map((m) => ({ id: m.rkey, len: isMessage(m) ? m.text.length : 0 }))
	]);
	const shown = $derived(railPosts.length);
	const total = $derived(Math.max(t.messageCount, shown));
	const segments = $derived.by(() => {
		const weights = railPosts.map((p) => Math.min(6, Math.max(1, Math.ceil(p.len / 100))));
		const gaps = GAP * Math.max(0, weights.length - 1);
		const natural = weights.reduce((a, b) => a + b, 0) * UNIT;
		const scale = natural + gaps > MAX_TRACK ? Math.max(0, MAX_TRACK - gaps) / natural : 1;
		let top = 0;
		return railPosts.map((p, i) => {
			const h = Math.max(2, weights[i] * UNIT * scale);
			const seg = { id: p.id, top, h };
			top += h + GAP;
			return seg;
		});
	});
	const trackH = $derived(segments.length ? segments.at(-1)!.top + segments.at(-1)!.h : 0);
	// The posts fully on screen (below the sticky header), lit on the rail. A
	// post taller than the screen counts while it covers the middle.
	let lit = $state<number[]>([]);
	$effect(() => {
		const ids = railPosts.map((p) => p.id);
		const onScroll = () => {
			const top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
			const bottom = window.innerHeight, mid = (top + bottom) / 2;
			const rects = ids.map((id) => document.getElementById(id)?.getBoundingClientRect());
			let on = rects.flatMap((r, i) => (r && r.top >= top - 1 && r.bottom <= bottom + 1 ? [i] : []));
			if (!on.length) on = rects.flatMap((r, i) => (r && r.top <= mid && r.bottom >= mid ? [i] : []));
			lit = on;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
	});
	// The post you last hovered or clicked: subtly marked in the thread and on
	// the rail, and the number the rail shows. Before that, the first one on screen.
	let focused = $state<number | null>(null);
	const picked = $derived(focused !== null && focused < railPosts.length ? focused : (lit[0] ?? 0));
	const offset = $derived(railPosts.length - data.messages.length);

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

<TopBar title={t.name} under={data.channel ? { icon: data.channel.private ? 'lock' : 'hash', label: data.channel.name, href: channelHref(data.channel) } : undefined} />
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

		<aside class="rail" aria-label="Timeline">
			{#if canPost}
				<div class="rail-actions"><button class="btn small icon-btn reply" onclick={startReply} aria-label="Reply"><Icon name="replyArrow" /><span class="lbl">Reply</span></button></div>
			{/if}
			<a class="when" href={threadHref(t)} title={fullDate(t.createdAt)}>{ago(t.createdAt)}</a>
			<div class="track" style:height="{trackH}px">
				{#each segments as seg, i (seg.id)}
					<a class="seg" class:on={lit.includes(i)} class:focus={i === picked} onclick={() => (focused = i)} href="#{seg.id}" style:top="{seg.top}px" style:height="{seg.h}px" aria-label="Post {i + 1}"></a>
				{/each}
				{#if segments[picked]}
					<span class="pos" style:top="{segments[picked].top + segments[picked].h / 2 - 9}px">{picked + 1} / {total}</span>
				{/if}
			</div>
			<span class="when" title={fullDate(t.lastActivityAt)}>{ago(t.lastActivityAt)}</span>
		</aside>
	</div>
</div>

<style>
	.wide { max-width: 1200px; padding-top: 4px; }
	.grid { display: grid; grid-template-columns: minmax(0, 1fr) 128px; gap: 48px; }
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
	/* The rail, far right: a grey map of the thread, one segment per post.
	   Dates, the position and button labels appear on hover. */
	.rail { position: sticky; top: 68px; align-self: start; padding-top: 12px; font-size: 13px; color: var(--muted); }
	.when { display: block; opacity: 0; transition: opacity .15s; }
	.rail:hover .when, .rail:focus-within .when { opacity: 1; }
	a.when:hover { color: var(--text); }
	.track { position: relative; margin: 10px 0 10px 4px; }
	.seg { position: absolute; left: 0; width: 6px; border-radius: 3px; background: color-mix(in srgb, var(--muted) 28%, transparent); transition: background-color .15s; }
	.seg:hover { background: color-mix(in srgb, var(--muted) 60%, transparent); }
	.seg.on { background: var(--muted); }
	.seg.focus { left: -1px; width: 8px; background: var(--text-2); }
	.item { position: relative; isolation: isolate; }
	.item::before { content: ""; position: absolute; inset: 0 -10px; z-index: -1; border-radius: 8px; background: transparent; transition: background-color .15s; }
	.item.focus::before { background: color-mix(in srgb, var(--muted) 2.5%, transparent); }
	.pos { position: absolute; left: 16px; color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; opacity: 0; transition: opacity .15s; pointer-events: none; }
	.rail:hover .pos, .rail:focus-within .pos { opacity: 1; }
	.rail-actions { display: grid; justify-items: start; gap: 6px; margin-bottom: 14px; }
	.rail-actions :global(.btn.icon-btn) { gap: 0; height: 28px; padding: 0 7px; }
	.lbl { max-width: 0; overflow: hidden; white-space: nowrap; opacity: 0; transition: max-width .2s, opacity .15s, margin .2s; }
	.icon-btn:hover .lbl, .icon-btn:focus-visible .lbl { max-width: 100px; opacity: 1; margin-left: 6px; }
	.rail-actions .reply { background: var(--surface-2); border-color: transparent; color: var(--text-2); }
	.rail-actions .reply:hover { background: var(--border); color: var(--text); }
	@media (max-width: 1100px) {
		.grid { grid-template-columns: minmax(0, 1fr); }
		.rail { display: none; }
	}
</style>

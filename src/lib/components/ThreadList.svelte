<script lang="ts">
	import type { ChannelView, ProfileView, ThreadView } from '#lib/colibri/types.ts';
	import { channelHref, threadHref } from '#lib/colibri/space.ts';
	import { age, fullDate } from '#lib/time.ts';
	import { displayName } from '#lib/names.ts';
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';

	/** A channel's own chat, shown as the first row above its threads. Chat never shows an unread count. */
	type ChatRow = { href: string; participants: ProfileView[]; active: number; lastActivityAt?: string; seed?: boolean };
	let { threads, people = {}, faces, channels, chat, unread = false, empty = 'No threads yet.' }: {
		threads: ThreadView[];
		people?: Record<string, ProfileView>;
		/** The DIDs to show on a row. */
		faces: (t: ThreadView) => string[];
		/** When given, each row names its channel. */
		channels?: Map<string, ChannelView>;
		chat?: ChatRow;
		/** Show the viewer's unread marks (signed-in members only). */
		unread?: boolean;
		empty?: string;
	} = $props();
</script>

{#if threads.length === 0 && !chat}
	<p class="empty">{empty}</p>
{:else}
	<ol class="list" class:no-chan={!channels}>
		{#if chat}
			<li class="chat-row" class:seed={chat.seed}>
				<span class="chat-ico"><Icon name="chat" size={14} /></span>
				<a class="t" href={chat.href}>{#if chat.active}{chat.active} {chat.active === 1 ? 'person' : 'people'} recently active in chat{:else}No one recently active in chat{/if}</a>
				{#if chat.participants.length}<span class="faces">{#each chat.participants as p (p.did)}<span title={displayName(p)}><Avatar author={p} size={18} /></span>{/each}</span>{/if}
				{#if chat.lastActivityAt}<span class="sep" aria-hidden="true">·</span><a class="age" href={chat.href} title={fullDate(chat.lastActivityAt)}>{age(chat.lastActivityAt)}</a>{/if}
			</li>
		{/if}
		{#each threads as t (t.space)}
			{@const ch = channels?.get(t.channel)}
			{@const isNew = unread && !!t.viewer?.hasUnread}
			<li>
				<span class="marks">
					{#if isNew}<span class="dot" title="Unread"></span>{/if}
					{#if t.locked}<span class="flag" title="Locked"><Icon name="lock" size={13} /></span>{:else if t.closedAt}<span class="flag" title="Closed">✓</span>{/if}
				</span>
				<a class="t" class:read={unread && !isNew} href={threadHref(t)}><span class="tt">{t.name}</span></a>
				<span class="faces" title="{t.messageCount} posts">
					{#each faces(t).map((d) => people[d]).filter((p) => !!p) as p (p.did)}<span title={displayName(p)}><Avatar author={p} size={22} /></span>{/each}
				</span>
				{#if channels}
					{#if ch}<a class="chan" href={channelHref(ch)}><Icon name={ch.private ? 'lock' : 'hash'} size={13} /><span class="cn">{ch.name}</span></a>{:else}<span></span>{/if}
				{/if}
				<a class="age" href={threadHref(t)} title={fullDate(t.lastActivityAt)}>{age(t.lastActivityAt)}</a>
			</li>
		{/each}
	</ol>
{/if}

<style>
	/* One line per thread: markers | title | participants | channel | time. The
	   titles start where the top bar's heading text does (--head-x), and the
	   markers sit centred under its icon. The whole row is the thread's link. */
	.list { list-style: none; margin: 0; padding: 0; }
	li { position: relative; display: grid; grid-template-columns: 28px minmax(0, 1fr) 110px 170px 52px; gap: 14px; align-items: center;
		padding: 9px 15px 9px max(0px, calc(var(--head-x) - 42px)); transition: background-color .15s, box-shadow .15s; }
	/* Both views end the times at the same right edge, a few pixels inside the
	   end of the top bar's button. Channel pages have no channel column, so the
	   time column is narrow there to keep it close to the avatars. */
	.no-chan li { grid-template-columns: 28px minmax(0, 1fr) 110px 28px; }
	/* Hover: a light, square-edged band that runs out to the content card's edges. */
	li:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.t::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
	.chan, .age, .faces { position: relative; z-index: 1; }
	.marks { display: flex; gap: 5px; align-items: center; justify-content: center; transform: translateX(14px); }
	.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
	.flag { color: var(--muted); display: inline-flex; font-size: 13px; }
	.t { font-weight: 600; font-size: 15px; display: flex; gap: 7px; align-items: baseline; min-width: 0; color: var(--text); }
	.t.read { font-weight: 400; color: var(--muted); }
	.tt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
	.faces { display: flex; justify-content: flex-end; }
	.faces > span { margin-left: -6px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); display: inline-flex; }
	.faces > span:first-child { margin-left: 0; }
	.chan { color: var(--muted); font-size: 13px; display: inline-flex; gap: 3px; align-items: center; white-space: nowrap; min-width: 0; }
	.cn { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
	.chan:hover, .age:hover { color: var(--text); }
	.age { justify-self: end; color: var(--muted); font-size: 13px; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
	/* The channel's chat: a plain row above the threads, set apart by its wording. */
	/* The channel's chat: one centred group (icon, text, faces, time) instead of
	   a row stretched across the columns. Smaller, italic and muted, so it reads
	   as a different kind of thing from the threads below. */
	.list li.chat-row { display: flex; justify-content: center; align-items: center; gap: 10px; padding: 3px 10px; margin: -8px 0 2px; }
	.chat-row .t { flex: 0 1 auto; display: inline; font-weight: 400; font-size: 14px; font-style: italic; color: var(--muted);
		overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.chat-row:hover .t { color: var(--text-2); }
	.chat-ico { display: inline-flex; color: var(--muted); opacity: .8; }
	.chat-row .sep { color: var(--muted); margin: 0 -4px; }
	.chat-row .age { text-align: left; }
	/* A young channel's chat, highlighted to help seed its first threads. */
	.list li.chat-row.seed { margin: 6px 12px 10px; padding: 10px 14px; border-radius: 10px; background: color-mix(in srgb, var(--accent) 9%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent); }
	.list li.chat-row.seed:hover { background: color-mix(in srgb, var(--accent) 14%, transparent); }
	.chat-row.seed .t { font-style: normal; font-weight: 500; color: var(--text); }
	.chat-row.seed .chat-ico { color: var(--accent); opacity: 1; }
	@media (max-width: 1100px) {
		li { grid-template-columns: 28px minmax(0, 1fr) 140px 52px; }
		.no-chan li { grid-template-columns: 28px minmax(0, 1fr) 36px; }
		.chat-row .faces { display: flex; }
		.faces { display: none; }
	}
	@media (max-width: 820px) {
		.list { margin-left: -10px; }
		li, .no-chan li { grid-template-columns: 34px minmax(0, 1fr) auto auto; gap: 8px; padding-left: 10px; }
		.no-chan li { grid-template-columns: 34px minmax(0, 1fr) auto; }
		.marks { transform: none; }
		.chan { max-width: 34vw; }
		.tt { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.3; }
	}
	@media (prefers-reduced-motion: reduce) { li { transition: none; } }
</style>

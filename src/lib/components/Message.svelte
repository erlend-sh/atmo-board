<script lang="ts">
	import type { MessageView } from '#lib/colibri/types.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { age, fullDate } from '#lib/time.ts';
	import { displayName } from '#lib/names.ts';
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';

	let { message, href, compact = false, target = false, onreply }: {
		message: MessageView; href: string; compact?: boolean; target?: boolean; onreply?: () => void;
	} = $props();

	const author = $derived(message.author);
	const hidden = $derived(message.labels?.some((l) => l.val === 'hidden'));
	// Links in plain text become anchors; everything else stays text.
	const parts = $derived(message.text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g));
	const parent = $derived(isMessage(message.parent) ? message.parent : undefined);
	// A post's actions sit at its bottom right, on the reactions' line: icons on hover; a click on the post
	// spells them out, until a click elsewhere or Escape.
	let acts = $state(false);
	let el: HTMLElement | undefined = $state();
	function toggle(e: MouseEvent) {
		if (!onreply || (e.target as Element).closest('a, button, input, textarea, img')) return;
		if (getSelection()?.toString()) return;
		acts = !acts;
	}
</script>

<svelte:window onclick={(e) => { if (acts && !el?.contains(e.target as Node)) acts = false; }}
	onkeydown={(e) => { if (e.key === 'Escape') acts = false; }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<article class="post" class:compact class:target class:acts id={message.rkey} bind:this={el} onclick={toggle}>
	{#if compact}<span class="gutter"></span>{:else}<a href="/u/{author.handle}" tabindex="-1" aria-label={displayName(author)}><Avatar {author} size={40} /></a>{/if}
	<div class="main">
		{#if !compact}
			<header>
				<a class="name" href="/u/{author.handle}">{displayName(author)}</a>
				<span class="handle">@{author.handle}</span>
				{#if parent}<a class="reply-to" href="#{parent.rkey}" title="In reply to {displayName(parent.author)}"><Icon name="replyArrow" size={13} />{displayName(parent.author)}</a>{/if}
				<a class="when" {href} title={fullDate(message.createdAt)}>{age(message.createdAt)}</a>
			</header>
		{/if}
		{#if parent}
			<a class="quote" href="#{parent.rkey}"><span class="qtext">{parent.text}</span></a>
		{/if}
		{#if hidden}
			<p class="gone">Hidden by the community's moderators.</p>
		{:else}
			<div class="body prose"><p>{#each parts as part, i}{#if i % 2}<a href={part} rel="nofollow ugc noopener">{part}</a>{:else}{part}{/if}{/each}</p></div>
			{#each message.attachments as a (a.url)}
				{#if a.mimeType.startsWith('image/')}
					<img class="att" src={a.previewUrl ?? a.url} alt={a.alt ?? ''} loading="lazy" width={a.width} height={a.height} />
				{:else}
					<a class="file" href={a.url}>{a.name ?? 'Attachment'}</a>
				{/if}
			{/each}
		{/if}
		{#if message.reactions?.length}
			<div class="reactions">
				{#each message.reactions as r (r.emoji)}
					<span class="reaction" class:mine={r.viewerReacted}>{r.emoji} {r.count}</span>
				{/each}
			</div>
		{/if}
	</div>
	{#if onreply}
		<div class="actions"><button onclick={onreply} aria-label="Reply" title="Reply"><Icon name="replyArrow" size={13} /><span class="al">Reply</span></button></div>
	{/if}
</article>

<style>
	.post { position: relative; display: flex; gap: 10px; padding: 10px 0; border-radius: 6px; scroll-margin-top: 72px; }
	.post.compact { padding-top: 0; }
	.post.target { background: linear-gradient(90deg, var(--accent-soft), transparent 70%); }
	.gutter { width: 40px; flex: none; }
	.main { min-width: 0; flex: 1; }
	header { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 1px; }
	/* The name sits at the avatar's top-left: a tight line, so its letters start level with the avatar's top. */
	.name { font-weight: 600; color: var(--text); font-size: 14px; line-height: 1.15; }
	.name:hover { text-decoration: underline; }
	.handle { color: var(--muted); font-size: 13px; }
	.reply-to { display: inline-flex; gap: 4px; align-items: center; color: var(--muted); font-size: 13px; }
	/* The time reaches out to the right edge of the top bar's buttons (the bar's 20px padding). */
	.when { margin-left: auto; margin-right: -20px; color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
	.when:hover, .reply-to:hover { color: var(--text); text-decoration: underline; }
	.quote { display: block; margin: 2px 0 6px; padding: 6px 12px; border-left: 3px solid var(--border); background: var(--surface-2);
		border-radius: 0 6px 6px 0; color: var(--text-2); font-size: 14px; }
	.qtext { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
	.body p { white-space: pre-wrap; }
	.gone { color: var(--muted); font-style: italic; margin: 2px 0; }
	.att { display: block; margin-top: 8px; max-width: min(100%, 480px); max-height: 380px; height: auto; width: auto; border-radius: 8px; }
	.file { display: inline-block; margin-top: 6px; color: var(--accent); text-decoration: underline; }
	.reactions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
	.reaction { font-size: 13px; padding: 1px 9px; border-radius: 999px; background: var(--surface-2); color: var(--text-2); font-variant-numeric: tabular-nums; }
	.reaction.mine { background: var(--accent-soft); color: var(--accent-text); }
	.actions { position: absolute; bottom: 6px; right: 0; display: flex; gap: 2px; padding: 3px; border-radius: 8px;
		background: var(--surface); border: 1px solid var(--border); box-shadow: 0 2px 8px var(--shadow); opacity: 0; pointer-events: none; }
	.post:hover .actions, .post:focus-within .actions, .post.acts .actions { opacity: 1; pointer-events: auto; }
	.al { display: none; }
	.post.acts .al { display: inline; }
	@media (hover: none) { .actions { position: static; opacity: 1; pointer-events: auto; border: 0; box-shadow: none; align-self: flex-start; } }
	.actions button { display: inline-flex; gap: 5px; align-items: center; background: none; border: 0; color: var(--muted); font: inherit; font-size: 13px;
		padding: 3px 7px; border-radius: 6px; cursor: pointer; }
	.actions button:hover { background: var(--surface-2); color: var(--text); }
</style>

<script lang="ts">
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import ThreadList from '#lib/components/ThreadList.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { channelHref } from '#lib/colibri/space.ts';
	import { isMessage, type MessageView } from '#lib/colibri/types.ts';
	import { displayName } from '#lib/names.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const ch = $derived(data.channel);
	const canPost = $derived(!!data.viewer && ch.viewer?.canPost !== false);
	let parent = $state<{ uri: string; name: string } | null>(null);
	let composing = $state(false);
	const chatHref = $derived(channelHref(ch, true));
	// A message joins the one above it when the same person wrote it within five minutes.
	const joins = (m: MessageView, prev: unknown) =>
		isMessage(prev as MessageView) && (prev as MessageView).author.did === m.author.did && !isMessage(m.parent)
		&& Date.parse(m.createdAt) - Date.parse((prev as MessageView).createdAt) < 5 * 60_000;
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
	<TopBar icon="chat" title="{ch.name}/chat" href={channelHref(ch)} />
	<div class="page">
		{#if data.cursor}<a class="more" href="?cursor={encodeURIComponent(data.cursor)}">Earlier messages</a>{/if}
		<section class="chat" aria-label="Messages">
			{#each data.messages as m, i (m.rkey)}
				{#if isMessage(m)}
					<Message message={m} href="{chatHref}#{m.rkey}" compact={joins(m, data.messages[i - 1])}
						onreply={canPost ? () => (parent = { uri: m.uri, name: displayName(m.author) }) : undefined} />
				{/if}
			{:else}
				<p class="empty">No messages yet. Say hello.</p>
			{/each}
			<div bind:this={chatEnd}></div>
		</section>
		{#if canPost}
			<div class="dock"><Composer action="?/send" placeholder="Message {ch.name}/chat" submit="Send" bind:parent error={form?.error} /></div>
		{:else if !data.viewer && data.signInEnabled}
			<p class="hint"><a href="/login?returnTo={encodeURIComponent(chatHref)}">Sign in</a> with your atproto account to join the conversation.</p>
		{/if}
	</div>
{:else}
	<TopBar icon={ch.private ? 'lock' : 'hash'} title={ch.name} description={ch.description}>
		{#snippet actions()}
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
{/if}

<style>
	.new-thread { padding: 0 0 16px; }
	.chat { padding-bottom: 8px; }
	.more { display: block; padding: 10px 0; color: var(--accent); font-size: 14px; }
	.dock { position: sticky; bottom: 0; padding: 12px 0 18px; background: linear-gradient(transparent, var(--bg) 26%); }
	.hint { color: var(--muted); font-size: 14px; padding: 12px 0; }
	.hint a { color: var(--accent); }
</style>

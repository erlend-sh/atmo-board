<script lang="ts">
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import { channelHref, threadHref } from '#lib/colibri/space.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const canPost = $derived(!!data.viewer && !data.thread.locked && data.channel?.viewer?.canPost !== false);
	let parent = $state<{ uri: string; name: string } | null>(null);
	const t = $derived(data.thread);
	const anchor = $derived(t.anchorMessage && isMessage(t.anchorMessage) ? t.anchorMessage : undefined);
	const description = $derived((anchor ?? data.messages.find(isMessage))?.text.slice(0, 200));
</script>

<svelte:head>
	<title>{t.name}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:title" content={t.name} />
	<link rel="canonical" href={threadHref(t)} />
</svelte:head>

<header class="mb-4">
	{#if data.channel}<a href={channelHref(data.channel)} class="text-sm text-base-500 hover:text-accent-600">#{data.channel.name}</a>{/if}
	<h1 class="text-2xl font-bold">{t.name}</h1>
	<p class="text-sm text-base-500">
		{t.messageCount} posts · started <time datetime={t.createdAt}>{fullDate(t.createdAt)}</time>
		{#if t.locked} · 🔒 locked{:else if t.closedAt} · ✓ closed{/if}
	</p>
</header>

{#if anchor && !data.cursor && !data.target}
	<div class="mb-2 border-b border-base-200 pb-2 dark:border-base-800">
		<p class="px-2 text-xs text-base-500">Started from a message in #{data.channel?.name ?? 'the channel'}</p>
		<Message message={anchor} href={data.channel ? `${channelHref(data.channel, true)}#${anchor.rkey}` : '#'} />
	</div>
{/if}

{#if data.target}<a href={threadHref(t)} class="mb-2 inline-block text-sm text-accent-600 hover:underline">↑ From the start</a>{/if}

{#each data.messages as m (m.rkey)}
	{#if isMessage(m)}
		<Message
			message={m}
			href={threadHref(t, m.rkey)}
			target={m.rkey === data.target}
			onreply={canPost ? () => (parent = { uri: m.uri, name: m.author.displayName || m.author.handle }) : undefined}
		/>
	{:else}
		<p class="px-2 py-1 text-sm text-base-500 italic">Deleted message</p>
	{/if}
{:else}
	<p class="py-8 text-base-500">No replies yet.</p>
{/each}

{#if data.cursor}
	<a href="{threadHref(t)}?cursor={encodeURIComponent(data.cursor)}" class="mt-4 inline-block text-accent-600 hover:underline">More replies →</a>
{/if}

{#if canPost && !data.cursor}
	<Composer action="?/reply" bind:parent error={form?.error} />
{:else if !data.viewer && data.signInEnabled}
	<p class="mt-6 text-sm text-base-500"><a href="/login" class="text-accent-600 hover:underline">Sign in</a> with your atproto account to reply.</p>
{:else if t.locked}
	<p class="mt-6 text-sm text-base-500">This thread is locked.</p>
{/if}

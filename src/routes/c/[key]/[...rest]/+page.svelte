<script lang="ts">
	import Composer from '#lib/components/Composer.svelte';
	import Message from '#lib/components/Message.svelte';
	import ThreadList from '#lib/components/ThreadList.svelte';
	import { channelHref } from '#lib/colibri/space.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const canPost = $derived(!!data.viewer && data.channel.viewer?.canPost !== false);
	let parent = $state<{ uri: string; name: string } | null>(null);
	let writing = $state(false);
	const href = $derived(channelHref(data.channel));
	const chatHref = $derived(channelHref(data.channel, true));
</script>

<svelte:head><title>#{data.channel.name}</title></svelte:head>

<h1 class="text-xl font-bold"><span class="text-base-400">#</span>{data.channel.name}</h1>
{#if data.channel.description}<p class="mt-1 text-base-600 dark:text-base-400">{data.channel.description}</p>{/if}

<nav class="mt-4 mb-2 flex gap-4 border-b border-base-200 text-sm dark:border-base-800">
	<a {href} class="-mb-px border-b-2 py-2 {data.chat ? 'border-transparent text-base-500' : 'border-accent-600 font-semibold'}">Threads</a>
	<a href={chatHref} class="-mb-px border-b-2 py-2 {data.chat ? 'border-accent-600 font-semibold' : 'border-transparent text-base-500'}">Chat</a>
</nav>

{#if data.chat}
	{#if data.cursor}<a href="?cursor={encodeURIComponent(data.cursor)}" class="mb-2 inline-block text-sm text-accent-600 hover:underline">← Earlier messages</a>{/if}
	{#each data.messages as m, i (m.rkey)}
		{@const prev = data.messages[i - 1]}
		{#if isMessage(m)}
			<Message
				message={m}
				href="{chatHref}#{m.rkey}"
				onreply={canPost ? () => (parent = { uri: m.uri, name: m.author.displayName || m.author.handle }) : undefined}
				compact={!!prev && isMessage(prev) && prev.author.did === m.author.did && !m.parent && Date.parse(m.createdAt) - Date.parse(prev.createdAt) < 5 * 60_000}
			/>
		{/if}
	{:else}
		<p class="py-8 text-base-500">No messages yet.</p>
	{/each}
	{#if canPost}
		<Composer action="?/send" placeholder="Message #{data.channel.name}" label="Send" bind:parent error={form?.error} />
	{:else if !data.viewer && data.signInEnabled}
		<p class="mt-4 text-sm text-base-500"><a href="/login" class="text-accent-600 hover:underline">Sign in</a> to join the conversation.</p>
	{/if}
{:else}
	{#if canPost}
		{#if writing}
			<Composer action="?/newThread" title placeholder="What's it about?" label="Start thread" error={form?.error} />
		{:else}
			<button class="mb-2 rounded-lg bg-accent-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-700" onclick={() => (writing = true)}>New thread</button>
		{/if}
	{/if}
	<ThreadList threads={data.threads} showChannel={false} />
	{#if data.cursor}<a href="?cursor={encodeURIComponent(data.cursor)}" class="mt-4 inline-block text-accent-600 hover:underline">Older threads →</a>{/if}
{/if}

<script lang="ts">
	import { Avatar } from '@atmo-dev/kit';
	import type { MessageView } from '#lib/colibri/types.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { age, fullDate } from '#lib/time.ts';

	let {
		message,
		href,
		compact = false,
		target = false,
		onreply
	}: { message: MessageView; href: string; compact?: boolean; target?: boolean; onreply?: () => void } = $props();

	const author = $derived(message.author);
	const name = $derived(author.displayName || author.handle);
	const hidden = $derived(message.labels?.some((l) => l.val === 'hidden'));
	// Links in plain text become anchors; everything else stays text.
	const parts = $derived(message.text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g));
</script>

<article
	id={message.rkey}
	class="group relative grid grid-cols-[2.5rem_1fr] gap-x-3 rounded-lg px-2 {compact ? 'py-0.5' : 'pt-3 pb-1'} {target ? 'bg-accent-50 dark:bg-accent-950' : ''}"
>
	<div>
		{#if !compact}<Avatar {name} src={author.avatar} size={40} />{/if}
	</div>
	<div class="min-w-0">
		{#if !compact}
			<header class="flex items-baseline gap-2">
				<a href="/u/{author.handle}" class="font-semibold text-base-950 hover:underline dark:text-base-50">{name}</a>
				<span class="truncate text-sm text-base-500">@{author.handle}</span>
				<a {href} class="ml-auto shrink-0 text-sm text-base-500 hover:underline" title={fullDate(message.createdAt)}>
					{age(message.createdAt)}
				</a>
			</header>
		{/if}
		{#if isMessage(message.parent)}
			<p class="truncate text-sm text-base-500">↩ {message.parent.author.displayName || message.parent.author.handle}: {message.parent.text}</p>
		{/if}
		{#if hidden}
			<p class="text-base-500 italic">Hidden by the community's moderators.</p>
		{:else}
			<p class="whitespace-pre-wrap break-words text-base-900 dark:text-base-100">
				{#each parts as part, i}{#if i % 2}<a href={part} rel="nofollow ugc noopener" class="text-accent-600 underline">{part}</a>{:else}{part}{/if}{/each}
			</p>
			{#each message.attachments as a (a.url)}
				{#if a.mimeType.startsWith('image/')}
					<img src={a.previewUrl ?? a.url} alt={a.alt ?? ''} loading="lazy" class="mt-2 max-h-96 rounded-lg" width={a.width} height={a.height} />
				{:else}
					<a href={a.url} class="mt-2 block text-accent-600 underline">{a.name ?? 'Attachment'}</a>
				{/if}
			{/each}
		{/if}
		{#if message.reactions?.length}
			<div class="mt-1 flex flex-wrap gap-1.5">
				{#each message.reactions as r (r.emoji)}
					<span class="rounded-full bg-base-100 px-2 text-sm tabular-nums dark:bg-base-800">{r.emoji} {r.count}</span>
				{/each}
			</div>
		{/if}
	</div>
	{#if onreply}
		<button
			class="absolute top-1 right-2 hidden rounded-md border border-base-200 bg-white px-2 text-sm text-base-600 group-hover:block focus:block dark:border-base-700 dark:bg-base-900"
			onclick={onreply}>Reply</button
		>
	{/if}
</article>

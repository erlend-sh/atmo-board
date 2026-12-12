<script lang="ts">
	import { Avatar } from '@atmo-dev/kit';
	import type { ChannelView, ThreadView } from '#lib/colibri/types.ts';
	import { channelHref, threadHref } from '#lib/colibri/space.ts';
	import { age, fullDate } from '#lib/time.ts';

	let {
		threads,
		channels = new Map(),
		showChannel = true
	}: { threads: ThreadView[]; channels?: Map<string, ChannelView>; showChannel?: boolean } = $props();
</script>

<ul class="divide-y divide-base-200 dark:divide-base-800">
	{#each threads as t (t.space)}
		{@const channel = channels.get(t.channel)}
		{@const last = t.lastMessage}
		<li class="group relative flex items-center gap-3 px-2 py-2.5 hover:bg-base-100 dark:hover:bg-base-900">
			<span class="w-5 shrink-0 text-center text-base-400" aria-hidden="true">
				{#if t.locked}🔒{:else if t.closedAt}✓{:else}#{/if}
			</span>
			<a href={threadHref(t)} class="min-w-0 flex-1 truncate font-semibold text-base-950 after:absolute after:inset-0 dark:text-base-50">
				{t.name}
			</a>
			{#if showChannel && channel}
				<a href={channelHref(channel)} class="relative z-10 hidden max-w-40 truncate text-sm text-base-500 hover:text-accent-600 sm:block">
					#{channel.name}
				</a>
			{/if}
			{#if last?.authorProfile}
				<span class="hidden md:block" title="Last post by {last.authorProfile.displayName || last.authorProfile.handle}">
					<Avatar name={last.authorProfile.displayName || last.authorProfile.handle} src={last.authorProfile.avatar} size={22} />
				</span>
			{/if}
			<span class="w-10 shrink-0 text-right text-sm tabular-nums text-base-500" title="{t.messageCount} posts">{t.messageCount}</span>
			<time class="w-12 shrink-0 text-right text-sm tabular-nums text-base-500" datetime={t.lastActivityAt} title={fullDate(t.lastActivityAt)}>
				{age(t.lastActivityAt)}
			</time>
		</li>
	{:else}
		<li class="px-2 py-8 text-base-500">No threads yet.</li>
	{/each}
</ul>

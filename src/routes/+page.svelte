<script lang="ts">
	import ThreadList from '#lib/components/ThreadList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const channels = $derived(
		new Map((data.sections ?? []).flatMap((s) => s.channels.map((c) => [c.space, c] as const)))
	);
</script>

{#if data.configured}
	{#if data.community?.description}<p class="mb-4 text-base-600 dark:text-base-400">{data.community.description}</p>{/if}
	<h1 class="mb-2 text-xl font-bold">Latest</h1>
	<ThreadList threads={data.threads} {channels} />
	{#if data.cursor}<a href="?cursor={encodeURIComponent(data.cursor)}" class="mt-4 inline-block text-accent-600 hover:underline">Older threads →</a>{/if}
{/if}

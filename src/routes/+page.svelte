<script lang="ts">
	import ThreadList from '#lib/components/ThreadList.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const channels = $derived(new Map((data.sections ?? []).flatMap((s) => s.channels.map((c) => [c.space, c] as const))));
</script>

{#if data.configured}
	<TopBar icon="home" title="index" description={data.community?.description}>
		{#snippet pills()}<span class="pills"><a class="on" href="/">Latest</a></span>{/snippet}
	</TopBar>
	<div class="board">
		<ThreadList threads={data.threads} people={data.people} faces={(t) => data.faces[t.space] ?? []} {channels} unread={!!data.viewer} />
		{#if data.cursor}<a class="older" href="?cursor={encodeURIComponent(data.cursor)}">Older threads</a>{/if}
	</div>
{/if}

<style>
	.older { display: inline-block; margin-top: 14px; color: var(--accent); font-size: 14px; }
</style>

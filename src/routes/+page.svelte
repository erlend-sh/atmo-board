<script lang="ts">
	import ThreadList from '#lib/components/ThreadList.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { DAY, plural, within } from '#lib/context.ts';
	import { displayName } from '#lib/names.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const channels = $derived(new Map((data.sections ?? []).flatMap((s) => s.channels.map((c) => [c.space, c] as const))));
	// Who was active today: the faces of threads with activity in the last day.
	const today = $derived([...new Set(data.threads.filter((t) => within(t.lastActivityAt, DAY)).flatMap((t) => data.faces[t.space] ?? []))]
		.map((did) => data.people[did]).filter((p) => !!p));
</script>

{#if data.configured}
	<TopBar icon="home" title="index" description={data.community?.description}>
		{#snippet pills()}<span class="pills"><a class="on" href="/">Latest</a></span>{/snippet}
	</TopBar>
	<div class="board">
		<ThreadList threads={data.threads} people={data.people} faces={(t) => data.faces[t.space] ?? []} {channels} unread={!!data.viewer} />
		{#if data.cursor}<a class="older" href="?cursor={encodeURIComponent(data.cursor)}">Older threads</a>{/if}
	</div>
	<Side>
		<div class="ctx">
			{#if data.community}
				<section><h4>About {data.community.name}</h4>
					{#if data.community.description}<p>{data.community.description}</p>{/if}
					<p>{[data.community.memberCount ? plural(data.community.memberCount, 'member') : '', plural(channels.size, 'channel')].filter(Boolean).join(' · ')}</p>
				</section>
			{/if}
			{#if today.length}
				<section><h4>Active today</h4><div class="faces">{#each today.slice(0, 12) as a (a.did)}<a href="/u/{a.handle}" title={displayName(a)}><Avatar author={a} size={22} /></a>{/each}{#if today.length > 12}<span>+{today.length - 12}</span>{/if}</div></section>
			{/if}
			{#if data.starters.length}
				<section><h4>New here?</h4><p>{#each data.starters as s, i (s.slug)}{#if i}{' · '}{/if}<a href="/docs/{s.slug}">{s.title}</a>{/each}</p></section>
			{/if}
		</div>
	</Side>
{/if}

<style>
	.older { display: inline-block; margin-top: 14px; color: var(--accent); font-size: 14px; }
</style>

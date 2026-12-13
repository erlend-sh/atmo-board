<script lang="ts">
	import ThreadList from '#lib/components/ThreadList.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import { plural } from '#lib/context.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { channelHref } from '#lib/colibri/space.ts';
	import { page } from '$app/state';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const channels = $derived(new Map((data.sections ?? []).flatMap((s) => s.channels.map((c) => [c.space, c] as const))));
	// Two tabs: Latest, a dropdown of thread sorts (Unread only for a signed-in member), and Categories, the whole space.
	const cats = $derived(page.url.searchParams.get('view') === 'categories');
	const SORTS = $derived([{ key: 'latest', label: 'Latest' }, ...(data.viewer ? [{ key: 'unread', label: 'Unread' }] : [])]);
	const sort = $derived(SORTS.find((s) => s.key === page.url.searchParams.get('sort')) ?? SORTS[0]);
	const sortHref = (key: string) => (key === 'latest' ? '/' : `/?sort=${key}`);
	const threads = $derived(sort.key === 'unread' ? data.threads.filter((t) => t.viewer?.hasUnread) : data.threads);
</script>

{#if data.configured}
	<TopBar icon="home" title="index">
		{#snippet pills()}
			<nav class="view-tabs" aria-label="Index view">
				<span class="vt-dd">
					<a class="vt" class:on={!cats} href={sortHref(sort.key)} aria-current={cats ? undefined : 'page'}>{sort.label}{#if SORTS.length > 1}<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>{/if}</a>
					{#if SORTS.length > 1}
						<span class="vt-menu">{#each SORTS as s (s.key)}<a class:on={!cats && s.key === sort.key} href={sortHref(s.key)}>{s.label}</a>{/each}</span>
					{/if}
				</span>
				<a class="vt" class:on={cats} href="/?view=categories" aria-current={cats ? 'page' : undefined}>Categories</a>
			</nav>
		{/snippet}
	</TopBar>
	<div class="board">
		{#if cats}
			{#each data.sections ?? [] as s (s.key)}
				{#if s.channels.length}
					<section class="cat">
						{#if s.name}<h2>{s.name}</h2>{/if}
						<ul>
							{#each s.channels as c (c.space)}
								<li><a href={channelHref(c)}><span class="cat-ico"><Icon name={c.private ? 'lock' : 'hash'} /></span><span class="cat-text"><b>{c.name}</b>{#if c.description}<span>{c.description}</span>{/if}</span></a></li>
							{/each}
						</ul>
					</section>
				{/if}
			{/each}
		{:else}
			<ThreadList {threads} people={data.people} faces={(t) => data.faces[t.space] ?? []} {channels} unread={!!data.viewer}
				empty={sort.key === 'unread' ? "You're all caught up." : 'No threads yet.'} />
			{#if data.cursor && sort.key === 'latest'}<a class="older" href="?cursor={encodeURIComponent(data.cursor)}">Older threads</a>{/if}
		{/if}
	</div>
	<Side>
		<div class="ctx">
			{#if data.community}
				<section><h4>About {data.community.name}</h4>
					{#if data.community.description}<p>{data.community.description}</p>{/if}
					<p>{[data.community.memberCount ? plural(data.community.memberCount, 'member') : '', plural(channels.size, 'channel')].filter(Boolean).join(' · ')}</p>
				</section>
			{/if}
			{#if data.starters.length}
				<section><h4>New here?</h4><p>{#each data.starters as s, i (s.slug)}{#if i}{' · '}{/if}<a href="/docs/{s.slug}">{s.title}</a>{/each}</p></section>
			{/if}
		</div>
	</Side>
{/if}

<style>
	.older { display: inline-block; margin-top: 14px; color: var(--accent); font-size: 14px; }
	.view-tabs { display: inline-flex; align-items: center; gap: 2px; }
	.vt { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 6px; font-size: 13px; font-weight: 500; color: var(--muted); }
	.vt:hover { color: var(--text); }
	.vt.on { color: var(--text); background: var(--surface-2); }
	/* The sort menu opens on hover or keyboard focus; a strip under the tab bridges the gap to it. */
	.vt-dd { position: relative; display: inline-flex; }
	.vt-dd::after { content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 6px; }
	.vt-menu { position: absolute; top: calc(100% + 4px); left: 0; z-index: 8; min-width: 120px; padding: 4px; display: flex; flex-direction: column;
		background: var(--bg); border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 4px 12px rgb(0 0 0 / .08);
		visibility: hidden; opacity: 0; transition: opacity .12s, visibility .12s; }
	.vt-dd:hover .vt-menu, .vt-dd:focus-within .vt-menu { visibility: visible; opacity: 1; }
	.vt-menu a { padding: 6px 10px; border-radius: 5px; font-size: 13px; color: var(--text-2); }
	.vt-menu a:hover { background: var(--surface-2); }
	.vt-menu a.on { font-weight: 600; color: var(--text); }
	/* Categories: every category and its channels, in the space's own order. */
	.cat + .cat { margin-top: 22px; }
	.cat h2 { margin: 0 0 6px; padding: 0 10px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
	.cat ul { list-style: none; margin: 0; padding: 0; }
	.cat li a { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 12px; align-items: center; padding: 9px 10px; border-radius: 8px; }
	.cat li a:hover { background: var(--surface-2); }
	.cat-ico { color: var(--muted); display: inline-grid; }
	.cat-text { display: flex; flex-direction: column; min-width: 0; }
	.cat-text b { font-weight: 600; color: var(--text); }
	.cat-text span { font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>

<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Side from '#lib/components/Side.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const recent = $derived(data.wiki.pages.filter((p) => p.updatedAt).toSorted((a, b) => Date.parse(b.updatedAt!) - Date.parse(a.updatedAt!)).slice(0, 4));
</script>

<svelte:head><title>Docs · {data.community?.name}</title></svelte:head>

<TopBar icon="book" title="docs" description={data.wiki.description}>
	{#snippet actions()}
		<a class="btn ghost small" href={data.wiki.url} target="_blank" rel="noopener">Open on lichen.wiki</a>
	{/snippet}
</TopBar>

<div class="board">
	{#if data.wiki.pages.length}
		<ul class="pages">
			{#each data.wiki.pages as p (p.slug)}
				<li>
					<a class="row" href="/docs/{encodeURIComponent(p.slug)}">
						<span class="ico"><Icon name="article" /></span>
						<span class="text">
							<b>{p.title}</b>
							{#if p.excerpt}<span class="ex">{p.excerpt}</span>{/if}
						</span>
						{#if p.updatedAt}<time class="age" datetime={p.updatedAt} title="Edited {fullDate(p.updatedAt)}">{age(p.updatedAt)}</time>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">This wiki has no pages yet.</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		{#if recent.length}
			<section><h4>Recently edited</h4><ul>{#each recent as p (p.slug)}<li><a class="grow" href="/docs/{p.slug}">{p.title}</a><time class="n" datetime={p.updatedAt} title={fullDate(p.updatedAt!)}>{age(p.updatedAt!)}</time></li>{/each}</ul></section>
		{/if}
		<section><h4>Wiki</h4><p><a href={data.wiki.url} target="_blank" rel="noopener">{data.wiki.name} on lichen.wiki</a></p></section>
	</div>
</Side>

<style>
	.pages { list-style: none; margin: 0; padding: 0; }
	.pages li + li { border-top: 1px solid var(--border); }
	.row { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 12px 15px; color: inherit; text-decoration: none; }
	.row:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.ico { color: var(--muted); display: grid; place-items: center; }
	.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
	b { font-weight: 600; font-size: 15px; }
	.row:hover b { color: var(--accent); }
	.ex { color: var(--muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.age { color: var(--muted); font-size: 13px; justify-self: end; }
	.empty { color: var(--muted); padding: 18px 15px; }
</style>

<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import { displayName } from '#lib/names.ts';
	import { fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const writers = $derived([...data.articles.reduce((m, a) => m.set(a.author, (m.get(a.author) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]));
	const pubs = $derived([...new Map(data.articles.filter((a) => a.publication).map((a) => [a.publication!.name, a.publication!])).values()]);
	const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
</script>

<svelte:head><title>Articles · {data.community?.name}</title></svelte:head>

<TopBar icon="article" title="articles" description="Writing the group's members have shared." />

<div class="board">
	{#if data.articles.length}
		<ul class="articles">
			{#each data.articles as a (a.uri)}
				{@const who = data.people[a.author] ?? { did: a.author, handle: a.author }}
				<li>
					<a class="card" href={a.url ?? `https://pdsls.dev/${a.uri}`} target="_blank" rel="noopener">
						<div class="text">
							<h2>{a.title}</h2>
							{#if a.description}<p class="desc">{a.description}</p>{/if}
							<div class="meta">
								<Avatar author={who} size={20} />
								<span class="by">{displayName(who)}</span>
								{#if a.publication}<span class="dot">·</span><span>{a.publication.name}</span>{/if}
								{#if a.publishedAt}<span class="dot">·</span><time datetime={a.publishedAt} title={fullDate(a.publishedAt)}>{day(a.publishedAt)}</time>{/if}
							</div>
						</div>
						{#if a.cover}<img class="cover" src={a.cover} alt="" loading="lazy" />{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">No articles have been shared to the group yet.</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		{#if writers.length}
			<section><h4>Writers</h4><ul>{#each writers as [did, n] (did)}{@const who = data.people[did] ?? { did, handle: did }}<li><Avatar author={who} size={20} /><a class="grow" href="/u/{who.handle}">{displayName(who)}</a><span class="n">{n}</span></li>{/each}</ul></section>
		{/if}
		{#if pubs.length}
			<section><h4>Published on</h4><ul>{#each pubs as p (p.name)}<li>{#if p.url}<a class="grow" href={p.url} target="_blank" rel="noopener">{p.name}</a>{:else}<span class="grow">{p.name}</span>{/if}</li>{/each}</ul></section>
		{/if}
	</div>
</Side>

<style>
	.articles { list-style: none; margin: 0; padding: 0; }
	.articles li + li { border-top: 1px solid var(--border); }
	.card { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 20px; align-items: center; padding: 18px 15px; color: inherit; text-decoration: none; }
	.card:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	h2 { margin: 0 0 4px; font-size: 17px; font-weight: 600; line-height: 1.3; }
	.card:hover h2 { color: var(--accent); }
	.desc { margin: 0 0 10px; color: var(--text-2); font-size: 14px; line-height: 1.45; }
	.meta { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; flex-wrap: wrap; }
	.by { color: var(--text-2); font-weight: 500; }
	.cover { width: 148px; height: 92px; object-fit: cover; border-radius: 8px; background: var(--border); }
	.empty { color: var(--muted); padding: 18px 15px; }
	@media (max-width: 560px) { .cover { width: 88px; height: 64px; } .card { gap: 12px; } }
</style>

<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = $derived(data.collection);
	const face = (by: (typeof c.links)[number]['by']) => ({ did: by.did, handle: by.handle, avatar: by.avatar, displayName: by.name });
	// Who saved how many links, most first.
	const savers = $derived([...c.links.reduce((m, l) => m.set(l.by.did, { by: l.by, n: (m.get(l.by.did)?.n ?? 0) + 1 }), new Map<string, { by: (typeof c.links)[number]['by']; n: number }>()).values()].sort((a, b) => b.n - a.n));
	const sites = $derived([...c.links.reduce((m, l) => (l.site ? m.set(l.site, (m.get(l.site) ?? 0) + 1) : m), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 5));
</script>

<svelte:head><title>Links · {data.community?.name}</title></svelte:head>

<TopBar icon="link" title="links" />

<div class="board">
	{#if c.links.length}
		<ul class="links">
			{#each c.links as l (l.uri)}
				<li>
					<a class="card" href={l.url} target="_blank" rel="noopener">
						<div class="text">
							<h2>{l.title}</h2>
							{#if l.description}<p class="desc">{l.description}</p>{/if}
							<div class="meta">
								{#if l.site}<span class="site">{l.site}</span><span class="dot">·</span>{/if}
								<Avatar author={face(l.by)} size={16} />
								<span>{l.by.name || l.by.handle}</span>
								<span class="dot">·</span><time datetime={l.savedAt} title={fullDate(l.savedAt)}>{age(l.savedAt)}</time>
							</div>
						</div>
						<!-- A background, so a picture that fails to load leaves a blank space, not a broken image. -->
						{#if l.image}<span class="thumb" style:background-image="url({JSON.stringify(l.image)})"></span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">No links in this collection yet.</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		<section><h2>About {c.name}</h2>
			{#if c.description}<p>{c.description}</p>{/if}
			<p><a href={c.href} target="_blank" rel="noopener">{c.open ? 'Add a link on Semble' : 'Open on Semble'}</a></p>
		</section>
		{#if savers.length}
			<section><h2>Saved by</h2><ul class="people">{#each savers.slice(0, 5) as s (s.by.did)}<li><Avatar author={face(s.by)} size={20} /><a class="grow" href="https://semble.so/profile/{s.by.handle}" target="_blank" rel="noopener">{s.by.name || s.by.handle}</a><span class="n">{s.n}</span></li>{/each}</ul>
				{#if savers.length > 5}<p>{savers.length - 5} more</p>{/if}
			</section>
		{/if}
		{#if sites.length > 1}
			<section><h2>Most from</h2><ul>{#each sites as [site, n] (site)}<li><span class="grow">{site}</span><span class="n">{n}</span></li>{/each}</ul></section>
		{/if}
	</div>
</Side>

<style>
	.links { list-style: none; margin: 0; padding: 0; }
	.links li + li { border-top: 1px solid var(--border); }
	.card { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 20px; align-items: center; padding: 16px 15px 16px 42px; color: inherit; text-decoration: none; }
	.card:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.card h2 { margin: 0 0 4px; font-size: 16px; font-weight: 600; line-height: 1.3; }
	.card:hover h2 { color: var(--accent); }
	.desc { margin: 0 0 8px; color: var(--text-2); font-size: 14px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
	.meta { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; flex-wrap: wrap; }
	.site { color: var(--text-2); font-weight: 500; }
	.thumb { width: 112px; height: 70px; border-radius: 8px; background: center / cover no-repeat; }
	.empty { color: var(--muted); padding: 18px 15px; }
	@media (max-width: 560px) { .thumb { width: 80px; height: 56px; } .card { gap: 12px; } }
</style>

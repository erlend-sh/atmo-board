<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// The page's headings, as an outline in the grey strip. They come from the server-rendered, escaped HTML.
	const heads = $derived([...data.html.matchAll(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({ level: +m[1], text: m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") })));
	const top = $derived(Math.min(...heads.map((h) => h.level)));
</script>

<svelte:head><title>{data.page.title} · Docs · {data.community?.name}</title></svelte:head>

<!-- Pages are read here and edited on lichen.wiki, where the wiki lives. -->
<TopBar title={data.page.title} under={{ icon: 'book', label: 'docs', href: '/docs' }}>
	{#snippet actions()}
		<a class="btn ghost small" href={data.page.url} target="_blank" rel="noopener" title="Edit this page on lichen.wiki">Edit</a>
	{/snippet}
</TopBar>

<div class="board">
	<article class="doc">
		{#if data.html.trim()}
			<!-- Rendered on the server from the page's markdown, with raw HTML escaped and links checked. -->
			{@html data.html}
		{:else}
			<p class="empty">This page is empty.</p>
		{/if}
		{#if data.page.updatedAt}
			<p class="meta">Edited <time datetime={data.page.updatedAt} title={fullDate(data.page.updatedAt)}>{age(data.page.updatedAt)}</time> · from <a href={data.wiki.url} target="_blank" rel="noopener">{data.wiki.name} on lichen.wiki</a></p>
		{/if}
	</article>
</div>
<Side>
	<div class="ctx">
		{#if heads.length > 1}
			<section><h4>On this page</h4><ul>{#each heads as h, i (i)}<li style:padding-left="{(h.level - top) * 10}px"><span class="grow">{h.text}</span></li>{/each}</ul></section>
		{/if}
		{#if data.page.updatedAt}
			<section><h4>History</h4><p>Edited <time datetime={data.page.updatedAt} title={fullDate(data.page.updatedAt)}>{age(data.page.updatedAt)} ago</time> on <a href={data.page.url} target="_blank" rel="noopener">lichen.wiki</a></p></section>
		{/if}
	</div>
</Side>

<style>
	.doc { padding: 16px 15px 32px; max-width: 72ch; font-size: 15px; line-height: 1.6; }
	.doc :global(:is(h1, h2, h3, h4)) { font-weight: 600; line-height: 1.3; margin: 1.4em 0 0.5em; }
	.doc :global(h1) { font-size: 1.5em; }
	.doc :global(h2) { font-size: 1.25em; }
	.doc :global(h3) { font-size: 1.1em; }
	.doc :global(> :first-child) { margin-top: 0; }
	.doc :global(p), .doc :global(ul), .doc :global(ol), .doc :global(blockquote), .doc :global(pre), .doc :global(table) { margin: 0 0 0.9em; }
	.doc :global(ul) { list-style: disc; padding-left: 1.4em; }
	.doc :global(ol) { list-style: decimal; padding-left: 1.4em; }
	.doc :global(a) { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
	.doc :global(blockquote) { border-left: 3px solid var(--border); padding-left: 12px; color: var(--muted); }
	.doc :global(code) { font-family: ui-monospace, monospace; font-size: 0.9em; background: color-mix(in srgb, var(--muted) 10%, transparent); padding: 1px 4px; border-radius: 4px; }
	.doc :global(pre) { overflow-x: auto; padding: 10px 12px; border-radius: 6px; background: color-mix(in srgb, var(--muted) 8%, transparent); }
	.doc :global(pre code) { background: none; padding: 0; }
	.doc :global(img) { max-width: 100%; height: auto; border-radius: 6px; }
	.doc :global(hr) { border: 0; border-top: 1px solid var(--border); margin: 1.5em 0; }
	.doc :global(table) { border-collapse: collapse; }
	.doc :global(:is(th, td)) { border: 1px solid var(--border); padding: 4px 8px; }
	.meta { margin-top: 2em; color: var(--muted); font-size: 13px; }
	.meta a { color: inherit; }
	.empty { color: var(--muted); }
</style>

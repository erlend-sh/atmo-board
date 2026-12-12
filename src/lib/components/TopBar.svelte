<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from './Icon.svelte';
	import { drawer } from '#lib/nav.svelte.ts';
	// The page's heading lives in the top bar, beside its controls: icon and
	// title, optional pills, the description on one line (cut, with "more" for
	// the rest), then the page's actions.
	// `under` puts a smaller link below the title: a thread's channel.
	let { icon, title, href, description, pills, actions, under }: {
		icon?: IconName; title: string; href?: string; description?: string; pills?: Snippet; actions?: Snippet;
		under?: { icon?: IconName; label: string; href: string };
	} = $props();
	let desc: HTMLElement | undefined = $state();
	let clipped = $state(false);
	let open = $state(false);
	$effect(() => {
		if (!desc) return;
		const el = desc;
		// Measured a frame later: showing "more" narrows the text it measures.
		const ro = new ResizeObserver(() => requestAnimationFrame(() => (clipped = el.scrollWidth > el.clientWidth + 1)));
		ro.observe(el);
		return () => ro.disconnect();
	});
</script>

<svelte:window onclick={(e) => { if (open && !(e.target as Element).closest('.top-desc')) open = false; }} />

<header class="top">
	<button class="menu-btn" aria-label="Open channels" onclick={() => (drawer.open = !drawer.open)}><Icon name="menu" /></button>
	<div class="top-title" class:stacked={!!under}>
		{#if under}
			<div class="stack">
				<h1>{#if icon}<span class="top-ico"><Icon name={icon} /></span>{/if}<span class="tt" {title}>{title}</span></h1>
				<a class="under" href={under.href}>{#if under.icon}<Icon name={under.icon} size={12} />{/if}{under.label}</a>
			</div>
		{:else}
		<h1>
			{#if href}
				<a class="link" {href}>{#if icon}<span class="top-ico"><Icon name={icon} /></span>{/if}{title}</a>
			{:else}
				{#if icon}<span class="top-ico"><Icon name={icon} /></span>{/if}<span class="tt">{title}</span>
			{/if}
		</h1>
		{/if}
		{@render pills?.()}
		{#if description}
			<p class="top-desc">
				<span class="txt" bind:this={desc}>{description}</span>
				{#if clipped || open}<button class="more" aria-expanded={open} onclick={() => (open = !open)}>more</button>{/if}
				{#if open}<span class="desc-pop">{description}</span>{/if}
			</p>
		{/if}
	</div>
	<!-- Search: a placeholder for now; it doesn't search yet. -->
	<form class="search" role="search" onsubmit={(e) => e.preventDefault()}>
		<Icon name="search" size={14} />
		<input type="search" placeholder="Search posts" aria-label="Search posts (coming soon)" title="Search is coming soon" autocomplete="off" />
	</form>
	{#if actions}<div class="top-right">{@render actions()}</div>{/if}
</header>

<style>
	.top { flex: none; position: sticky; top: 0; z-index: 5; height: 56px; display: flex; align-items: center; gap: 10px; padding: 0 20px;
		background: var(--bg); border-bottom: 1px solid var(--border); border-radius: 12px 12px 0 0; }
	.top-title { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 14px; }
	.top-title > :global(*) { flex: none; }
	h1 { font-size: 17px; line-height: 1.3; font-weight: 600; white-space: nowrap; min-width: 0; flex-shrink: 1 !important; }
	h1, .link { display: inline-flex; align-items: center; gap: 6px; }
	.tt { overflow: hidden; text-overflow: ellipsis; }
	.stack { display: flex; flex-direction: column; min-width: 0; flex-shrink: 1 !important; }
	.stack h1 { display: flex; font-size: 16px; line-height: 1.25; }
	.under { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; font-size: 12.5px; line-height: 1.3; color: var(--muted); }
	.under:hover { color: var(--accent-text); }
	.link:hover, .link:hover .top-ico { color: var(--accent-text); }
	.top-ico { color: var(--muted); display: inline-grid; place-items: center; width: 16px; font-size: 15px; }
	.top-title > .top-desc { flex: 0 1 auto; min-width: 0; position: relative; display: flex; align-items: baseline; gap: 6px; margin: 0;
		font-size: 13px; color: var(--muted); }
	.txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
	.more { flex: none; background: none; border: 0; padding: 0; font: inherit; color: var(--muted); cursor: pointer;
		text-decoration: underline; text-decoration-color: var(--border); text-underline-offset: 3px; }
	.more:hover { color: var(--text); text-decoration-color: currentColor; }
	.desc-pop { position: absolute; top: calc(100% + 10px); left: 0; z-index: 7; width: min(420px, 80vw); padding: 12px 14px;
		background: var(--surface); border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 4px 12px var(--shadow);
		color: var(--text-2); font-size: 13.5px; line-height: 1.5; white-space: normal; text-wrap: pretty; }
	.search { position: relative; flex: 0 1 240px; min-width: 120px; display: flex; align-items: center; }
	.search :global(svg) { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
	.search input { width: 100%; height: 32px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);
		padding: 0 10px 0 30px; font: inherit; font-size: 13.5px; }
	.search input:focus { outline: none; border-color: var(--accent); }
	.top-right { flex: none; display: flex; align-items: center; gap: 8px; }
	.menu-btn { display: none; width: 34px; height: 34px; flex: none; border-radius: 6px; border: 1px solid var(--border); background: var(--surface);
		place-items: center; cursor: pointer; color: var(--text-2); }
	@media (max-width: 820px) {
		.top { padding: 10px max(16px, env(safe-area-inset-right, 0px)) 10px max(16px, env(safe-area-inset-left, 0px)); border-radius: 0; }
		.menu-btn { display: grid; }
		.top-title > .top-desc { display: none; }
		.search { display: none; }
	}
</style>
